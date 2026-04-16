/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTableIfNotExists('suppliers', (table) => {
    table.increments('supplier_id').primary();
    table.string('name', 255).notNullable();
    table.string('phone', 50).nullable();
    table.string('email', 255).nullable();
    table.string('address', 255).nullable();
    table.integer('created_by').unsigned().nullable();
    table.integer('updated_by').unsigned().nullable();
    table.datetime('created_at').nullable();
    table.datetime('updated_at').nullable();
    table.integer('deleted_by').unsigned().nullable();
    table.datetime('deleted_at').nullable();
    
    // Add foreign keys if users table exists
    // table.foreign('created_by').references('users_id').inTable('users');
    // table.foreign('updated_by').references('users_id').inTable('users');
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTableIfExists('suppliers');
};
