const { withTransaction } = require('../../config/db');

const AppError = require('../../utils/AppError'),
  repo = require('./mess.repository');

const { daysBetweenInclusive } = require('../../utils/date');

/** Calculates enrolled and leave days for a single billing month without database access. */

function calculateMessBill({
  month,
  year,
  startDate,
  endDate,
  leavePeriods = [],
  ratePerDay,
  extras = 0,
}) {
  if (!startDate)
    return {
      enrolledDays: 0,
      leaveDays: 0,
      billableDays: 0,
      ratePerDay: Number(ratePerDay || 0),
      extras: Number(extras),
      rebate: 0,
      totalAmount: 0,
    };

  const monthStart = new Date(Date.UTC(year, month - 1, 1)).toISOString().slice(0, 10),
    monthEnd = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);

  const start = startDate > monthStart ? startDate : monthStart,
    end = endDate && endDate < monthEnd ? endDate : monthEnd;

  const enrolledDays = daysBetweenInclusive(start, end);

  const covered = new Set();

  for (const period of leavePeriods) {
    const a = period.from_date > start ? period.from_date : start,
      b = period.to_date < end ? period.to_date : end;
    for (
      let d = new Date(a + 'T00:00:00Z');
      d <= new Date(b + 'T00:00:00Z');
      d.setUTCDate(d.getUTCDate() + 1)
    )
      covered.add(d.toISOString().slice(0, 10));
  }

  const leaveDays = covered.size,
    billableDays = Math.max(0, enrolledDays - leaveDays),
    rebate = leaveDays * Number(ratePerDay),
    totalAmount = billableDays * Number(ratePerDay) + Number(extras);

  return {
    enrolledDays,
    leaveDays,
    billableDays,
    ratePerDay: Number(ratePerDay),
    extras: Number(extras),
    rebate,
    totalAmount,
  };
}

/** Saves or replaces one menu for a date and meal. */

async function saveMenu(input) {
  return repo.upsertMenu(input);
}

/** Lists menu entries for a date or all dates. */

async function listMenu(date, query) {
  return repo.listMenu(date, query);
}

/** Lists enrolments after restricting student accounts to their own records. */

async function listEnrolments(user, isManager, query) {
  const id = isManager ? null : await repo.studentId(user);
  if (!isManager && !id) throw new AppError('Student record not found', 404);
  return repo.listEnrolments(id, query);
}

/** Starts a student enrolment when no active plan exists. */

async function enrol(user, input, isManager) {
  const studentId = isManager ? input.studentId : await repo.studentId(user);
  if (!studentId) throw new AppError('Student record not found', 404);
  return withTransaction(async (c) => {
    const student = await repo.lockStudent(c, studentId);
    if (!student) throw new AppError('Student record not found', 404);
    if (await repo.findActiveEnrolment(c, studentId))
      throw new AppError('Student already has an active mess enrolment', 409);
    if (await repo.overlappingEnrolment(c, studentId, input.startDate))
      throw new AppError('Enrolment overlaps an existing period', 409);
    return repo.createEnrolment(c, studentId, input.planId, input.startDate);
  });
}

/** Ends an active enrolment, enforcing ownership for student accounts. */

async function endEnrolment(id, user, isManager) {
  const owner = await repo.findEnrolmentOwner(id);
  if (!owner) throw new AppError('Enrolment not found', 404);
  if (!isManager && owner.user_id !== user)
    throw new AppError('You can only end your own enrolment', 403);
  if (owner.start_date > new Date().toISOString().slice(0, 10))
    throw new AppError('A future enrolment cannot be ended before its start date', 409);
  const ended = await repo.endEnrolment(id);
  if (!ended) throw new AppError('Enrolment is not active', 409);
  return ended;
}

/** Marks attendance only for an enrolled student. */

