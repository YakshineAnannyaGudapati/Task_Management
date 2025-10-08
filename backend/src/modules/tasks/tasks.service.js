const { Op } = require('sequelize');
const { Task, Sprint, Project, User, ProjectUser, Role } = require('../../database/models');
const ApiError = require('../../utils/ApiError');

function toDTO(row) {
  return {
    id: row.id,
    sprint_id: row.sprint_id,
    project_id: row.project_id,
    name: row.name,
    description: row.description,
    status: row.status,
    priority: row.priority,
    assignee_id: row.assignee_id,
    due_date: row.due_date,
    completed_at: row.completed_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function validateRefs({ sprint_id, project_id, assignee_id }) {
  const sprint = await Sprint.findOne({ where: { id: sprint_id, deleted: false } });
  if (!sprint) throw new ApiError(400, 'Invalid sprint');
  if (project_id && sprint.project_id !== project_id) throw new ApiError(400, 'Sprint does not belong to project');
  const project = await Project.findOne({ where: { id: sprint.project_id, deleted: false } });
  if (!project) throw new ApiError(400, 'Invalid project');
  if (assignee_id) {
    const assignee = await User.findOne({ where: { id: assignee_id, deleted: false } });
    if (!assignee) throw new ApiError(400, 'Invalid assignee');
  }
}

async function create(payload, user) {
  const { sprint_id, project_id, name, description, status = 'todo', priority = 'medium', assignee_id, due_date } = payload;
  
  // Check if user has access to create tasks in this project
  const isAdmin = user.roles?.includes('admin');
  const isManager = user.roles?.includes('manager');
  const isScrumMaster = user.roles?.includes('scrum_master');
  
  // Admins, managers, and scrum masters can create tasks without being project members
  if (isAdmin || isManager || isScrumMaster) {
    // Allow task creation
  } else {
    // For other roles, check if they are a project member
    const projectMember = await ProjectUser.findOne({
      where: { project_id, user_id: user.id, deleted: false }
    });
    
    if (!projectMember) {
      throw new ApiError(403, 'You do not have permission to create tasks in this project');
    }
  }

  await validateRefs({ sprint_id, project_id, assignee_id });
  const t = await Task.create({ 
    sprint_id, 
    project_id, 
    name, 
    description, 
    status, 
    priority, 
    assignee_id, 
    due_date, 
    created_by: user.id, 
    updated_by: user.id 
  });
  return toDTO(t);
}

async function list({ sprintId, assigneeId, limit, offset }) {
  const where = { deleted: false };
  if (sprintId) where.sprint_id = sprintId;
  if (assigneeId) where.assignee_id = assigneeId;
  const { rows, count } = await Task.findAndCountAll({ where, order: [['created_at', 'DESC']], limit, offset });
  return { data: rows.map(toDTO), total: count };
}

async function getById(id) {
  const t = await Task.findOne({ where: { id, deleted: false } });
  if (!t) throw new ApiError(404, 'Task not found');
  return toDTO(t);
}

async function update(id, payload, actorId) {
  const t = await Task.findOne({ where: { id, deleted: false } });
  if (!t) throw new ApiError(404, 'Task not found');

  if (payload.sprint_id || payload.project_id || payload.assignee_id) {
    await validateRefs({
      sprint_id: payload.sprint_id || t.sprint_id,
      project_id: payload.project_id || t.project_id,
      assignee_id: payload.assignee_id,
    });
  }

  const updates = { ...payload, updated_by: actorId, updated_at: new Date() };
  if (payload.status) {
    if (payload.status === 'done' && !t.completed_at) updates.completed_at = new Date();
    if (payload.status !== 'done' && t.completed_at) updates.completed_at = null;
  }
  await t.update(updates);
  return toDTO(t);
}

async function remove(id, actorId) {
  const t = await Task.findOne({ where: { id, deleted: false } });
  if (!t) throw new ApiError(404, 'Task not found');
  await t.update({ deleted: true, deleted_by: actorId, updated_by: actorId, updated_at: new Date() });
}

module.exports = { create, list, getById, update, remove };
