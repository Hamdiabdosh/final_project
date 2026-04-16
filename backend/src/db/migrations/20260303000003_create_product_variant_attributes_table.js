/**
 * Create product_variant_attributes junction table
 * Links variants to their attribute values
 */
exports.up = function(knex) {
  return knex.schema.hasTable('product_variant_attributes').then(function(exists) {
    if (exists) return null;

    return knex.schema.createTable('product_variant_attributes', function(table) {
      table.increments('id').primary();
      table.integer('variant_id').unsigned().notNullable();
      table.foreign('variant_id').references('variant_id').inTable('product_variants').onDelete('CASCADE');
      table.integer('attribute_id').unsigned().notNullable();
      table.foreign('attribute_id').references('attribute_id').inTable('product_attributes').onDelete('CASCADE');
      table.integer('value_id').unsigned().nullable();
      table.string('custom_value', 255).nullable();

      table.unique(['variant_id', 'attribute_id']);
    });
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('product_variant_attributes');
};
