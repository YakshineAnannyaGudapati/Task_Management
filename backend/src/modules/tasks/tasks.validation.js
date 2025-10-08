const Joi = require('joi');

const pagination = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

const create = {
  compiled: Joi.object({
    body: Joi.object({
      sprint_id: Joi.string().uuid({ version: 'uuidv4' }).required(),
      project_id: Joi.string().uuid({ version: 'uuidv4' }).required(),
      name: Joi.string().min(1).max(255).required(),
      description: Joi.string().allow('', null).optional(),
      status: Joi.string().valid('todo', 'in_progress', 'done').default('todo'),
      priority: Joi.string().valid('low', 'medium', 'high').default('medium'),
      assignee_id: Joi.string().uuid({ version: 'uuidv4' }).allow(null).optional(),
      due_date: Joi.date().iso().allow(null).optional(),
    }).required(),
  }),
  body: true,
};

const list = {
  compiled: Joi.object({
    query: pagination.keys({
      sprintId: Joi.string().uuid({ version: 'uuidv4' }).optional(),
      assigneeId: Joi.string().uuid({ version: 'uuidv4' }).optional(),
    }).required(),
  }),
  query: true,
};

const getById = {
  compiled: Joi.object({
    params: Joi.object({ id: Joi.string().uuid({ version: 'uuidv4' }).required() }).required(),
  }),
  params: true,
};

const update = {
  compiled: Joi.object({
    params: Joi.object({ id: Joi.string().uuid({ version: 'uuidv4' }).required() }).required(),
    body: Joi.object({
      name: Joi.string().min(1).max(255).optional(),
      description: Joi.string().allow('', null).optional(),
      status: Joi.string().valid('todo', 'in_progress', 'done').optional(),
      priority: Joi.string().valid('low', 'medium', 'high').optional(),
      assignee_id: Joi.string().uuid({ version: 'uuidv4' }).allow(null).optional(),
      sprint_id: Joi.string().uuid({ version: 'uuidv4' }).optional(),
      project_id: Joi.string().uuid({ version: 'uuidv4' }).optional(),
      due_date: Joi.date().iso().allow(null).optional(),
    }).required(),
  }),
  params: true,
  body: true,
};

const remove = getById;

module.exports = { create, list, getById, update, remove };
