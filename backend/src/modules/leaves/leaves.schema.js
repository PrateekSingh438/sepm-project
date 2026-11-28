const { z } = require('zod');

const requestSchema = z.object({
  body: z.object({
    fromDate: z.string().date(),
    toDate: z.string().date(),
    reason: z.string().trim().min(1),
  }),
});

const decisionSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({ decision: z.enum(['APPROVED', 'REJECTED']) }),
});

const idSchema = z.object({ params: z.object({ id: z.coerce.number().int().positive() }) });

module.exports = { requestSchema, decisionSchema, idSchema };
