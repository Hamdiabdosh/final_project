/**
 * Migration: Add received_at column to stock_receipts table
 * Purpose: Fix missing column that causes errors during stock receipt creation
 */

exports.up = async (knex) => {
  const hasColumn = await knex.schema.hasColumn('stock_receipts', 'received_at');
  
  if (!hasColumn) {
    await knex.schema.alterTable('stock_receipts', (table) => {
      table.timestamp('received_at').nullable();
    });
    console.log('✅ Added received_at column to stock_receipts');
  } else {
    console.log('⏭️  received_at column already exists in stock_receipts');
  }
};

exports.down = async (knex) => {
  const hasColumn = await knex.schema.hasColumn('stock_receipts', 'received_at');
  
  if (hasColumn) {
    await knex.schema.alterTable('stock_receipts', (table) => {
      table.dropColumn('received_at');
    });
    console.log('✅ Dropped received_at column from stock_receipts');
  }
};