/**
 * Create product_attributes table for managing variant types
 */
exports.up = function(knex) {
  return knex.schema.hasTable('product_attributes').then(function(exists) {
    if (exists) return null;

    return knex.schema.createTable('product_attributes', function(table) {
      table.increments('attribute_id').primary();
      table.string('name', 100).notNullable();
      table.string('display_name', 100).notNullable();
      table.enum('type', ['text', 'number', 'select', 'color', 'size', 'unit']).defaultTo('text');
      table.boolean('is_required').defaultTo(false);
      table.boolean('is_active').defaultTo(true);
      table.integer('sort_order').defaultTo(0);
      table.text('description').nullable();
      table.timestamps(true, true);
    });
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('product_attributes');
};
