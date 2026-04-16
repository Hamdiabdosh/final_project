/**
 * Add tiered_pricing column to supplier_offers table
 */

exports.up = async function(knex) {
  const cols = await knex.raw("SHOW COLUMNS FROM supplier_offers");
  const colNames = cols[0].map(c => c.Field);
  
  if (!colNames.includes('tiered_pricing')) {
    await knex.raw("ALTER TABLE supplier_offers ADD COLUMN tiered_pricing JSON NULL");
  }
};

exports.down = async function(knex) {
  // No down - keep data
};