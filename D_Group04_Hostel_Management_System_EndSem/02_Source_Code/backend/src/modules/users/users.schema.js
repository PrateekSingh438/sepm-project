const { z } = require('zod');

const roles = ['ADMIN', 'WARDEN', 'MESS_MANAGER', 'STUDENT', 'SECURITY', 'MAINTENANCE'];

const createUserSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8),
    role: z.enum(roles),
    phone: z.string().optional(),
  }),
});

const updateUserSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    name: z.string().trim().min(1),
    phone: z.string().optional(),
    is_active: z.boolean(),
    role: z.enum(roles),
  }),
});

module.exports = { createUserSchema, updateUserSchema };
