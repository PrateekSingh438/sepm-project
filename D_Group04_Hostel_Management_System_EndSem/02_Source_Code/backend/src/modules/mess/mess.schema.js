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

module.exports = {
  menuSchema,
  enrolSchema,
  idSchema,
  attendanceSchema,
  billSchema,
  feedbackSchema,
};
