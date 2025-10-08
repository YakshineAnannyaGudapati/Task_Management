"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('projects', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('gen_random_uuid()'), primaryKey: true },
      name: { type: Sequelize.STRING, allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      status: { 
        type: Sequelize.ENUM('planned', 'in_progress', 'completed', 'on_hold'),
        allowNull: false, 
        defaultValue: 'planned' 
      },
      start_date: { 
        type: Sequelize.DATEONLY, 
        allowNull: true 
      },
      end_date: { 
        type: Sequelize.DATEONLY, 
        allowNull: true 
      },
      progress: { 
        type: Sequelize.INTEGER, 
        allowNull: false, 
        defaultValue: 0 
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      due_date: { type: Sequelize.DATEONLY, allowNull: true },
      created_by: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'SET NULL', onDelete: 'SET NULL' },
      updated_by: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onUpdate: 'SET NULL', onDelete: 'SET NULL' },
      deleted: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      deleted_by: { type: Sequelize.UUID, allowNull: true },
    });
    await queryInterface.addIndex('projects', ['name'], { name: 'idx_projects_name' });
  },

  async down(queryInterface) { await queryInterface.dropTable('projects'); }
};
