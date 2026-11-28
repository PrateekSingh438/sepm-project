const AppError = require('../../utils/AppError');

const repo = require('./rooms.repository');

/** Creates a hostel. */

async function createHostel(input) {
  return repo.createHostel(input);
}

/** Lists hostels for room administration. */

async function listHostels(query) {
  return repo.listHostels(query);
}

/** Creates a room in an existing hostel. */

async function createRoom(input) {
  await validateLayout(input.hostel_id, input.floor, input.allowed_year);
  return repo.createRoom(input);
}

/** Lists rooms with optional hostel and vacancy filters. */

async function listRooms(query) {
  return repo.listRooms(query);
}

/** Updates room layout and availability without exceeding occupancy. */

async function updateRoom(id, input) {
  const current = await repo.findRoom(id);
  if (!current) throw new AppError('Room not found', 404);
  if (current.current_occupancy > 0 && input.status !== 'AVAILABLE')
    throw new AppError(
      'Vacate current occupants before closing or marking a room for maintenance',
      409
    );
  await validateLayout(current.hostel_id, input.floor, input.allowed_year, id);
  const room = await repo.updateRoom(id, input);
  if (!room) throw new AppError('Room not found or capacity is below current occupancy', 409);
  return room;
}

module.exports = { createHostel, listHostels, createRoom, listRooms, updateRoom };

module.exports.updateHostel = async (id, input) => {
  const result = await repo.updateHostel(id, input);
  if (!result) throw new AppError('Hostel not found or floors are below an existing room', 409);
  return result;
};

async function validateLayout(hostelId, floor, year, roomId) {
  const hostel = await repo.findHostel(hostelId);
  if (!hostel) throw new AppError('Hostel not found', 404);
  if (floor > hostel.total_floors) throw new AppError('Floor exceeds hostel floors', 400);
  if (roomId && year && (await repo.hasIneligibleOccupant(roomId, year)))
    throw new AppError('Current occupants do not match this year rule', 409);
}
