exports.up = function(knex) {
  return knex.schema.hasColumn('sales', 'customer_id').then(function(exists) {
    if (!exists) {
      return knex.schema.table('sales', function(table) {
        table.integer('customer_id').unsigned().nullable();
        table.foreign('customer_id').references('customer_id').inTable('customers').onDelete('SET NULL');
      });
    }
  });
};

exports.down = function(knex) {
  return knex.schema.table('sales', function(table) {
    table.dropForeign('customer_id');
    table.dropColumn('customer_id');
  });
};
