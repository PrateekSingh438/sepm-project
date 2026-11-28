const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const repo = require('../modules/auth/auth.repository');

async function auth(req, _res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return next(new AppError('Authentication required', 401));
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await repo.findPublicById(payload.userId);
    if (!user) return next(new AppError('Account is inactive or unavailable', 401));
    req.user = { id: user.id, role: user.role };
    return next();
  } catch (error) {
    if (!['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name))
      return next(error);
    return next(new AppError('Invalid or expired token', 401));
  }
}

module.exports = auth;
