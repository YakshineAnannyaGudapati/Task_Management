const { Op } = require('sequelize');
const { Project, ProjectUser, Role, User, Task, sequelize } = require('../../database/models');
const ApiError = require('../../utils/ApiError');

async function computeProjectProgress(projectId) {
  const total = await Task.count({ where: { project_id: projectId, deleted: false } });
  const completed = await Task.count({ where: { project_id: projectId, deleted: false, status: 'done' } });
  const percent = total ? Math.round((completed / total) * 100) : 0;
  return { total, completed, percent };
}

async function toProjectDTO(row, progress) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    status: row.status,
    start_date: row.start_date,
    end_date: row.end_date,
    due_date: row.due_date,
    created_at: row.created_at,
    updated_at: row.updated_at,
    ...(progress
      ? {
          total_tasks: progress.total,
          completed_tasks: progress.completed,
          progress: progress.percent,
        }
      : {}),
  };
}
async function createProject(payload, actorId) {
  const { name, description, status = 'planned', due_date, start_date, end_date, members = [] } = payload;

  return await sequelize.transaction(async (t) => {
    const created = await Project.create(
      { name, description, status, due_date, start_date, end_date, created_by: actorId, updated_by: actorId },
      { transaction: t }
    );

    // Add creator as member
    const creatorMapping = await ProjectUser.create(
      { project_id: created.id, user_id: actorId, role: 'employee', status: 'active', deleted: false },
      { transaction: t }
    );

    // Add other assigned members (avoid duplicate for creator)
    const uniqueMemberIds = Array.from(new Set((members || []).filter((id) => id && id !== actorId)));
    console.log(`createProject: adding members to project ${created.id}:`, uniqueMemberIds);
    for (const user_id of uniqueMemberIds) {
      try {
        // use findOrCreate to avoid unique constraint errors if mapping exists
        await ProjectUser.findOrCreate({
          where: { project_id: created.id, user_id },
          defaults: { project_id: created.id, user_id, role: 'employee', status: 'active', deleted: false },
          transaction: t,
        });
      } catch (err) {
        console.error(`createProject: failed to add member ${user_id} to project ${created.id}:`, err.message || err);
      }
    }

    const dto = await toProjectDTO(created, await computeProjectProgress(created.id));

    // Include members so frontend sees them immediately
    dto.members = [
      {
        user_id: actorId,
        role: creatorMapping.role,
        status: creatorMapping.status,
      },
      ...uniqueMemberIds.map((id) => ({ user_id: id, role: 'employee', status: 'active' })),
    ];

    return dto;
  });
}

async function listProjects({ user, limit, offset }) {
  const where = { deleted: false };

  // If user is not admin/manager, only show projects they're part of
  if (!user.roles.includes('admin') && !user.roles.includes('manager')) {
    const projectIds = await ProjectUser.findAll({
      where: { user_id: user.id, deleted: false },
      attributes: ['project_id'],
    }).then((rows) => rows.map((r) => r.project_id));

    where.id = { [Op.in]: projectIds };
  }

  const { rows, count } = await Project.findAndCountAll({
    where,
    order: [['created_at', 'DESC']],
    limit,
    offset,
  });

  const data = await Promise.all(
    rows.map(async (p) => toProjectDTO(p, await computeProjectProgress(p.id)))
  );
  return { data, total: count };
}

async function getProject(id, user) {
  const row = await Project.findOne({ where: { id, deleted: false } });
  if (!row) throw new ApiError(404, 'Project not found');

  // Check if user has access
  if (!user.roles.includes('admin') && !user.roles.includes('manager')) {
    const isMember = await ProjectUser.findOne({
      where: { project_id: id, user_id: user.id, deleted: false },
    });
    if (!isMember) throw new ApiError(403, 'You do not have access to this project');
  }

  return toProjectDTO(row, await computeProjectProgress(row.id));
}

async function updateProject(id, payload, actorId) {
  const { start_date, end_date, ...rest } = payload;
  const updates = {
    ...rest,
    start_date,
    end_date,
    updated_by: actorId,
    updated_at: new Date(),
  };
  const row = await Project.findOne({ where: { id, deleted: false } });
  if (!row) throw new ApiError(404, 'Project not found');
  await row.update(updates);
  return toProjectDTO(row, await computeProjectProgress(id));
}

