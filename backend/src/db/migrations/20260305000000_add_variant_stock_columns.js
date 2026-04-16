/**
 * Add missing stock columns to product_variants table
 */
exports.up = async function(knex) {
  const hasTable = await knex.schema.hasTable('product_variants');
  if (!hasTable) return;

  const hasStockQuantity = await knex.schema.hasColumn('product_variants', 'stock_quantity');
  const hasLowThreshold = await knex.schema.hasColumn('product_variants', 'low_threshold');
  const hasRetailMax = await knex.schema.hasColumn('product_variants', 'retail_max_quantity');
  const hasWholesaleMax = await knex.schema.hasColumn('product_variants', 'wholesale_max_quantity');
  const hasBranchId = await knex.schema.hasColumn('product_variants', 'branch_id');

  await knex.schema.alterTable('product_variants', function(table) {
    if (!hasStockQuantity) table.integer('stock_quantity').defaultTo(0);
    if (!hasLowThreshold) table.integer('low_threshold').defaultTo(10);
    if (!hasRetailMax) table.integer('retail_max_quantity').defaultTo(0);
    if (!hasWholesaleMax) table.integer('wholesale_max_quantity').defaultTo(0);
    if (!hasBranchId) table.integer('branch_id').unsigned().nullable();
  });

  if (!hasBranchId) {
    await knex.raw(
      'ALTER TABLE product_variants ADD CONSTRAINT product_variants_branch_id_foreign FOREIGN KEY (branch_id) REFERENCES branches(branch_id) ON DELETE SET NULL'
    ).catch(() => null);
  }
};

exports.down = async function(knex) {
  const hasTable = await knex.schema.hasTable('product_variants');
  if (!hasTable) return;

  const hasStockQuantity = await knex.schema.hasColumn('product_variants', 'stock_quantity');
  const hasLowThreshold = await knex.schema.hasColumn('product_variants', 'low_threshold');
  const hasRetailMax = await knex.schema.hasColumn('product_variants', 'retail_max_quantity');
  const hasWholesaleMax = await knex.schema.hasColumn('product_variants', 'wholesale_max_quantity');
  const hasBranchId = await knex.schema.hasColumn('product_variants', 'branch_id');

  await knex.raw('ALTER TABLE product_variants DROP FOREIGN KEY product_variants_branch_id_foreign').catch(() => null);

  await knex.schema.alterTable('product_variants', function(table) {
    if (hasStockQuantity) table.dropColumn('stock_quantity');
    if (hasLowThreshold) table.dropColumn('low_threshold');
    if (hasRetailMax) table.dropColumn('retail_max_quantity');
    if (hasWholesaleMax) table.dropColumn('wholesale_max_quantity');
    if (hasBranchId) table.dropColumn('branch_id');
  });
};
