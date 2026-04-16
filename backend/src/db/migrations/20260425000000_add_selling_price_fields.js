/**
 * Migration: Add selling price decision fields to purchase_requests
 * Adds fields needed for selling price decision in ready_to_receive stage
 */

exports.up = async function(knex) {
  // Add selling price decision fields
  await knex.schema.table('purchase_requests', (table) => {
    table.decimal('wholesale_price', 15, 2).nullable().comment('Wholesale price for internal sales');
    table.decimal('retail_price', 15, 2).nullable().comment('Retail price for customer sales');
    table.decimal('margin_percent', 5, 2).nullable().comment('Margin percentage');
    table.string('selling_price_status', 20).nullable().comment('proposed, approved, rejected');
    table.timestamp('selling_price_proposed_at').nullable().comment('When selling price was proposed');
    table.integer('selling_price_proposed_by').unsigned().nullable().comment('User who proposed selling price');
    table.timestamp('selling_price_approved_at').nullable().comment('When selling price was approved');
    table.integer('selling_price_approved_by').unsigned().nullable().comment('User who approved selling price');
    table.text('price_notes').nullable().comment('Notes about pricing');
    table.text('price_approval_notes').nullable().comment('Approval notes for pricing');
  });
  
  console.log('Migration: Added selling price decision fields to purchase_requests');
};

exports.down = async function(knex) {
  await knex.schema.table('purchase_requests', (table) => {
    table.dropColumn('wholesale_price');
    table.dropColumn('retail_price');
    table.dropColumn('margin_percent');
    table.dropColumn('selling_price_status');
    table.dropColumn('selling_price_proposed_at');
    table.dropColumn('selling_price_proposed_by');
    table.dropColumn('selling_price_approved_at');
    table.dropColumn('selling_price_approved_by');
    table.dropColumn('price_notes');
    table.dropColumn('price_approval_notes');
  });
  
  console.log('Migration: Removed selling price decision fields from purchase_requests');
};