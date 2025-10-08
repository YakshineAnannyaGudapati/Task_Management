const { Op } = require('sequelize');
const { Sprint, Task, Project, sequelize } = require('../../database/models');
const ApiError = require('../../utils/ApiError');

function toDTO(row, progress) {
  return {
    id: row.id,
    project_id: row.project_id,
    name: row.name,
    status: row.status,
    start_date: row.start_date,
    end_date: row.end_date,
    description: row.description,
    created_at: row.created_at,
    updated_at: row.updated_at,
    ...(progress ? { total_tasks: progress.total, completed_tasks: progress.completed, progress: progress.percent } : {}),
  };
}

async function computeSprintProgress(sprintId) {
  const total = await Task.count({ where: { sprint_id: sprintId, deleted: false } });
  const completed = await Task.count({ where: { sprint_id: sprintId, deleted: false, status: 'done' } });
  const percent = total ? Math.round((completed / total) * 100) : 0;
  return { total, completed, percent };
}

async function create(payload, actorId) {
  const { project_id, name, status = 'planning', start_date, end_date, description } = payload;
  const proj = await Project.findOne({ where: { id: project_id, deleted: false } });
  if (!proj) throw new ApiError(400, 'Invalid project');
  const s = await Sprint.create({ project_id, name, status, start_date, end_date, description, created_by: actorId, updated_by: actorId });
  const progress = await computeSprintProgress(s.id);
  return toDTO(s, progress);
}

async function listByProject({ projectId, limit, offset }) {
  const { rows, count } = await Sprint.findAndCountAll({ where: { deleted: false, project_id: projectId }, order: [['created_at', 'DESC']], limit, offset });
  const data = await Promise.all(rows.map(async s => toDTO(s, await computeSprintProgress(s.id))));
  return { data, total: count };
}

async function getById(id) {
  const s = await Sprint.findOne({ where: { id, deleted: false } });
  if (!s) throw new ApiError(404, 'Sprint not found');
  const progress = await computeSprintProgress(id);
  return toDTO(s, progress);
}

async function update(id, payload, actorId) {
  const s = await Sprint.findOne({ where: { id, deleted: false } });
  if (!s) throw new ApiError(404, 'Sprint not found');
  await s.update({ ...payload, updated_by: actorId, updated_at: new Date() });
  const progress = await computeSprintProgress(id);
  return toDTO(s, progress);
}

async function remove(id, actorId) {
  const s = await Sprint.findOne({ where: { id, deleted: false } });
  if (!s) throw new ApiError(404, 'Sprint not found');
  await s.update({ deleted: true, deleted_by: actorId, updated_by: actorId, updated_at: new Date() });
}

async function search({ name, projectId, limit, offset }) {
  const where = { deleted: false };
  if (name) where.name = sequelize.where(sequelize.fn('LOWER', sequelize.col('name')), 'LIKE', `%${name.toLowerCase()}%`);
  if (projectId) where.project_id = projectId;
  const { rows, count } = await Sprint.findAndCountAll({ where, order: [['created_at', 'DESC']], limit, offset });
  const data = await Promise.all(rows.map(async s => toDTO(s, await computeSprintProgress(s.id))));
  return { data, total: count };
}

module.exports = { create, listByProject, getById, update, remove, search };
