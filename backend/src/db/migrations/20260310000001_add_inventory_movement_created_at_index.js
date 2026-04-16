/**
 * Add created_at index to inventory_movements for time-based reporting.
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  const hasMovements = await knex.schema.hasTable('inventory_movements');
  if (!hasMovements) return;

  try {
    await knex.raw('CREATE INDEX idx_movements_created ON inventory_movements(created_at)');
  } catch (err) {
    if (err && err.code !== 'ER_DUP_KEYNAME') {
      throw err;
    }
  }
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  const hasMovements = await knex.schema.hasTable('inventory_movements');
  if (!hasMovements) return;

  try {
    await knex.raw('DROP INDEX idx_movements_created ON inventory_movements');
  } catch (err) {
    if (err && err.code !== 'ER_CANT_DROP_FIELD_OR_KEY') {
      throw err;
    }
  }
};
