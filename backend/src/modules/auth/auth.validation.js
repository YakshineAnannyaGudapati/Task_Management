const Joi = require('joi');

const signin = {
  compiled: Joi.object({
    body: Joi.object({
      email: Joi.string().email().required(),
      password: Joi.string().min(6).max(100).required(),
    }).required(),
  }),
  body: true,
};

const forgotPassword = {
  compiled: Joi.object({
    body: Joi.object({
      email: Joi.string().email().required(),
    }).required(),
  }),
  body: true,
};

const resetPassword = {
  compiled: Joi.object({
    body: Joi.object({
      token: Joi.string().required(),
      new_password: Joi.string().min(8).max(100).required(),
    }).required(),
  }),
  body: true,
};

module.exports = { signin, forgotPassword, resetPassword };
