/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  // Check if columns exist before adding
  return knex.schema.table('suppliers', (table) => {
    table.integer('deleted_by').unsigned().nullable().after('updated_by');
    table.datetime('deleted_at').nullable().after('deleted_by');
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.table('suppliers', (table) => {
    table.dropColumn('deleted_by');
    table.dropColumn('deleted_at');
  });
};
