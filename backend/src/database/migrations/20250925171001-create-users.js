"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.literal('gen_random_uuid()'), primaryKey: true },
      first_name: { type: Sequelize.STRING(100), allowNull: false },
      last_name: { type: Sequelize.STRING(100), allowNull: false },
      email: { type: Sequelize.STRING(255), allowNull: false, unique: true },
      password: { type: Sequelize.STRING(255), allowNull: true },
    //signup_token: { type: Sequelize.STRING(255), allowNull: true },
    //signup_token_expires: { type: Sequelize.DATE, allowNull: true },
    status: { type: Sequelize.ENUM('pending', 'active', 'disabled'), allowNull: false, defaultValue: 'pending' },
      profile_image: { type: Sequelize.STRING(500), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      created_by: { type: Sequelize.UUID, allowNull: true },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_by: { type: Sequelize.UUID, allowNull: true },
      deleted: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      deleted_by: { type: Sequelize.UUID, allowNull: true },
    });
    await queryInterface.addIndex('users', ['email'], { unique: true, name: 'idx_users_email_unique' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
  }
};
