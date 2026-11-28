const { z } = require('zod');

const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().trim().min(1),
  }),
});

module.exports = { loginSchema };
