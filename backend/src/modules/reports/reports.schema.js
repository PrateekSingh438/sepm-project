const { z } = require('zod');

const rangeSchema = z.object({
  query: z
    .object({ from: z.string().date().optional(), to: z.string().date().optional() })
    .refine((q) => !q.from || !q.to || q.from <= q.to, {
      message: 'From date must not be after to date',
    }),
});

module.exports = { rangeSchema };

module.exports.occupancySchema = z.object({
  query: z.object({ hostelId: z.coerce.number().int().positive().optional() }),
});
