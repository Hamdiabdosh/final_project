/**
 * Migration: Create Stock Receipt Items Table
 * Purpose: Stores received items with condition tracking
 */

exports.up = async (knex) => {
  const exists = await knex.schema.hasTable('stock_receipt_items');
  if (exists) return;

  await knex.schema.createTable('stock_receipt_items', (table) => {
    table.increments('stock_receipt_item_id').primary();
    table.integer('stock_receipt_id').unsigned().notNullable();
    table.integer('purchase_request_item_id').unsigned().notNullable();
    table.integer('product_id').unsigned().nullable();
    table.integer('variant_id').unsigned().nullable();
    table.string('product_name', 255).notNullable();
    table.integer('expected_quantity').notNullable();
    table.integer('received_quantity').notNullable();
    table.integer('damaged_quantity').defaultTo(0);
    table.integer('missing_quantity').defaultTo(0);
    table.enu('condition_status', ['good', 'damaged', 'missing', 'partial']).defaultTo('good');
    table.decimal('unit_cost', 15, 2).nullable();
    table.decimal('total_cost', 15, 2).nullable();
    table.text('notes');
    table.timestamp('created_at').defaultTo(knex.fn.now());

    // Foreign keys
    table.foreign('stock_receipt_id')
      .references('stock_receipts.stock_receipt_id')
      .onDelete('CASCADE');
    table.foreign('purchase_request_item_id')
      .references('purchase_request_items.purchase_request_item_id');
    table.foreign('product_id').references('products.product_id');
    table.foreign('variant_id').references('product_variants.variant_id').onDelete('SET NULL');
  });

  // Create indexes for better performance
  await knex.raw('CREATE INDEX idx_stock_receipt_items_receipt_id ON stock_receipt_items(stock_receipt_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_stock_receipt_items_product_id ON stock_receipt_items(product_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_stock_receipt_items_variant_id ON stock_receipt_items(variant_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_stock_receipt_items_condition_status ON stock_receipt_items(condition_status)').catch(() => null);
};

exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('stock_receipt_items');
};
