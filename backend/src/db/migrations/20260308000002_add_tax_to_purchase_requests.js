/**
 * Migration: Add Tax Fields to Purchase Requests
 * Purpose: Store tax information based on supplier's tax type
 */

exports.up = async (knex) => {
  const hasTable = await knex.schema.hasTable('purchase_requests');
  if (!hasTable) return;

  const hasTaxType = await knex.schema.hasColumn('purchase_requests', 'tax_type');
  const hasTaxAmount = await knex.schema.hasColumn('purchase_requests', 'tax_amount');
  const hasGrandTotal = await knex.schema.hasColumn('purchase_requests', 'grand_total');

  await knex.schema.alterTable('purchase_requests', (table) => {
    if (!hasTaxType) table.enu('tax_type', ['VAT', 'TOT', 'NONE']).defaultTo('NONE').after('total_amount');
    if (!hasTaxAmount) table.decimal('tax_amount', 15, 2).defaultTo(0).after('tax_type');
    if (!hasGrandTotal) table.decimal('grand_total', 15, 2).defaultTo(0).after('tax_amount');
  });
};

exports.down = async (knex) => {
  const hasTable = await knex.schema.hasTable('purchase_requests');
  if (!hasTable) return;

  const hasTaxType = await knex.schema.hasColumn('purchase_requests', 'tax_type');
  const hasTaxAmount = await knex.schema.hasColumn('purchase_requests', 'tax_amount');
  const hasGrandTotal = await knex.schema.hasColumn('purchase_requests', 'grand_total');

  await knex.schema.alterTable('purchase_requests', (table) => {
    if (hasTaxType) table.dropColumn('tax_type');
    if (hasTaxAmount) table.dropColumn('tax_amount');
    if (hasGrandTotal) table.dropColumn('grand_total');
  });
};
