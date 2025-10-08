const ApiError = require('../utils/ApiError');

module.exports = function errorMiddleware(err, req, res, next) {
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    const details = err.errors?.map(e => ({ message: e.message, path: e.path })) || [];
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Validation failed', details } });
  }

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ error: { code: err.code || 'API_ERROR', message: err.message, details: err.details } });
  }

  console.error(err);
  return res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Something went wrong' } });
};
