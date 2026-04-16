/**
 * Create product_attribute_values table for storing attribute values
 */
exports.up = function(knex) {
  return knex.schema.hasTable('product_attribute_values').then(function(exists) {
    if (exists) return null;

    return knex.schema.createTable('product_attribute_values', function(table) {
      table.increments('value_id').primary();
      table.integer('attribute_id').unsigned().notNullable();
      table.foreign('attribute_id').references('attribute_id').inTable('product_attributes').onDelete('CASCADE');
      table.string('value', 255).notNullable();
      table.string('display_value', 255).nullable();
      table.string('color_code', 7).nullable();
      table.integer('sort_order').defaultTo(0);
      table.boolean('is_active').defaultTo(true);
      table.timestamps(true, true);

      table.unique(['attribute_id', 'value']);
    });
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('product_attribute_values');
};
