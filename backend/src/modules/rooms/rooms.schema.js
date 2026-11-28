const { z } = require('zod');

const createHostelSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1),
    gender_type: z.enum(['MALE', 'FEMALE']),
    total_floors: z.number().int().positive(),
    warden_id: z.number().int().positive().optional(),
  }),
});

const createRoomSchema = z.object({
  body: z.object({
    hostel_id: z.number().int().positive(),
    room_number: z.string().trim().min(1),
    floor: z.number().int().min(0),
    capacity: z.number().int().positive(),
    allowed_year: z.number().int().min(1).max(10).nullable().optional(),
  }),
});

const updateRoomSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    floor: z.number().int().min(0),
    capacity: z.number().int().positive(),
    allowed_year: z.number().int().min(1).max(10).nullable().optional(),
    status: z.enum(['AVAILABLE', 'MAINTENANCE', 'CLOSED']),
  }),
});

const idSchema = z.object({ params: z.object({ id: z.coerce.number().int().positive() }) });

module.exports = { createHostelSchema, createRoomSchema, updateRoomSchema, idSchema };

module.exports.updateHostelSchema = z.object({
  params: z.object({ id: z.coerce.number().int().positive() }),
  body: z.object({
    name: z.string().trim().min(1),
    total_floors: z.number().int().positive(),
    warden_id: z.number().int().positive().optional(),
  }),
});

module.exports.listSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    hostelId: z.coerce.number().int().positive().optional(),
    floor: z.coerce.number().int().min(0).optional(),
    capacity: z.coerce.number().int().positive().optional(),
    vacant: z.enum(['true', 'false']).optional(),
  }),
});
