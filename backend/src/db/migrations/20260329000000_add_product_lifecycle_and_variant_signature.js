/**
 * Add product lifecycle fields and variant signature support.
 */
exports.up = async function(knex) {
  const hasProductsTable = await knex.schema.hasTable('products');
  if (hasProductsTable) {
    const hasStatus = await knex.schema.hasColumn('products', 'status');
    const hasBarcodeEnabled = await knex.schema.hasColumn('products', 'barcode_enabled');
    const hasArchivedAt = await knex.schema.hasColumn('products', 'archived_at');
    const hasArchivedBy = await knex.schema.hasColumn('products', 'archived_by');
    const hasStatusChangedAt = await knex.schema.hasColumn('products', 'status_changed_at');
    const hasStatusChangedBy = await knex.schema.hasColumn('products', 'status_changed_by');

    await knex.schema.table('products', function(table) {
      if (!hasStatus) table.string('status', 20).notNullable().defaultTo('draft');
      if (!hasBarcodeEnabled) table.boolean('barcode_enabled').notNullable().defaultTo(false);
      if (!hasArchivedAt) table.timestamp('archived_at').nullable();
      if (!hasArchivedBy) table.integer('archived_by').unsigned().nullable();
      if (!hasStatusChangedAt) table.timestamp('status_changed_at').nullable();
      if (!hasStatusChangedBy) table.integer('status_changed_by').unsigned().nullable();
    });

    await knex('products')
      .whereNull('status')
      .update({ status: 'active' });

    if (!hasBarcodeEnabled) {
      await knex('products')
        .whereNotNull('barcode')
        .update({ barcode_enabled: true });
    }

    await knex.raw(
      'CREATE INDEX idx_products_status ON products(status)'
    ).catch(() => null);
  }

  const hasVariantsTable = await knex.schema.hasTable('product_variants');
  if (hasVariantsTable) {
    const hasVariantSignature = await knex.schema.hasColumn('product_variants', 'variant_signature');
    if (!hasVariantSignature) {
      await knex.schema.table('product_variants', function(table) {
        table.string('variant_signature', 255).nullable().after('description');
      });
    }

    await knex.raw(
      'CREATE UNIQUE INDEX uq_product_variant_signature ON product_variants(product_id, variant_signature)'
    ).catch(() => null);
  }
};

exports.down = async function(knex) {
  const hasVariantsTable = await knex.schema.hasTable('product_variants');
  if (hasVariantsTable) {
    await knex.raw('DROP INDEX uq_product_variant_signature ON product_variants').catch(() => null);

    const hasVariantSignature = await knex.schema.hasColumn('product_variants', 'variant_signature');
    if (hasVariantSignature) {
      await knex.schema.table('product_variants', function(table) {
        table.dropColumn('variant_signature');
      });
    }
  }

  const hasProductsTable = await knex.schema.hasTable('products');
  if (hasProductsTable) {
    await knex.raw('DROP INDEX idx_products_status ON products').catch(() => null);

    const hasStatus = await knex.schema.hasColumn('products', 'status');
    const hasBarcodeEnabled = await knex.schema.hasColumn('products', 'barcode_enabled');
    const hasArchivedAt = await knex.schema.hasColumn('products', 'archived_at');
    const hasArchivedBy = await knex.schema.hasColumn('products', 'archived_by');
    const hasStatusChangedAt = await knex.schema.hasColumn('products', 'status_changed_at');
    const hasStatusChangedBy = await knex.schema.hasColumn('products', 'status_changed_by');

    await knex.schema.table('products', function(table) {
      if (hasStatus) table.dropColumn('status');
      if (hasBarcodeEnabled) table.dropColumn('barcode_enabled');
      if (hasArchivedAt) table.dropColumn('archived_at');
      if (hasArchivedBy) table.dropColumn('archived_by');
      if (hasStatusChangedAt) table.dropColumn('status_changed_at');
      if (hasStatusChangedBy) table.dropColumn('status_changed_by');
    });
  }
};
