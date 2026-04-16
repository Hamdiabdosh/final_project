/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.hasColumn('products', 'image').then(function(exists) {
    if (exists) return null;

    return knex.schema.alterTable('products', function(table) {
      table.text('image').nullable();
    });
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.hasColumn('products', 'image').then(function(exists) {
    if (!exists) return null;

    return knex.schema.alterTable('products', function(table) {
      table.dropColumn('image');
    });
  });
};
