/**
 * Fix AUTO_INCREMENT on stock_id in product_stock table
 * This fixes the error: "Field 'stock_id' doesn't have a default value"
 */
exports.up = function(knex) {
  return knex.schema.raw(`
    ALTER TABLE product_stock 
    MODIFY stock_id INT NOT NULL AUTO_INCREMENT
  `);
};

exports.down = function(knex) {
  return knex.schema.raw(`
    ALTER TABLE product_stock 
    MODIFY stock_id INT NOT NULL
  `);
};
