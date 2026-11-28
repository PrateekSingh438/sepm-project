module.exports = (error, _req, res, _next) => {
  const codes = {
    23505: 409,
    23503: 400,
    23514: 400,
    '22P02': 400,
    22007: 400,
    22008: 400,
    '40P01': 409,
    ECONNREFUSED: 503,
  };

  const statusCode = error.statusCode || error.status || codes[error.code] || 500;

  const message =
    error.code === 'ECONNREFUSED'
      ? 'Database unavailable. Please try again shortly.'
      : statusCode >= 500
        ? 'Internal server error'
        : error.code === '23505'
          ? 'Record already exists'
          : error.code === '23503'
            ? 'The selected related record does not exist or is still in use'
            : ['23514', '22P02', '22007', '22008'].includes(error.code)
              ? 'Invalid value. Check dates, numbers and record selections.'
              : error.code === '40P01'
                ? 'Another update is in progress. Please retry.'
                : error.message;

  res.status(statusCode).json({ success: false, message });
};
