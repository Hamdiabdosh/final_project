/**
 * Migration: Add Procurement Role To Users Enum
 */
exports.up = async function(knex) {
  const hasUsers = await knex.schema.hasTable('users');
  if (!hasUsers) return;

  const hasRole = await knex.schema.hasColumn('users', 'role');
  if (!hasRole) return;

  await knex.raw("ALTER TABLE users MODIFY COLUMN role ENUM('admin','manager','cashier','inventory_staff','accountant','procurement') NOT NULL DEFAULT 'cashier'");
};

exports.down = async function(knex) {
  const hasUsers = await knex.schema.hasTable('users');
  if (!hasUsers) return;

  const hasRole = await knex.schema.hasColumn('users', 'role');
  if (!hasRole) return;

  // Convert procurement users back to inventory_staff before removing enum value
  await knex('users').where('role', 'procurement').update({ role: 'inventory_staff' });

  await knex.raw("ALTER TABLE users MODIFY COLUMN role ENUM('admin','manager','cashier','inventory_staff','accountant') NOT NULL DEFAULT 'cashier'");
};
