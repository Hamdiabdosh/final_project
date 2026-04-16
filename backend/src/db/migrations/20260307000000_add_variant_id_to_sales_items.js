exports.up = function(knex) {
  return knex.schema.hasColumn('sales_items', 'variant_id').then(function(exists) {
    if (!exists) {
      return knex.schema.table('sales_items', function(table) {
        table.integer('variant_id').unsigned().nullable();
        table.foreign('variant_id').references('variant_id').inTable('product_variants').onDelete('SET NULL');
      });
    }
  });
};

exports.down = function(knex) {
  return knex.schema.table('sales_items', function(table) {
    table.dropForeign('variant_id');
    table.dropColumn('variant_id');
  });
};
