/**
 * Create product_variants table for storing product variants
 */
exports.up = function(knex) {
  return knex.schema.hasTable('product_variants').then(function(exists) {
    if (exists) return null;

    return knex.schema.createTable('product_variants', function(table) {
      table.increments('variant_id').primary();
      table.integer('product_id').unsigned().notNullable();
      table.foreign('product_id').references('product_id').inTable('products').onDelete('CASCADE');
      table.string('sku', 100).nullable().unique();
      table.string('barcode', 100).nullable();
      table.decimal('cost_price', 12, 2).nullable();
      table.decimal('retail_price', 12, 2).nullable();
      table.decimal('wholesale_price', 12, 2).nullable();
      table.text('image').nullable();
      table.text('description').nullable();
      table.boolean('is_active').defaultTo(true);
      table.timestamps(true, true);

      table.unique(['product_id', 'sku']);
    });
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('product_variants');
};
