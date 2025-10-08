const ApiError = require('../utils/ApiError');

function validate(schema) {
  return (req, res, next) => {
    const toValidate = {};
    if (schema.body) toValidate.body = req.body;
    if (schema.params) toValidate.params = req.params;
    if (schema.query) toValidate.query = req.query;

    const { value, error } = schema.compiled.validate(toValidate, { abortEarly: false, stripUnknown: true });
    if (error) {
      const details = error.details.map(d => ({ message: d.message, path: d.path }));
      return next(new ApiError(400, 'Validation failed', 'VALIDATION_ERROR', details));
    }

    if (schema.body) req.body = value.body ?? req.body;
    if (schema.params) req.params = value.params ?? req.params;
    if (schema.query) req.query = value.query ?? req.query;

    next();
  };
}

module.exports = validate;
