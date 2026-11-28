const bcrypt = require('bcrypt');

const { withTransaction } = require('../../config/db');

const AppError = require('../../utils/AppError');

const repo = require('./students.repository');

/** Creates a student account and its student record atomically. */

async function createStudent(input) {
  const passwordHash = await bcrypt.hash(input.password, 10);

  return withTransaction((client) => repo.create(client, input, passwordHash));
}

/** Returns a page of student records. */

async function listStudents(query) {
  return repo.list(query);
}

/** Reads one student after enforcing student self access. */

async function getStudent(id, user) {
  const student = await repo.findById(id);

  if (!student) throw new AppError('Student not found', 404);

  if (user.role === 'STUDENT' && student.user_id !== user.id)
    throw new AppError('You can only view your own record', 403);

  return student;
}

/** Updates a student's academic and guardian details. */

async function updateStudent(id, input) {
  const student = await withTransaction((client) => repo.update(client, id, input));

  if (!student) throw new AppError('Student not found', 404);

  return student;
}

module.exports = { createStudent, listStudents, getStudent, updateStudent };

module.exports.directory = (query) => repo.directory(query);

module.exports.getMine = async (userId) => {
  const student = await repo.findMine(userId);
  if (!student) throw new AppError('Student record not found', 404);
  return student;
};
