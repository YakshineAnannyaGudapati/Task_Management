const catchAsync = require('../../utils/catchAsync');
const { getPagination, getMeta } = require('../../utils/pagination');
const service = require('./sprints.service');

exports.create = catchAsync(async (req, res) => {
  const actorId = req.user?.id || null;
  const created = await service.create(req.body, actorId);
  res.status(201).json(created);
});

exports.list = catchAsync(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { data, total } = await service.listByProject({ projectId: req.query.projectId, limit, offset });
  res.json({ data, meta: getMeta(total, page, limit) });
});

exports.getById = catchAsync(async (req, res) => {
  const item = await service.getById(req.params.id);
  res.json(item);
});

exports.update = catchAsync(async (req, res) => {
  const actorId = req.user?.id || null;
  const item = await service.update(req.params.id, req.body, actorId);
  res.json(item);
});

exports.remove = catchAsync(async (req, res) => {
  const actorId = req.user?.id || null;
  await service.remove(req.params.id, actorId);
  res.status(204).send();
});

exports.search = catchAsync(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { data, total } = await service.search({ name: req.query.name, projectId: req.query.projectId, limit, offset });
  res.json({ data, meta: getMeta(total, page, limit) });
});
