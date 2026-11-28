const {
  calculateMessBill,
  analyzeFeedbackLocally,
} = require('../../src/modules/mess/mess.service');
const { validateLeaveDates, hasLeaveOverlap } = require('../../src/modules/leaves/leaves.service');
const { validatePaymentAmount } = require('../../src/modules/fees/fees.service');
const { getPagination } = require('../../src/utils/pagination');
const { daysBetweenInclusive } = require('../../src/utils/date');

describe('calculateMessBill', () => {
  test('charges all days in a full month', () => {
    expect(
      calculateMessBill({ month: 1, year: 2026, startDate: '2026-01-01', ratePerDay: 100 })
    ).toMatchObject({ enrolledDays: 31, leaveDays: 0, billableDays: 31, totalAmount: 3100 });
  });
  test('subtracts approved leave from billable days and adds extras', () => {
    const bill = calculateMessBill({
      month: 2,
      year: 2024,
      startDate: '2024-02-01',
      ratePerDay: 80,
      extras: 5,
      leavePeriods: [
        { from_date: '2024-02-10', to_date: '2024-02-12' },
        { from_date: '2024-02-28', to_date: '2024-03-02' },
      ],
    });
    expect(bill).toMatchObject({
      enrolledDays: 29,
      leaveDays: 5,
      billableDays: 24,
      rebate: 400,
      totalAmount: 1925,
    });
  });
  test('clips billing to a mid-month enrolment', () => {
    expect(
      calculateMessBill({
        month: 9,
        year: 2026,
        startDate: '2026-09-15',
        endDate: '2026-09-20',
        ratePerDay: 20,
      })
    ).toMatchObject({ enrolledDays: 6, billableDays: 6, totalAmount: 120 });
  });
  test('returns zero days without an enrolment', () => {
    expect(
      calculateMessBill({ month: 9, year: 2026, startDate: null, ratePerDay: 20 })
    ).toMatchObject({ enrolledDays: 0, leaveDays: 0, billableDays: 0, totalAmount: 0 });
  });
});
describe('leave rules', () => {
  test('rejects a past start date and a reversed range', () => {
    expect(() => validateLeaveDates('2026-10-17', '2026-10-18', '2026-10-18')).toThrow('past');
    expect(() => validateLeaveDates('2026-10-20', '2026-10-19', '2026-10-18')).toThrow('after');
  });
  test('detects inclusive overlap with pending or approved periods', () => {
    expect(
      hasLeaveOverlap('2026-10-12', '2026-10-14', [
        { from_date: '2026-10-14', to_date: '2026-10-16' },
      ])
    ).toBe(true);
    expect(
      hasLeaveOverlap('2026-10-12', '2026-10-13', [
        { from_date: '2026-10-14', to_date: '2026-10-16' },
      ])
    ).toBe(false);
  });
});
describe('payment rules', () => {
  test('accepts a partial payment within the balance', () =>
    expect(validatePaymentAmount(20, 30, 100)).toBeUndefined());
  test('rejects zero and overpayment', () => {
    expect(() => validatePaymentAmount(0, 0, 100)).toThrow('greater than zero');
    expect(() => validatePaymentAmount(71, 30, 100)).toThrow('exceeds');
  });
});
describe('feedback insights analysis', () => {
  test('classifies positive and needs-attention meals and extracts recurring keywords', () => {
    const positive = analyzeFeedbackLocally([
      { rating: 5, comments: 'Fresh fruit and tasty breakfast' },
      { rating: 4, comments: 'Breakfast fruit was fresh' },
    ]);
    expect(positive.sentiment).toBe('Positive');
    expect(positive.top_keywords).toContain('fresh');

    const poor = analyzeFeedbackLocally([
      { rating: 2, comments: 'Curry was too oily and cold' },
      { rating: 2, comments: 'Roti was cold and bland' },
    ]);
    expect(poor.sentiment).toBe('Needs attention');
    expect(poor.top_keywords).toContain('cold');
  });
});
describe('pagination and date utilities', () => {
  test('clamps page and limit safely and calculates offset', () => {
    expect(getPagination({})).toEqual({ page: 1, limit: 20, offset: 0 });
    expect(getPagination({ page: '3', limit: '50' })).toEqual({ page: 3, limit: 50, offset: 100 });
    expect(getPagination({ page: '-2', limit: '500' })).toEqual({ page: 1, limit: 100, offset: 0 });
  });
  test('computes inclusive date spans and rejects reversed or missing dates', () => {
    expect(daysBetweenInclusive('2026-03-01', '2026-03-05')).toBe(5);
    expect(daysBetweenInclusive('2026-03-05', '2026-03-05')).toBe(1);
    expect(daysBetweenInclusive('2026-03-06', '2026-03-05')).toBe(0);
    expect(daysBetweenInclusive(null, '2026-03-05')).toBe(0);
  });
});
