const catchAsync = require('../../utils/catchAsync');
const { getPagination, getMeta } = require('../../utils/pagination');
const service = require('./tasks.service');
const ApiError = require('../../utils/ApiError');

function hasElevated(roles) {
  const r = roles || [];
  return r.includes('admin') || r.includes('manager') || r.includes('scrum_master');
}

exports.create = catchAsync(async (req, res) => {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required');
  }
  
  console.log('Creating task with user:', {
    userId: req.user.id,
    roles: req.user.roles,
    payload: req.body
  });
  
  const created = await service.create(req.body, req.user);
  res.status(201).json(created);
});

exports.list = catchAsync(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { data, total } = await service.list({ sprintId: req.query.sprintId, assigneeId: req.query.assigneeId, limit, offset });
  res.json({ data, meta: getMeta(total, page, limit) });
});

exports.getById = catchAsync(async (req, res) => {
  const item = await service.getById(req.params.id);
  res.json(item);
});

exports.update = catchAsync(async (req, res, next) => {
  const actorId = req.user?.id || null;
  const roles = req.user?.roles || [];

  // Employees can only update status (and optionally assignee to themselves?) per requirement: update status
  if (!hasElevated(roles)) {
    const allowed = {};
    if (typeof req.body.status !== 'undefined') allowed.status = req.body.status;
    // Ensure employees cannot modify other fields
    if (Object.keys(allowed).length === 0) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Employees can only update task status' } });
    }
    const item = await service.update(req.params.id, allowed, actorId);
    return res.json(item);
  }

  const item = await service.update(req.params.id, req.body, actorId);
  res.json(item);
});

exports.remove = catchAsync(async (req, res) => {
  const actorId = req.user?.id || null;
  await service.remove(req.params.id, actorId);
  res.status(204).send();
});
