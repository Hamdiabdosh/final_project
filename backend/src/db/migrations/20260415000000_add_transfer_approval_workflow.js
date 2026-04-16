/**
 * Migration: Add Approval Workflow to Inventory Transfers
 * Purpose: Add approval status, reason, and timestamps for transfer approvals
 */

exports.up = async function(knex) {
  // Check if table exists
  const hasTable = await knex.schema.hasTable('inventory_transfers');
  if (!hasTable) return;

  // Add approval-related fields
  const hasApprovalStatus = await knex.schema.hasColumn('inventory_transfers', 'approval_status');
  if (!hasApprovalStatus) {
    await knex.schema.alterTable('inventory_transfers', (table) => {
      table.enu('approval_status', ['pending', 'approved', 'rejected']).defaultTo('pending').after('status');
      table.string('approval_reason', 255).nullable().after('approval_status');
      table.timestamp('approval_requested_at').nullable().after('approval_reason');
      table.timestamp('approved_at').nullable().after('approval_requested_at');
    });
  }

  // Add partial receive support to transfer items
  const hasTable2 = await knex.schema.hasTable('inventory_transfer_items');
  if (hasTable2) {
    const hasDiscrepancy = await knex.schema.hasColumn('inventory_transfer_items', 'discrepancy_reason');
    if (!hasDiscrepancy) {
      await knex.schema.alterTable('inventory_transfer_items', (table) => {
        table.text('discrepancy_reason').nullable().after('received_quantity');
      });
    }
  }
};

exports.down = async function(knex) {
  const hasTable = await knex.schema.hasTable('inventory_transfers');
  if (!hasTable) return;

  await knex.schema.alterTable('inventory_transfers', (table) => {
    table.dropColumn('approval_status');
    table.dropColumn('approval_reason');
    table.dropColumn('approval_requested_at');
    table.dropColumn('approved_at');
  });

  const hasTable2 = await knex.schema.hasTable('inventory_transfer_items');
  if (hasTable2) {
    await knex.schema.alterTable('inventory_transfer_items', (table) => {
      table.dropColumn('discrepancy_reason');
    });
  }
};