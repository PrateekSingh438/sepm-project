const { z } = require('zod');

const allotSchema = z.object({
  body: z.object({ studentId: z.number().int().positive(), roomId: z.number().int().positive() }),
});

const vacateSchema = z.object({ params: z.object({ id: z.coerce.number().int().positive() }) });

const changeSchema = z.object({
  body: z.object({
    requestedRoomId: z.number().int().positive(),
    reason: z.string().trim().min(1),
  }),
});

const decisionSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({ decision: z.enum(['APPROVED', 'REJECTED']) }),
});

module.exports = { allotSchema, vacateSchema, changeSchema, decisionSchema };
