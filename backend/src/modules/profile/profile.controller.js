const catchAsync = require('../../utils/catchAsync');
const service = require('./profile.service');

exports.get = catchAsync(async (req, res) => {
  const userId = req.user?.id;
  const profile = await service.getProfile(userId);
  res.json(profile);
});

exports.update = catchAsync(async (req, res) => {
  const userId = req.user?.id;
  const profile = await service.updateProfile(userId, req.body);
  res.json(profile);
});
