const Joi = require('joi');

const create = {
  compiled: Joi.object({
    body: Joi.object({
      first_name: Joi.string().min(1).max(100).required(),
      last_name: Joi.string().min(1).max(100).required(),
      email: Joi.string().email().required(),
      roles: Joi.array().items(Joi.string().valid('admin', 'manager', 'scrum_master', 'employee')).default([]),
      profile_image: Joi.string().uri().allow(null, '').optional(),
    }).required(),
  }),
  body: true,
};

const update = {
  compiled: Joi.object({
    params: Joi.object({ id: Joi.string().uuid({ version: 'uuidv4' }).required() }).required(),
    body: Joi.object({
      first_name: Joi.string().min(1).max(100).optional(),
      last_name: Joi.string().min(1).max(100).optional(),
      email: Joi.string().email().optional(),
      password: Joi.string().min(8).max(100).optional(),
      roles: Joi.array().items(Joi.string().valid('admin', 'manager', 'scrum_master', 'employee')).optional(),
      profile_image: Joi.string().uri().allow(null, '').optional(),
    }).required(),
  }),
  body: true,
  params: true,
};

const getById = {
  compiled: Joi.object({
    params: Joi.object({ id: Joi.string().uuid({ version: 'uuidv4' }).required() }).required(),
  }),
  params: true,
};

const list = {
  compiled: Joi.object({
    query: Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(10),
    }).required(),
  }),
  query: true,
};

const remove = getById;

module.exports = { create, update, getById, list, remove };
