"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tasks', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('gen_random_uuid()'), primaryKey: true },
      sprint_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'sprints', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      project_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'projects', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      name: { type: Sequelize.STRING, allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      status: { type: Sequelize.STRING, allowNull: false, defaultValue: 'todo' },
      priority: { type: Sequelize.STRING, allowNull: false, defaultValue: 'medium' },
      assignee_id: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'SET NULL', onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      due_date: { type: Sequelize.DATEONLY, allowNull: true },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      created_by: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'SET NULL', onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'SET NULL', onDelete: 'SET NULL' },
      deleted: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      deleted_by: { type: Sequelize.UUID, allowNull: true },
    });
    await queryInterface.addIndex('tasks', ['project_id', 'sprint_id', 'status'], { name: 'idx_tasks_project_sprint_status' });
  },

  async down(queryInterface) { await queryInterface.dropTable('tasks'); }
};
