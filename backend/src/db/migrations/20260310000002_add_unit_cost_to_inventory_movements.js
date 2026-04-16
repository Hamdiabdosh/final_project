/**
 * Add unit_cost to inventory_movements if missing.
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  const hasTable = await knex.schema.hasTable('inventory_movements');
  if (!hasTable) return;

  const hasUnitCost = await knex.schema.hasColumn('inventory_movements', 'unit_cost');
  if (!hasUnitCost) {
    await knex.schema.table('inventory_movements', function(table) {
      table.decimal('unit_cost', 10, 2).nullable();
    });
  }
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  const hasTable = await knex.schema.hasTable('inventory_movements');
  if (!hasTable) return;

  const hasUnitCost = await knex.schema.hasColumn('inventory_movements', 'unit_cost');
  if (hasUnitCost) {
    await knex.schema.table('inventory_movements', function(table) {
      table.dropColumn('unit_cost');
    });
  }
};
