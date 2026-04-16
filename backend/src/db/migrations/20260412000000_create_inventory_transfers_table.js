/**
 * Migration: Create Inventory Transfers Table
 * Purpose: Track stock transfers between branches
 */

exports.up = async function(knex) {
  const hasTable = await knex.schema.hasTable('inventory_transfers');
  if (hasTable) return;

  await knex.schema.createTable('inventory_transfers', (table) => {
    table.increments('transfer_id').primary();
    table.string('transfer_number', 50).unique().notNullable();
    table.integer('source_branch_id').unsigned().notNullable();
    table.integer('destination_branch_id').unsigned().notNullable();
    table.enu('status', ['pending', 'in_transit', 'received', 'cancelled']).defaultTo('pending');
    table.text('notes').nullable();
    table.integer('requested_by').unsigned().nullable();
    table.integer('approved_by').unsigned().nullable();
    table.timestamp('sent_at').nullable();
    table.timestamp('received_at').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());

    table.foreign('source_branch_id').references('branches.branch_id');
    table.foreign('destination_branch_id').references('branches.branch_id');
    table.foreign('requested_by').references('users.users_id');
    table.foreign('approved_by').references('users.users_id');
  });

  await knex.raw('CREATE INDEX idx_transfers_source ON inventory_transfers(source_branch_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_transfers_dest ON inventory_transfers(destination_branch_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_transfers_status ON inventory_transfers(status)').catch(() => null);
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('inventory_transfers');
};