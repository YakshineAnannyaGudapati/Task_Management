const { Op } = require('sequelize');
const { User, Role, UserRole, sequelize } = require('../../database/models');
const ApiError = require('../../utils/ApiError');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const { sendSignupEmail } = require('../../services/email/email.service');

// ===== LIST USERS =====
async function listUsers({ page, limit, offset }) {
  const { rows, count } = await User.findAndCountAll({
    where: { deleted: false },
    include: [{ model: Role, through: { attributes: [] } }],
    order: [['created_at', 'DESC']],
    limit,
    offset,
  });
  const data = rows.map(u => ({
    id: u.id,
    first_name: u.first_name,
    last_name: u.last_name,
    email: u.email,
    role: u.Roles?.[0]?.name || null,
    roles: u.Roles?.map(r => r.name) || [],
    status: u.status,
    profile_image: u.profile_image,
    created_at: u.created_at,
    updated_at: u.updated_at,
    
  }));
  return { data, total: count };
}

// ===== GET USER =====
async function getUser(id) {
  const user = await User.findOne({ 
    where: { id, deleted: false }, 
    include: [{ model: Role, through: { attributes: [] } }] 
  });
  if (!user) throw new ApiError(404, 'User not found');
  return {
    id: user.id,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    role: user.Roles?.[0]?.name || null,
    roles: user.Roles?.map(r => r.name) || [],
    status: user.status,
    profile_image: user.profile_image,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };
}

// ===== CREATE USER WITH SIGNUP EMAIL =====
async function createUser(payload, actorId) {
  const { first_name, last_name, email, roles = [], profile_image } = payload;

  return await sequelize.transaction(async (t) => {
    const user = await User.create(
      {
        first_name,
        last_name,
        email,
        profile_image,
        status: 'pending',
        created_by: actorId,
        updated_by: actorId,
      },
      { transaction: t }
    );

    // Assign roles
    if (roles.length) {
      const roleRows = await Role.findAll({ 
        where: { name: { [Op.in]: roles } },
        transaction: t 
      });

      const roleIds = roleRows.map(r => r.id);
      await Promise.all(
        roleIds.map(role_id => UserRole.create({ user_id: user.id, role_id }, { transaction: t }))
      );
    }

    // Send signup email
    await sendSignupEmail(user);

    // Fetch user with roles
    const created = await User.findByPk(user.id, {
      include: [{ model: Role, through: { attributes: [] } }],
      transaction: t
    });

    return {
      id: created.id,
      first_name: created.first_name,
      last_name: created.last_name,
      email: created.email,
      roles: created.Roles?.map(r => r.name) || [],
      role: created.Roles?.[0]?.name || null,
      status: created.status,
      profile_image: created.profile_image,
      created_at: created.created_at,
      updated_at: created.updated_at,
    };
  });
}

// ===== UPDATE USER =====
async function updateUser(id, payload, actorId) {
  const { first_name, last_name, email, password, roles, profile_image } = payload;
  return await sequelize.transaction(async (t) => {
    const user = await User.findOne({ 
      where: { id, deleted: false },
      include: [{ model: Role, through: { attributes: [] } }],
      transaction: t 
    });
    
    if (!user) throw new ApiError(404, 'User not found');

    // Check if user is admin and prevent role changes
    const isAdmin = user.Roles?.some(role => role.name === 'admin');
    if (isAdmin && Array.isArray(roles) && !roles.includes('admin')) {
      throw new ApiError(403, 'Cannot remove admin role from admin users');
    }

    const updates = { first_name, last_name, email, profile_image, updated_by: actorId, updated_at: new Date() };
    if (password) updates.password = await bcrypt.hash(password, 10);
    await user.update(updates, { transaction: t });

    if (Array.isArray(roles)) {
      // Don't allow removing all roles from a user
      if (roles.length === 0) {
        throw new ApiError(400, 'User must have at least one role');
      }
      
      await UserRole.destroy({ where: { user_id: id }, force: true, transaction: t });
      if (roles.length) {
        const roleRows = await Role.findAll({ where: { name: { [Op.in]: roles } }, transaction: t });
        await Promise.all(roleRows.map(r => UserRole.create({ user_id: id, role_id: r.id }, { transaction: t })));
      }
    }

    const updated = await User.findByPk(id, { include: [{ model: Role, through: { attributes: [] } }], transaction: t });
    return {
      id: updated.id,
      first_name: updated.first_name,
      last_name: updated.last_name,
      email: updated.email,
      roles: updated.Roles?.map(r => r.name) || [],
      profile_image: updated.profile_image,
      created_at: updated.created_at,
      updated_at: updated.updated_at,
    };
  });
}

// ===== DELETE USER =====
async function deleteUser(id, actorId) {
  const user = await User.findOne({ 
    where: { id, deleted: false },
    include: [{ model: Role, through: { attributes: [] } }]
  });
  
  if (!user) throw new ApiError(404, 'User not found');
  
  // Check if user has admin role
  const isAdmin = user.Roles?.some(role => role.name === 'admin');
  if (isAdmin) {
    throw new ApiError(403, 'Cannot delete admin users');
  }
  
  await user.update({ 
    deleted: true, 
    deleted_by: actorId, 
    updated_by: actorId, 
    updated_at: new Date() 
  });
}

// ===== SEARCH USERS =====
async function searchUsers({ name, role, limit, offset }) {
  const where = { deleted: false };
  if (name) {
    where[Op.or] = [
      { first_name: { [Op.iLike]: `%${name}%` } },
      { last_name: { [Op.iLike]: `%${name}%` } },
      { email: { [Op.iLike]: `%${name}%` } },
    ];
  }
  const include = [{ model: Role, through: { attributes: [] } }];
  if (role) {
    include[0].where = { name: role };
    include[0].required = true;
  }
  const { rows, count } = await User.findAndCountAll({ where, include, order: [['created_at', 'DESC']], limit, offset, distinct: true });
  const data = rows.map(u => ({
    id: u.id,
    first_name: u.first_name,
    last_name: u.last_name,
    email: u.email,
    roles: u.Roles?.map(r => r.name) || [],
    profile_image: u.profile_image,
    created_at: u.created_at,
    updated_at: u.updated_at,
  }));
  return { data, total: count };
}

// ===== RESEND SIGNUP EMAIL =====
async function resendSignupEmail(userId, actorId) {
  const user = await User.findOne({ where: { id: userId, deleted: false } });
  if (!user) throw new ApiError(404, 'User not found');
  if (user.status === 'active') throw new ApiError(400, 'User already active');

  user.status = 'pending';
  user.updated_by = actorId;
  user.updated_at = new Date();
  await user.save();

  await sendSignupEmail(user);
}

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  searchUsers,
  resendSignupEmail
};
