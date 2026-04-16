/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTableIfNotExists('categories', (table) => {
    table.increments('category_id').primary();
    table.string('name', 100).notNullable().unique();
    table.string('description', 255).nullable();
    table.integer('created_by').unsigned().nullable();
    table.datetime('created_at').nullable();
    table.datetime('updated_at').nullable();
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTableIfExists('categories');
};
