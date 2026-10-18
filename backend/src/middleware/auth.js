const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

function auth(req, _res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return next(new AppError('Authentication required', 401));
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.userId, role: payload.role };
    return next();
  } catch {
    return next(new AppError('Invalid or expired token', 401));
  }
}

module.exports = auth;
