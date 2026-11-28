const { z } = require('zod');

const createStudentSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8),
    phone: z.string().optional(),
    reg_no: z.string().trim().min(1),
    department: z.string().trim().min(1),
    year: z.number().int().min(1).max(10),
    gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
    guardian_name: z.string().optional(),
    guardian_phone: z.string().optional(),
    address: z.string().optional(),
  }),
});

const idSchema = z.object({ params: z.object({ id: z.coerce.number().int().positive() }) });

const updateSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    name: z.string().trim().min(1).optional(),
    phone: z.string().nullable().optional(),
    department: z.string().trim().min(1),
    year: z.number().int().min(1).max(10),
    guardian_name: z.string().nullable().optional(),
    guardian_phone: z.string().nullable().optional(),
    address: z.string().nullable().optional(),
  }),
});

module.exports = { createStudentSchema, idSchema, updateSchema };
