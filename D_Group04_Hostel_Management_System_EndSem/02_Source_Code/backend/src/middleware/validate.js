const AppError = require('../utils/AppError');

module.exports = (schema) => (req, _res, next) => {
  const result = schema.safeParse({ body: req.body, params: req.params, query: req.query });

  if (!result.success)
    return next(new AppError(result.error.issues.map((issue) => issue.message).join(', '), 400));

  req.validated = result.data;

  if (result.data.body) req.body = result.data.body;

  if (result.data.params) req.params = result.data.params;

  if (result.data.query) req.query = result.data.query;

  return next();
};
