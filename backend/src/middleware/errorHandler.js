module.exports = (error, _req, res, _next) => {
  const statusCode = error.statusCode || (error.code === '23505' ? 409 : 500);
  const message = statusCode >= 500 ? 'Internal server error' : error.code === '23505' ? 'Record already exists' : error.message;
  res.status(statusCode).json({ success: false, message });
};