async function markAttendance(input) {
  return withTransaction(async (c) => {
    const menu = await repo.getMenuItem(c, input.menuId);
    if (!menu) throw new AppError('Menu item not found', 404);
    if (!(await repo.isEnrolled(c, input.studentId, menu.menu_date)))
      throw new AppError('Student is not enrolled for this date', 409);
    return repo.upsertAttendance(c, input.studentId, input.menuId, input.status);
  });
}

/** Generates a unique monthly bill, fee, and audit entry atomically. */

async function generateBill(input, userId) {
  return withTransaction(async (c) => {
    await repo.lockStudent(c, input.studentId);

    if (await repo.findBill(c, input.studentId, input.month, input.year))
      throw new AppError('Bill already exists for this month', 409);

    const start = new Date(Date.UTC(input.year, input.month - 1, 1)).toISOString().slice(0, 10),
      end = new Date(Date.UTC(input.year, input.month, 0)).toISOString().slice(0, 10);

    const periods = await repo.enrolmentForMonth(c, input.studentId, start, end);

    if (!periods.length) throw new AppError('Student has no mess enrolment in this month', 409);

    const leaves = await repo.approvedLeaves(c, input.studentId, start, end);

    const parts = periods.map((e) =>
      calculateMessBill({
        month: input.month,
        year: input.year,
        startDate: e.start_date,
        endDate: e.end_date,
        leavePeriods: leaves,
        ratePerDay: e.rate_per_day,
      })
    );

    const billableDays = parts.reduce((n, b) => n + b.billableDays, 0),
      base = parts.reduce((n, b) => n + b.totalAmount, 0);

    const b = {
      billableDays,
      ratePerDay: billableDays
        ? Number((base / billableDays).toFixed(2))
        : Number(periods[0].rate_per_day),
      rebate: parts.reduce((n, b) => n + b.rebate, 0),
      totalAmount: Number((base + input.extras).toFixed(2)),
    };

    const bill = await repo.createBill(c, { ...b, ...input });

    const fee =
      b.totalAmount > 0
        ? await repo.createMessFee(
            c,
            input.studentId,
            b.totalAmount,
            end,
            'Mess bill ' + input.month + '/' + input.year,
            bill.id
          )
        : null;

    if (!fee) await repo.markBillPaid(c, bill.id);

    await repo.audit(c, userId, 'BILL_GENERATED', bill.id);
    return { bill: { ...bill, status: fee ? 'UNPAID' : 'PAID' }, fee };
  });
}

/** Lists bills after enforcing student self access. */

async function listBills(query, user) {
  if (user.role === 'STUDENT') {
    const id = await repo.studentId(user.id);
    if (!id) throw new AppError('Student record not found', 404);
    query = { ...query, studentId: String(id) };
  }
  return repo.listBills(query);
}

/** Records one feedback item for the signed-in student. */

async function submitFeedback(user, input) {
  const id = await repo.studentId(user);
  if (!id) throw new AppError('Student record not found', 404);
  return repo.createFeedback(user, input.mealType, input.rating, input.comments, input.date);
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'please',
  'more',
  'very',
  'this',
  'that',
  'was',
  'are',
  'food',
  'meal',
  'synthetic',
  'feedback',
]);
const POSITIVE_WORDS = new Set([
  'good',
  'great',
  'fresh',
  'tasty',
  'nice',
  'clean',
  'loved',
  'better',
  'excellent',
]);
const NEGATIVE_WORDS = new Set([
  'cold',
  'oily',
  'salty',
  'late',
  'stale',
  'less',
  'bad',
  'poor',
  'bland',
  'raw',
  'spicy',
]);

/** Extracts local sentiment and top recurring keywords from meal feedback rows. */

