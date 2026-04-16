/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  // Just set AUTO_INCREMENT - foreign key was already dropped
  return knex.schema.raw(`
    ALTER TABLE suppliers MODIFY COLUMN supplier_id INT UNSIGNED NOT NULL AUTO_INCREMENT
  `);
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.raw(`
    ALTER TABLE suppliers MODIFY COLUMN supplier_id INT UNSIGNED NOT NULL
  `);
};
