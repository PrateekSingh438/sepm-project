const { z } = require('zod');
const createHostelSchema = z.object({ body: z.object({ name: z.string().min(1), gender_type: z.enum(['MALE','FEMALE']), total_floors: z.number().int().positive(), warden_id: z.number().int().positive().optional() }) });
const createRoomSchema = z.object({ body: z.object({ hostel_id: z.number().int().positive(), room_number: z.string().min(1), floor: z.number().int().min(0), capacity: z.number().int().positive() }) });
const updateRoomSchema = z.object({ params: z.object({ id: z.coerce.number().int().positive() }), body: z.object({ floor: z.number().int().min(0), capacity: z.number().int().positive(), status: z.enum(['AVAILABLE','MAINTENANCE','CLOSED']) }) });
const idSchema = z.object({ params: z.object({ id: z.coerce.number().int().positive() }) });
module.exports = { createHostelSchema, createRoomSchema, updateRoomSchema, idSchema };
