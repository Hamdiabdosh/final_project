/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTableIfNotExists('product_stock', (table) => {
    table.increments('stock_id').primary();
    table.integer('product_id').unsigned().notNullable();
    table.integer('branch_id').unsigned().notNullable();
    table.integer('stock_quantity').notNullable().defaultTo(0);
    table.integer('low_threshold').notNullable().defaultTo(0);
    table.datetime('updated_at').nullable();
    
    // Foreign keys
    table.foreign('product_id').references('product_id').inTable('products').onDelete('CASCADE');
    table.foreign('branch_id').references('branch_id').inTable('branches').onDelete('CASCADE');
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTableIfExists('product_stock');
};
