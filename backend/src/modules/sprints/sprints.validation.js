const Joi = require('joi');

const pagination = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const create = {
  compiled: Joi.object({
    body: Joi.object({
      project_id: Joi.string().uuid({ version: 'uuidv4' }).required(),
      name: Joi.string().min(1).max(255).required(),
      status: Joi.string().valid('planning', 'active', 'completed').default('planning'),
      start_date: Joi.date().iso().allow(null).optional(),
      end_date: Joi.date().iso().allow(null).optional(),
      description: Joi.string().allow('', null).optional(),
    }).required(),
  }),
  body: true,
};

const list = {
  compiled: Joi.object({
    query: pagination.keys({
      projectId: Joi.string().uuid({ version: 'uuidv4' }).required(),
    }).required(),
  }),
  query: true,
};

const getById = {
  compiled: Joi.object({ params: Joi.object({ id: Joi.string().uuid({ version: 'uuidv4' }).required() }).required() }),
  params: true,
};

const update = {
  compiled: Joi.object({
    params: Joi.object({ id: Joi.string().uuid({ version: 'uuidv4' }).required() }).required(),
    body: Joi.object({
      name: Joi.string().min(1).max(255).optional(),
      status: Joi.string().valid('planning', 'active', 'completed').optional(),
      start_date: Joi.date().iso().allow(null).optional(),
      end_date: Joi.date().iso().allow(null).optional(),
      description: Joi.string().allow('', null).optional(),
    }).required(),
  }),
  params: true,
  body: true,
};

const remove = getById;

const search = {
  compiled: Joi.object({
    query: pagination.keys({
      name: Joi.string().min(1).optional(),
      projectId: Joi.string().uuid({ version: 'uuidv4' }).optional(),
    }).required(),
  }),
  query: true,
};

module.exports = { create, list, getById, update, remove, search };
