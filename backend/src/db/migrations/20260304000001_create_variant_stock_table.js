/**
 * Step 1: Create variant_stock table for variant-level stock tracking
 * This allows tracking stock per variant per branch
 * 
 * Why this is important:
 * - Products with variants (e.g., Metal Rod 10mm, 12mm) need individual stock
 * - Currently stock is only at product level, not variant level
 * - This table enables tracking: "10mm rod has 50pcs, 12mm rod has 30pcs"
 */

exports.up = function(knex) {
  return knex.schema.hasTable('variant_stock').then(function(exists) {
    if (exists) return null;

    return knex.schema.createTable('variant_stock', function(table) {
      table.increments('variant_stock_id').primary();
      table.integer('variant_id').unsigned().notNullable();
      table.integer('branch_id').unsigned().notNullable();
      table.integer('stock_quantity').notNullable().defaultTo(0);
      table.integer('low_threshold').notNullable().defaultTo(10);
      table.integer('retail_max_quantity').notNullable().defaultTo(0);
      table.integer('wholesale_max_quantity').notNullable().defaultTo(0);
      table.datetime('updated_at').nullable();

      table.foreign('variant_id').references('variant_id').inTable('product_variants').onDelete('CASCADE');
      table.foreign('branch_id').references('branch_id').inTable('branches').onDelete('CASCADE');

      table.index('variant_id');
      table.index('branch_id');
      table.unique(['variant_id', 'branch_id']);
    });
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('variant_stock');
};
