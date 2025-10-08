const { User, Role } = require('../../database/models');
const ApiError = require('../../utils/ApiError');
const bcrypt = require('bcrypt');

function toDTO(user) {
  return {
    id: user.id,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    profile_image: user.profile_image, // ✅ keep as-is (don’t modify)
    roles: user.Roles?.map(r => r.name) || [],
    created_at: user.created_at,
    updated_at: user.updated_at,
  };
}

async function getProfile(userId) {
  const user = await User.findOne({
    where: { id: userId, deleted: false },
    include: [{ model: Role, through: { attributes: [] } }],
  });
  if (!user) throw new ApiError(404, 'User not found');
  return toDTO(user);
}

async function updateProfile(userId, payload) {
  const { first_name, last_name, profile_image, password } = payload;
  const user = await User.findOne({ where: { id: userId, deleted: false } });
  if (!user) throw new ApiError(404, 'User not found');

  const updates = {
    first_name,
    last_name,
    // ✅ Remove only “public/” if present, keep /images/profiles/... intact
    profile_image: profile_image?.replace(/^public\//, ''),
    updated_at: new Date(),
    updated_by: userId,
  };

  if (password) updates.password = await bcrypt.hash(password, 10);

  await user.update(updates);
  return getProfile(userId);
}

module.exports = { getProfile, updateProfile };
