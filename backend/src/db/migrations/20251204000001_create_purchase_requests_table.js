/**
 * Migration: Create Purchase Requests Table
 * Purpose: Stores purchase request headers for inventory restocking
 */

exports.up = async (knex) => {
  const exists = await knex.schema.hasTable('purchase_requests');
  if (exists) return;

  await knex.schema.createTable('purchase_requests', (table) => {
    table.increments('purchase_request_id').primary();
    table.string('request_number', 50).unique().notNullable();
    table.integer('supplier_id').unsigned().notNullable();
    table.integer('branch_id').unsigned().notNullable();
    table.enu('status', ['pending', 'verified', 'approved', 'purchasing', 'ready_to_receive', 'received', 'denied', 'cancelled'])
      .defaultTo('pending');
    table.enu('priority', ['low', 'normal', 'high', 'urgent']).defaultTo('normal');
    table.decimal('total_amount', 15, 2).defaultTo(0);
    table.text('notes');
    table.text('deny_reason');
    table.integer('requested_by').unsigned().notNullable();
    table.integer('verified_by').unsigned().nullable();
    table.integer('approved_by').unsigned().nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());

    // Foreign keys
    table.foreign('supplier_id').references('suppliers.supplier_id');
    table.foreign('branch_id').references('branches.branch_id');
    table.foreign('requested_by').references('users.users_id');
    table.foreign('verified_by').references('users.users_id');
    table.foreign('approved_by').references('users.users_id');
  });

  // Create indexes for better performance
  await knex.raw('CREATE INDEX idx_purchase_requests_status ON purchase_requests(status)').catch(() => null);
  await knex.raw('CREATE INDEX idx_purchase_requests_requested_by ON purchase_requests(requested_by)').catch(() => null);
  await knex.raw('CREATE INDEX idx_purchase_requests_supplier_id ON purchase_requests(supplier_id)').catch(() => null);
};

exports.down = async (knex) => {
  await knex.schema.dropTableIfExists('purchase_requests');
};
