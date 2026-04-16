/**
 * Add variant_id to purchase_request_items and stock_receipt_items.
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  const hasRequestItems = await knex.schema.hasTable('purchase_request_items');
  if (hasRequestItems) {
    const hasVariant = await knex.schema.hasColumn('purchase_request_items', 'variant_id');
    if (!hasVariant) {
      await knex.schema.table('purchase_request_items', function(table) {
        table.integer('variant_id').unsigned().nullable();
        table.foreign('variant_id').references('variant_id').inTable('product_variants').onDelete('SET NULL');
        table.index('variant_id', 'idx_purchase_request_items_variant_id');
      });
    }
  }

  const hasReceiptItems = await knex.schema.hasTable('stock_receipt_items');
  if (hasReceiptItems) {
    const hasVariant = await knex.schema.hasColumn('stock_receipt_items', 'variant_id');
    if (!hasVariant) {
      await knex.schema.table('stock_receipt_items', function(table) {
        table.integer('variant_id').unsigned().nullable();
        table.foreign('variant_id').references('variant_id').inTable('product_variants').onDelete('SET NULL');
        table.index('variant_id', 'idx_stock_receipt_items_variant_id');
      });
    }
  }
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  const hasReceiptItems = await knex.schema.hasTable('stock_receipt_items');
  if (hasReceiptItems) {
    const hasVariant = await knex.schema.hasColumn('stock_receipt_items', 'variant_id');
    if (hasVariant) {
      await knex.schema.table('stock_receipt_items', function(table) {
        table.dropForeign('variant_id');
        table.dropIndex('variant_id', 'idx_stock_receipt_items_variant_id');
        table.dropColumn('variant_id');
      });
    }
  }

  const hasRequestItems = await knex.schema.hasTable('purchase_request_items');
  if (hasRequestItems) {
    const hasVariant = await knex.schema.hasColumn('purchase_request_items', 'variant_id');
    if (hasVariant) {
      await knex.schema.table('purchase_request_items', function(table) {
        table.dropForeign('variant_id');
        table.dropIndex('variant_id', 'idx_purchase_request_items_variant_id');
        table.dropColumn('variant_id');
      });
    }
  }
};
