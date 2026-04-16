/**
 * Migration: Add image field to purchase_request_items for displaying product images in cards
 */

exports.up = async (knex) => {
  const hasImage = await knex.schema.hasColumn('purchase_request_items', 'product_image');
  if (!hasImage) {
    await knex.schema.alterTable('purchase_request_items', (table) => {
      table.text('product_image').nullable().after('notes');
    });
  }
};

exports.down = async (knex) => {
  await knex.schema.alterTable('purchase_request_items', (table) => {
    table.dropColumn('product_image');
  });
};