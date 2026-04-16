/**
 * Migration: Add Communication Fields and New Status
 * Purpose: Add fields for accountant-manager communication workflow
 */

exports.up = async (knex) => {
  // Add new status to the enum
  await knex.raw("ALTER TABLE purchase_requests MODIFY COLUMN status ENUM('pending', 'pending_manager_approval', 'verified', 'approved', 'purchasing', 'ready_to_receive', 'received', 'denied', 'cancelled') DEFAULT 'pending'").catch(() => {});

  // Add communication fields
  const hasAccountantNotes = await knex.schema.hasColumn('purchase_requests', 'accountant_notes');
  if (!hasAccountantNotes) {
    await knex.schema.alterTable('purchase_requests', (table) => {
      table.text('accountant_notes').nullable();
      table.text('manager_notes').nullable();
      table.timestamp('accountant_verified_at').nullable();
      table.timestamp('manager_reviewed_at').nullable();
    });
  }
};

exports.down = async (knex) => {
  await knex.schema.alterTable('purchase_requests', (table) => {
    table.dropColumn('accountant_notes');
    table.dropColumn('manager_notes');
    table.dropColumn('accountant_verified_at');
    table.dropColumn('manager_reviewed_at');
  });
  
  // Restore original enum
  await knex.raw("ALTER TABLE purchase_requests MODIFY COLUMN status ENUM('pending', 'verified', 'approved', 'purchasing', 'ready_to_receive', 'received', 'denied', 'cancelled') DEFAULT 'pending'").catch(() => {});
};