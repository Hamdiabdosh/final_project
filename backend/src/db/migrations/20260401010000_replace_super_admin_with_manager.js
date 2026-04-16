/**
 * Migration: Replace super_admin with manager role
 */
exports.up = async function(knex) {
  const hasUsers = await knex.schema.hasTable('users');
  if (!hasUsers) return;

  const hasRole = await knex.schema.hasColumn('users', 'role');
  if (!hasRole) return;

  // Move legacy super_admin users to manager before enum change.
  await knex('users').where('role', 'super_admin').update({ role: 'manager' });

  await knex.raw("ALTER TABLE users MODIFY COLUMN role ENUM('admin','manager','cashier','inventory_staff','accountant','procurement') NOT NULL DEFAULT 'cashier'");
};

exports.down = async function(knex) {
  const hasUsers = await knex.schema.hasTable('users');
  if (!hasUsers) return;

  const hasRole = await knex.schema.hasColumn('users', 'role');
  if (!hasRole) return;

  // Move manager users back to admin for compatibility when removing manager from enum.
  await knex('users').where('role', 'manager').update({ role: 'admin' });

  await knex.raw("ALTER TABLE users MODIFY COLUMN role ENUM('super_admin','admin','cashier','inventory_staff','accountant','procurement') NOT NULL DEFAULT 'cashier'");
};
