const { z } = require('zod');

const menuSchema = z.object({
  body: z.object({
    menuDate: z.string().date(),
    mealType: z.enum(['BREAKFAST', 'LUNCH', 'DINNER']),
    items: z.string().trim().min(1),
  }),
});

const enrolSchema = z.object({
  body: z.object({
    studentId: z.number().int().positive().optional(),
    planId: z.number().int().positive(),
    startDate: z.string().date(),
  }),
});

const idSchema = z.object({ params: z.object({ id: z.coerce.number().int().positive() }) });

const attendanceSchema = z.object({
  body: z.object({
    studentId: z.number().int().positive(),
    menuId: z.number().int().positive(),
    status: z.enum(['PRESENT', 'ABSENT']),
  }),
});

const billSchema = z.object({
  body: z.object({
    studentId: z.number().int().positive(),
    month: z.number().int().min(1).max(12),
    year: z.number().int().min(2000),
    extras: z.number().min(0).multipleOf(0.01).default(0),
  }),
});

const feedbackSchema = z.object({
  body: z.object({
    mealType: z.enum(['BREAKFAST', 'LUNCH', 'DINNER']),
    rating: z.number().int().min(1).max(5),
    comments: z.string().optional(),
    date: z.string().date().optional(),
  }),
});

const planBody = z.object({
  name: z.string().trim().min(1),
  meals_per_day: z.number().int().min(1).max(3),
  rate_per_day: z.number().min(0).multipleOf(0.01),
});

const createPlanSchema = z.object({ body: planBody });

const updatePlanSchema = z.object({
  params: idSchema.shape.params,
  body: planBody,
});

const copyWeekSchema = z.object({
  body: z.object({
    targetStartDate: z.string().date(),
  }),
});

module.exports = {
  menuSchema,
  enrolSchema,
  idSchema,
  attendanceSchema,
  billSchema,
  feedbackSchema,
  createPlanSchema,
  updatePlanSchema,
  copyWeekSchema,
};
