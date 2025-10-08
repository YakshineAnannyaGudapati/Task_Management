const catchAsync = require('../../utils/catchAsync');
const { getPagination, getMeta } = require('../../utils/pagination');
const service = require('./projects.service');

exports.create = catchAsync(async (req, res) => {
  const actorId = req.user?.id;
  const created = await service.createProject(req.body, actorId);
  res.status(201).json({ data: created });
});

exports.list = catchAsync(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { data, total } = await service.listProjects({ user: req.user, limit, offset });
  res.json({ data, meta: getMeta(total, page, limit) });
});

exports.getById = catchAsync(async (req, res) => {
  const item = await service.getProject(req.params.id, req.user);
  res.json({ data: item });
});

exports.update = catchAsync(async (req, res) => {
  const actorId = req.user?.id;
  const item = await service.updateProject(req.params.id, req.body, actorId);
  res.json({ data: item });
});

exports.remove = catchAsync(async (req, res) => {
  const actorId = req.user?.id;
  await service.deleteProject(req.params.id, actorId);
  res.status(204).send();
});

exports.getTeam = catchAsync(async (req, res) => {
  const team = await service.getTeam(req.params.id);
  res.json({ data: team });
});

exports.addTeamMember = catchAsync(async (req, res) => {
  const actorId = req.user?.id;
  const result = await service.addTeamMember(req.params.id, req.body, actorId);
  res.status(201).json({ data: result });
});

exports.updateTeamMember = catchAsync(async (req, res) => {
  const actorId = req.user?.id;
  const result = await service.updateTeamMember(req.params.id, req.params.userId, req.body, actorId);
  res.json({ data: result });
});

exports.removeTeamMember = catchAsync(async (req, res) => {
  const actorId = req.user?.id;
  await service.removeTeamMember(req.params.id, req.params.userId, actorId);
  res.status(204).send();
});

exports.search = catchAsync(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { data, total } = await service.search({
    user: req.user,
    name: req.query.name,
    limit,
    offset
  });
  res.json({ data, meta: getMeta(total, page, limit) });
});
