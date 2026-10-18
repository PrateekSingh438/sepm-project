const AppError = require('../../utils/AppError');
const repo = require('./rooms.repository');

/** Creates a hostel. */
async function createHostel(input) { return repo.createHostel(input); }
/** Lists hostels for room administration. */
async function listHostels(query) { return repo.listHostels(query); }
/** Creates a room in an existing hostel. */
async function createRoom(input) { return repo.createRoom(input); }
/** Lists rooms with optional hostel and vacancy filters. */
async function listRooms(query) { return repo.listRooms(query); }
/** Updates room layout and availability without exceeding occupancy. */
async function updateRoom(id, input) { const room = await repo.updateRoom(id, input); if (!room) throw new AppError('Room not found or capacity is below current occupancy', 409); return room; }
module.exports = { createHostel, listHostels, createRoom, listRooms, updateRoom };