async function deleteProject(id, actorId) {
  const row = await Project.findOne({ where: { id, deleted: false } });
  if (!row) throw new ApiError(404, 'Project not found');
  await row.update({
    deleted: true,
    deleted_by: actorId,
    updated_by: actorId,
    updated_at: new Date(),
  });
}

async function getTeam(projectId) {
  const project = await Project.findOne({ where: { id: projectId, deleted: false } });
  if (!project) throw new ApiError(404, 'Project not found');

  const mappings = await ProjectUser.findAll({
    where: { project_id: projectId, deleted: false },
    include: [
      {
        model: User,
        include: [{ model: Role, through: { attributes: [] } }],
      },
    ],
  });

  return mappings.map((m) => ({
    user_id: m.user_id,
    role: m.role,
    status: m.status,
    user: {
      id: m.User.id,
      first_name: m.User.first_name,
      last_name: m.User.last_name,
      email: m.User.email,
      profile_image: m.User.profile_image || null,
      roles: m.User.Roles ? m.User.Roles.map((r) => r.name) : [],
    },
  }));
}

async function addTeamMember(projectId, { user_id, role }, actorId) {
  console.log(`addTeamMember called with projectId: ${projectId}, user_id: ${user_id}, actorId: ${actorId}`);
  try {
    return await sequelize.transaction(async (t) => {
      const project = await Project.findOne({
        where: { id: projectId, deleted: false },
        transaction: t,
      });
      if (!project) throw new ApiError(404, 'Project not found');

      const user = await User.findOne({ where: { id: user_id, deleted: false }, transaction: t });
      if (!user) throw new ApiError(404, 'User not found');

      //  await ProjectUser.create({
      //   where: { project_id: projectId, user_id },
      //   defaults: {
      //     project_id: projectId,
      //     user_id,
      //     deleted: false,
      //   },
      //   transaction: t,
      // });

      await ProjectUser.create({
        project_id: projectId,
        user_id,
        role: role || 'employee',
        status: 'active',
        deleted: false,
      }, { transaction: t });

      // console.log("Mappings: ",mapping);
      // console.log("created: ",created);

      // if (!created) {
      //   await mapping.update(
      //     {
      //       deleted: false,
      //       deleted_by: null,
      //     },
      //     { transaction: t }
      //   );
      // }

      return { "message": "created successfully" };
    });
  } catch (error) {
    console.error(`Error in addTeamMember: ${error.message}`);
    throw error;
  }
}

async function updateTeamMember(projectId, userId, { role, status }, actorId) {
  const mapping = await ProjectUser.findOne({
    where: { project_id: projectId, user_id: userId, deleted: false },
  });
  if (!mapping) throw new ApiError(404, 'Team member not found');

  const updates = {};
  if (role) updates.role = role;
  if (status) updates.status = status;
  updates.updated_by = actorId;
  await mapping.update(updates);
  return {
    user_id: mapping.user_id,
    role: mapping.role,
    status: mapping.status,
  };
}

async function removeTeamMember(projectId, userId, actorId) {
  const mapping = await ProjectUser.findOne({
    where: {
      project_id: projectId,
      user_id: userId,
      deleted: false,
    },
  });
  if (!mapping) throw new ApiError(404, 'Team member not found');
  await mapping.update({
    deleted: true,
    deleted_by: actorId,
  });
}

async function search({ user, name, limit, offset }) {
  const where = { deleted: false };
  if (name)
    where.name = sequelize.where(
      sequelize.fn('LOWER', sequelize.col('name')),
      'LIKE',
      `%${name.toLowerCase()}%`
    );

  // If user is not admin/manager, only show projects they're part of
  if (!user.roles.includes('admin') && !user.roles.includes('manager')) {
    const projectIds = await ProjectUser.findAll({
      where: { user_id: user.id, deleted: false },
      attributes: ['project_id'],
    }).then((rows) => rows.map((r) => r.project_id));

    where.id = { [Op.in]: projectIds };
  }

  const { rows, count } = await Project.findAndCountAll({
    where,
    order: [['created_at', 'DESC']],
    limit,
    offset,
  });
  const data = await Promise.all(
    rows.map(async (p) => toProjectDTO(p, await computeProjectProgress(p.id)))
  );
  return { data, total: count };
}

module.exports = {
  createProject,
  listProjects,
  getProject,
  updateProject,
  deleteProject,
  getTeam,
  addTeamMember,
  updateTeamMember,
  removeTeamMember,
  search,
};
