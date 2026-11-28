const { z } = require('zod');

const createSchema = z.object({
  body: z.object({
    category: z.string().trim().min(1),
    description: z.string().trim().min(1),
    roomId: z.number().int().positive().optional(),
  }),
});

const assignSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({ assignedTo: z.number().int().positive() }),
});

const statusSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({ status: z.literal('RESOLVED') }),
});

module.exports = { createSchema, assignSchema, statusSchema };
