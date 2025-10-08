const Joi = require('joi');

const pagination = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const uuidParam = Joi.object({ id: Joi.string().uuid({ version: 'uuidv4' }).required() });

const create = {
  compiled: Joi.object({
    body: Joi.object({
      name: Joi.string().min(1).max(255).required(),
      description: Joi.string().allow('', null).optional(),
      status: Joi.string().valid('planned', 'in_progress', 'completed', 'on_hold').default('planned'),
      start_date: Joi.date().iso().allow(null).optional(),
      end_date: Joi.date().iso().allow(null).optional(),
      due_date: Joi.date().iso().allow(null).optional(),
    }).required(),
  }),
  body: true,
};

const update = {
  compiled: Joi.object({
    params: uuidParam.required(),
    body: Joi.object({
      name: Joi.string().min(1).max(255).optional(),
      description: Joi.string().allow('', null).optional(),
      status: Joi.string().valid('planned', 'in_progress', 'completed', 'on_hold').optional(),
      start_date: Joi.date().iso().allow(null).optional(),
      end_date: Joi.date().iso().allow(null).optional(),
      due_date: Joi.date().iso().allow(null).optional(),
    }).required(),
  }),
  params: true,
  body: true,
};

const list = {
  compiled: Joi.object({
    query: pagination.required(),
  }),
  query: true,
};

const search = {
  compiled: Joi.object({
    query: pagination.keys({ name: Joi.string().min(1).optional() }).required(),
  }),
  query: true,
};

const getById = { compiled: Joi.object({ params: uuidParam.required() }), params: true };
const remove = getById;

const teamGet = getById;

const teamAdd = {
  compiled: Joi.object({
    params: uuidParam.required(),
    body: Joi.object({
      user_id: Joi.string().uuid({ version: 'uuidv4' }).required(),
      role: Joi.string().valid('admin', 'manager', 'scrum_master', 'employee').required(),
    }).required(),
  }),
  params: true,
  body: true,
};

const teamRemove = {
  compiled: Joi.object({
    params: Joi.object({
      id: Joi.string().uuid({ version: 'uuidv4' }).required(),
      userId: Joi.string().uuid({ version: 'uuidv4' }).required(),
    }).required(),
  }),
  params: true,
};

const teamUpdate = {
  compiled: Joi.object({
    params: Joi.object({
      id: Joi.string().uuid({ version: 'uuidv4' }).required(),
      userId: Joi.string().uuid({ version: 'uuidv4' }).required(),
    }).required(),
    body: Joi.object({
      role: Joi.string().valid('admin', 'manager', 'scrum_master', 'employee').optional(),
      status: Joi.string().valid('active', 'inactive', 'pending').optional(),
    }).required(),
  }),
  params: true,
  body: true,
};

module.exports = { create, update, list, getById, remove, search, teamGet, teamAdd, teamRemove, teamUpdate };

