/**
 * Migration: Create Stock Receipts Table
 * Purpose: Stores stock receipt headers for received inventory
 */

exports.up = async (knex) => {
  const exists = await knex.schema.hasTable('stock_receipts');
  if (exists) return;

  await knex.schema.createTable('stock_receipts', (table) => {
    table.increments('stock_receipt_id').primary();
    table.string('receipt_number', 50).unique().notNullable();
    table.integer('purchase_request_id').unsigned().notNullable();
    table.integer('branch_id').unsigned().notNullable();
    table.enu('status', ['pending_inspection', 'inspected', 'accepted', 'partially_accepted', 'rejected'])
      .defaultTo('pending_inspection');
    table.integer('received_by').unsigned().notNullable();
    table.string('supplier_invoice_number', 100).nullable();
    table.date('supplier_invoice_date').nullable();
    table.decimal('total_amount', 15, 2).nullable();
    table.text('notes');
    table.timestamp('received_at').defaultTo(knex.fn.now());
    table.timestamp('inspected_at').nullable();
    table.timestamp('completed_at').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());

    // Foreign keys
    table.foreign('purchase_request_id').references('purchase_requests.purchase_request_id');
    table.foreign('branch_id').references('branches.branch_id');
    table.foreign('received_by').references('users.users_id');
  });

  // Create indexes for better performance
  await knex.raw('CREATE INDEX idx_stock_receipts_status ON stock_receipts(status)').catch(() => null);
  await knex.raw('CREATE INDEX idx_stock_receipts_purchase_request_id ON stock_receipts(purchase_request_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_stock_receipts_received_by ON stock_receipts(received_by)').catch(() => null);
};

exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('stock_receipts');
};
