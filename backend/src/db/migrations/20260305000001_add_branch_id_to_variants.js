/**
 * Add branch_id to product_variants table
 */
exports.up = function(knex) {
  return knex.schema.hasColumn('product_variants', 'branch_id').then(function(exists) {
    if (!exists) {
      return knex.schema.table('product_variants', function(t) {
        t.integer('branch_id').unsigned().nullable();
      });
    }
  });
};

exports.down = function(knex) {
  return knex.schema.table('product_variants', function(table) {
    table.dropColumn('branch_id');
  });
};
