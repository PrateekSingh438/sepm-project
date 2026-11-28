const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const AppError = require('../../utils/AppError');
const repo = require('./auth.repository');

/** Verifies credentials and issues an eight-hour access token. */
async function login({ email, password }) {
  const user = await repo.findByEmail(email);
  if (!user || !user.is_active || !(await bcrypt.compare(password, user.password_hash)))
    throw new AppError('Invalid email or password', 401);
  const token = jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  });
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone },
  };
}

/** Returns the signed-in user's public profile. */
async function getMe(userId) {
  const user = await repo.findPublicById(userId);
  if (!user) throw new AppError('User not found', 404);
  return user;
}

module.exports = { login, getMe };
