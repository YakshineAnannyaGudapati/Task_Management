"use strict";
const bcrypt = require('bcrypt');

module.exports = {
  async up(queryInterface) {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'new@123';
    const hash = await bcrypt.hash(adminPassword, 10);

    // insert user
    const [result] = await queryInterface.sequelize.query(
      `INSERT INTO users (id, first_name, last_name, email, password, status, created_at, updated_at, deleted)
       VALUES (gen_random_uuid(), 'System', 'Admin', :email, :password, 'active', NOW(), NOW(), false)
       ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email, status = 'active'
       RETURNING id;`,
      { replacements: { email: adminEmail, password: hash } }
    );

    const userId = result?.[0]?.id || result?.id;

    // get admin role id
    const [roles] = await queryInterface.sequelize.query(`SELECT id FROM roles WHERE name = 'admin' LIMIT 1;`);
    const roleId = roles?.[0]?.id;
    if (!roleId || !userId) return;

    // upsert user_roles
    await queryInterface.sequelize.query(
      `INSERT INTO user_roles (id, user_id, role_id, deleted)
       VALUES (gen_random_uuid(), :userId, :roleId, false)
       ON CONFLICT (user_id, role_id) DO NOTHING;`,
      { replacements: { userId, roleId } }
    );
  },

  async down(queryInterface) {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
    const [users] = await queryInterface.sequelize.query('SELECT id FROM users WHERE email = :email', { replacements: { email: adminEmail } });
    const userId = users?.[0]?.id;
    if (userId) {
      await queryInterface.bulkDelete('user_roles', { user_id: userId });
      await queryInterface.bulkDelete('users', { id: userId });
    }
  }
};
