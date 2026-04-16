/**
 * Migration: Create Inventory Transfer Items Table
 * Purpose: Items in each transfer
 */

exports.up = async function(knex) {
  const hasTable = await knex.schema.hasTable('inventory_transfer_items');
  if (hasTable) return;

  await knex.schema.createTable('inventory_transfer_items', (table) => {
    table.increments('transfer_item_id').primary();
    table.integer('transfer_id').unsigned().notNullable();
    table.integer('product_id').unsigned().nullable();
    table.integer('variant_id').unsigned().nullable();
    table.string('product_name', 255).notNullable();
    table.integer('quantity').notNullable().defaultTo(0);
    table.integer('sent_quantity').defaultTo(0);
    table.integer('received_quantity').defaultTo(0);
    table.text('notes').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());

    table.foreign('transfer_id').references('inventory_transfers.transfer_id');
    table.foreign('product_id').references('products.product_id');
    table.foreign('variant_id').references('product_variants.variant_id');
  });

  await knex.raw('CREATE INDEX idx_transfer_items_transfer ON inventory_transfer_items(transfer_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_transfer_items_product ON inventory_transfer_items(product_id)').catch(() => null);
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('inventory_transfer_items');
};