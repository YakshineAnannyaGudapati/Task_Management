"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('user_roles', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('gen_random_uuid()'), primaryKey: true },
      user_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'CASCADE' },
      role_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'roles', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'RESTRICT' },
      deleted: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      deleted_by: { type: Sequelize.UUID, allowNull: true },
    });
    await queryInterface.addConstraint('user_roles', { fields: ['user_id', 'role_id'], type: 'unique', name: 'uq_user_role' });
  },
  async down(queryInterface) { await queryInterface.dropTable('user_roles'); }
};
