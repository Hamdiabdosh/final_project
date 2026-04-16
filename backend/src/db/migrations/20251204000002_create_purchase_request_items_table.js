/**
 * Migration: Create Purchase Request Items Table
 * Purpose: Stores individual items in each purchase request
 */

exports.up = async (knex) => {
  const exists = await knex.schema.hasTable('purchase_request_items');
  if (exists) return;

  await knex.schema.createTable('purchase_request_items', (table) => {
    table.increments('purchase_request_item_id').primary();
    table.integer('purchase_request_id').unsigned().notNullable();
    table.integer('product_id').unsigned().nullable();
    table.integer('variant_id').unsigned().nullable();
    table.string('product_name', 255).notNullable();
    table.integer('requested_quantity').notNullable();
    table.decimal('unit_cost', 15, 2).nullable();
    table.decimal('total_cost', 15, 2).nullable();
    table.text('notes');
    table.timestamp('created_at').defaultTo(knex.fn.now());

    // Foreign keys
    table.foreign('purchase_request_id')
      .references('purchase_requests.purchase_request_id')
      .onDelete('CASCADE');
    table.foreign('product_id').references('products.product_id');
    table.foreign('variant_id').references('product_variants.variant_id').onDelete('SET NULL');
  });

  // Create indexes for better performance
  await knex.raw('CREATE INDEX idx_purchase_request_items_request_id ON purchase_request_items(purchase_request_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_purchase_request_items_product_id ON purchase_request_items(product_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_purchase_request_items_variant_id ON purchase_request_items(variant_id)').catch(() => null);
};

exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('purchase_request_items');
};
