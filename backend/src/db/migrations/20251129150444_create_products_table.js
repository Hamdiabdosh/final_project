/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.hasTable('products').then(function(exists) {
    if (exists) return null;

    return knex.schema.createTable('products', function(table) {
      table.increments('product_id').primary();
      table.string('product_name', 255).notNullable();
      table.string('sku', 100).notNullable().unique();
      table.string('category', 100);
      table.string('barcode', 100);
      table.integer('quantity').notNullable().defaultTo(0);
      table.integer('low_threshold').notNullable().defaultTo(0);
      table.decimal('cost_price', 10, 2).notNullable();
      table.decimal('retail_price', 10, 2).notNullable();
      table.decimal('wholesale_price', 10, 2).notNullable();
      table.integer('reorder_level').notNullable().defaultTo(0);
      table.integer('wholesale_quantity').notNullable().defaultTo(1);
      table.date('last_restocked');
      table.boolean('is_active').notNullable().defaultTo(true);
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
    });
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTable('products');
};
