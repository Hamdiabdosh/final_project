/**
 * Add expiry_date to product_variants table
 */
exports.up = function(knex) {
  return knex.schema.hasColumn('product_variants', 'expiry_date').then(function(exists) {
    if (!exists) {
      return knex.schema.table('product_variants', function(table) {
        table.date('expiry_date').nullable().after('description');
      });
    }
  });
};

exports.down = function(knex) {
  return knex.schema.hasColumn('product_variants', 'expiry_date').then(function(exists) {
    if (exists) {
      return knex.schema.table('product_variants', function(table) {
        table.dropColumn('expiry_date');
      });
    }
  });
};
