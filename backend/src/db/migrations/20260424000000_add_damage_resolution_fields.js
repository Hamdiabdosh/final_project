/**
 * Migration: Add damage resolution fields to purchase_requests
 * Adds fields needed for damage resolution stage with approval workflow
 */

exports.up = async function(knex) {
  // Add damage resolution fields
  await knex.schema.table('purchase_requests', (table) => {
    table.enum('damage_fault', ['supplier', 'internal']).nullable().comment('Who is at fault for damage');
    table.boolean('is_returnable').defaultTo(false).nullable().comment('Is damage returnable to supplier');
    table.string('resolution_type', 50).nullable().comment('replacement or deduction');
    table.decimal('damage_deduction_amount', 15, 2).nullable().comment('Deduction amount from payment');
    table.integer('replacement_quantity').nullable().comment('Replacement quantity from supplier');
    table.text('resolution_notes').nullable().comment('Notes about damage resolution');
    table.timestamp('resolved_at').nullable().comment('When damage was resolved');
    table.integer('resolved_by').unsigned().nullable().comment('User who resolved damage');
    
    // Approval workflow fields
    table.string('damage_resolution_status', 20).nullable().comment('proposed, approved, rejected');
    table.timestamp('proposed_resolution_at').nullable().comment('When resolution was proposed');
    table.integer('proposed_resolution_by').unsigned().nullable().comment('User who proposed resolution');
    table.text('approval_notes').nullable().comment('Approval/rejection notes');
  });
  
  console.log('Migration: Added damage resolution fields with approval workflow to purchase_requests');
};

exports.down = async function(knex) {
  await knex.schema.table('purchase_requests', (table) => {
    table.dropColumn('damage_fault');
    table.dropColumn('is_returnable');
    table.dropColumn('resolution_type');
    table.dropColumn('damage_deduction_amount');
    table.dropColumn('replacement_quantity');
    table.dropColumn('resolution_notes');
    table.dropColumn('resolved_at');
    table.dropColumn('resolved_by');
    table.dropColumn('damage_resolution_status');
    table.dropColumn('proposed_resolution_at');
    table.dropColumn('proposed_resolution_by');
    table.dropColumn('approval_notes');
  });
  
  console.log('Migration: Removed damage resolution fields from purchase_requests');
};