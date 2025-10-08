const catchAsync = require('../../utils/catchAsync');
const { getPagination, getMeta } = require('../../utils/pagination');
const usersService = require('./users.service');

exports.createUser = catchAsync(async (req, res) => {
  const actorId = req.user?.id || null;
  const created = await usersService.createUser(req.body, actorId);
  res.status(201).json(created);
});

exports.listUsers = catchAsync(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { data, total } = await usersService.listUsers({ page, limit, offset });
  res.json({ data, meta: getMeta(total, page, limit) });
});

exports.getUser = catchAsync(async (req, res) => {
  const user = await usersService.getUser(req.params.id);
  res.json(user);
});

exports.updateUser = catchAsync(async (req, res) => {
  const actorId = req.user?.id || null;
  const updated = await usersService.updateUser(req.params.id, req.body, actorId);
  res.json(updated);
});

exports.deleteUser = catchAsync(async (req, res) => {
  const actorId = req.user?.id || null;
  await usersService.deleteUser(req.params.id, actorId);
  res.status(204).send();
});

exports.search = catchAsync(async (req, res) => {
  const { page, limit, offset } = getPagination(req.query);
  const { data, total } = await usersService.searchUsers({ name: req.query.name, role: req.query.role, limit, offset });
  res.json({ data, meta: getMeta(total, page, limit) });
});

  // Resend signup email if token expired
  exports.resendSignupEmail = catchAsync(async (req, res) => {
    const userId = req.params.id;
    await usersService.resendSignupEmail(userId, req.user?.id || null);
    res.json({ message: 'Signup email resent.' });
  });
