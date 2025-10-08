"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('roles', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('gen_random_uuid()'), primaryKey: true },
      name: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      label: { type: Sequelize.STRING(100), allowNull: false },
      deleted: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      deleted_by: { type: Sequelize.UUID, allowNull: true }
    });
  },

  async down(queryInterface) { await queryInterface.dropTable('roles'); }
};
