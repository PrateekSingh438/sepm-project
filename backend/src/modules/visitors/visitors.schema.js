const { z } = require('zod');

const createSchema = z.object({
  body: z.object({
    studentId: z.number().int().positive(),
    visitorName: z.string().trim().min(1),
    relation: z.string().optional(),
  }),
});

const idSchema = z.object({ params: z.object({ id: z.coerce.number().int().positive() }) });

module.exports = { createSchema, idSchema };
