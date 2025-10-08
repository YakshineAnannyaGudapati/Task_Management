"use strict";

module.exports = {
  async up(queryInterface) {
    // Idempotent inserts: ignore if role already exists by unique name
    const sql = `
      INSERT INTO roles (id, name, label, deleted)
      VALUES (gen_random_uuid(), :name, :label, false)
      ON CONFLICT (name) DO NOTHING;
    `;
    const roles = [
      { name: 'admin', label: 'Admin' },
      { name: 'manager', label: 'Manager' },
      { name: 'scrum_master', label: 'Scrum Master' },
      { name: 'employee', label: 'Employee' },
    ];
    for (const r of roles) {
      // eslint-disable-next-line no-await-in-loop
      await queryInterface.sequelize.query(sql, { replacements: r });
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('roles', { name: ['admin', 'manager', 'scrum_master', 'employee'] });
  }
};