function analyzeFeedbackLocally(items) {
  const counts = new Map();
  let pos = 0,
    neg = 0;

  for (const r of items) {
    const words =
      String(r.comments || '')
        .toLowerCase()
        .match(/[a-z]{3,}/g) || [];
    for (const w of words) {
      if (POSITIVE_WORDS.has(w)) pos++;
      if (NEGATIVE_WORDS.has(w)) neg++;
      if (!STOP_WORDS.has(w)) counts.set(w, (counts.get(w) || 0) + 1);
    }
  }

  const avg = items.reduce((s, r) => s + Number(r.rating), 0) / items.length;
  const sentiment =
    avg >= 4 && neg <= pos ? 'Positive' : avg < 3 || neg > pos + 1 ? 'Needs attention' : 'Mixed';

  const topKeywords = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([word]) => word);

  const recentComments = items
    .map((r) => r.comments)
    .filter(Boolean)
    .slice(0, 2);

  return {
    sentiment,
    top_keywords: topKeywords.join(', ') || 'No comments yet',
    summary: recentComments.join(' | ') || 'Ratings only',
  };
}

/** Optionally summarizes meal feedback with Gemini when GEMINI_API_KEY is configured. */

async function summarizeWithGemini(grouped) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !grouped.length || typeof globalThis.fetch !== 'function') return null;

  const prompt =
    'Summarize hostel mess feedback per meal as a JSON array of objects with keys ' +
    'meal_type, sentiment (Positive, Mixed, or Needs attention), and summary (under 15 words). ' +
    'Data: ' +
    JSON.stringify(grouped);

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

  try {
    const res = await globalThis.fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: globalThis.AbortSignal?.timeout(5000),
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/** Aggregates recent meal ratings, sentiment, keywords, and optional AI summaries. */

async function feedbackInsights(days = 30) {
  const rows = await repo.feedbackForInsights(days);
  const meals = ['BREAKFAST', 'LUNCH', 'DINNER'];
  const byMeal = meals
    .map((meal) => [meal, rows.filter((r) => r.meal_type === meal)])
    .filter(([, list]) => list.length > 0);

  const aiRows = await summarizeWithGemini(
    byMeal.map(([meal, list]) => ({
      meal_type: meal,
      ratings: list.map((x) => Number(x.rating)),
      comments: list
        .map((x) => x.comments)
        .filter(Boolean)
        .slice(0, 20),
    }))
  );

  return byMeal.map(([meal, list]) => {
    const local = analyzeFeedbackLocally(list);
    const ai = Array.isArray(aiRows) ? aiRows.find((x) => x?.meal_type === meal) : null;
    const avg = Number((list.reduce((s, r) => s + Number(r.rating), 0) / list.length).toFixed(2));
    return {
      id: meal,
      meal_type: meal,
      responses: list.length,
      avg_rating: avg,
      sentiment: ai?.sentiment || local.sentiment,
      top_keywords: local.top_keywords,
      summary: ai?.summary || local.summary,
    };
  });
}

async function createPlan(input) {
  return repo.createPlan(input);
}

async function updatePlan(id, input) {
  const plan = await repo.updatePlan(id, input);
  if (!plan) throw new AppError('Mess plan not found', 404);
  return plan;
}

async function copyWeekMenu(targetStartDate) {
  const copied = await repo.copyWeekMenu(targetStartDate);
  if (!copied.length) throw new AppError('No menu items found in the previous 7 days to copy', 404);
  return { copiedCount: copied.length, items: copied };
}

module.exports = {
  calculateMessBill,
  saveMenu,
  listMenu,
  listEnrolments,
  enrol,
  endEnrolment,
  markAttendance,
  generateBill,
  listBills,
  submitFeedback,
  analyzeFeedbackLocally,
  feedbackInsights,
  createPlan,
  updatePlan,
  copyWeekMenu,
};

module.exports.listPlans = () => repo.listPlans();
module.exports.listAttendance = (query) => repo.listAttendance(query);
module.exports.listFeedback = async (user, query) => {
  if (user.role === 'STUDENT' && !(await repo.studentId(user.id)))
    throw new AppError('Student record not found', 404);
  return repo.listFeedback(user, query);
};
