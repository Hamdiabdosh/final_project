exports.up = async function (knex) {
  const exists = await knex.schema.hasTable('user_permissions');
  if (exists) return;

  await knex.schema.createTable('user_permissions', function (table) {
    table.increments('user_permission_id').primary();
    // Keep signed INT to match existing users.users_id type in this project.
    table.integer('users_id').notNullable();
    table.integer('permission_id').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());

    table.unique(['users_id', 'permission_id']);
    // Foreign key intentionally omitted to avoid type mismatch in existing DB setups.
  });
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('user_permissions');
};
