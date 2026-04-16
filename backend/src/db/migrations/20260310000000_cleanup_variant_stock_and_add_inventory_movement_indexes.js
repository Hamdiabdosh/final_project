/**
 * Drop legacy variant_stock table and add missing inventory_movements indexes.
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  const hasVariantStock = await knex.schema.hasTable('variant_stock');
  if (hasVariantStock) {
    await knex.schema.dropTable('variant_stock');
  }

  const hasMovements = await knex.schema.hasTable('inventory_movements');
  if (!hasMovements) return;

  const indexStatements = [
    "CREATE INDEX idx_movements_product ON inventory_movements(product_id)",
    "CREATE INDEX idx_movements_variant ON inventory_movements(variant_id)",
    "CREATE INDEX idx_movements_reference ON inventory_movements(reference_type, reference_id)"
  ];

  for (const stmt of indexStatements) {
    try {
      await knex.raw(stmt);
    } catch (err) {
      if (err && err.code !== 'ER_DUP_KEYNAME') {
        throw err;
      }
    }
  }
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  const hasMovements = await knex.schema.hasTable('inventory_movements');
  if (hasMovements) {
    const dropStatements = [
      'DROP INDEX idx_movements_product ON inventory_movements',
      'DROP INDEX idx_movements_variant ON inventory_movements',
      'DROP INDEX idx_movements_reference ON inventory_movements'
    ];

    for (const stmt of dropStatements) {
      try {
        await knex.raw(stmt);
      } catch (err) {
        if (err && err.code !== 'ER_CANT_DROP_FIELD_OR_KEY') {
          throw err;
        }
      }
    }
  }

  const hasVariantStock = await knex.schema.hasTable('variant_stock');
  if (!hasVariantStock) {
    await knex.schema.createTable('variant_stock', function(table) {
      table.increments('variant_stock_id').primary();
      table.integer('variant_id').unsigned().notNullable();
      table.integer('branch_id').unsigned().notNullable();
      table.integer('stock_quantity').notNullable().defaultTo(0);
      table.integer('low_threshold').notNullable().defaultTo(10);
      table.integer('retail_max_quantity').notNullable().defaultTo(0);
      table.integer('wholesale_max_quantity').notNullable().defaultTo(0);
      table.datetime('updated_at').nullable();
      table.foreign('variant_id').references('variant_id').inTable('product_variants').onDelete('CASCADE');
      table.foreign('branch_id').references('branch_id').inTable('branches').onDelete('CASCADE');
      table.index('variant_id');
      table.index('branch_id');
      table.unique(['variant_id', 'branch_id']);
    });
  }
};
