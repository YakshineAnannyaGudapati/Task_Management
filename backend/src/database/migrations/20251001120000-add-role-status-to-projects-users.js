"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('projects_users', 'role', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'employee',
    });
    await queryInterface.addColumn('projects_users', 'status', {
      type: Sequelize.STRING,
      allowNull: false,
      defaultValue: 'active',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('projects_users', 'role');
    await queryInterface.removeColumn('projects_users', 'status');
  },
};
