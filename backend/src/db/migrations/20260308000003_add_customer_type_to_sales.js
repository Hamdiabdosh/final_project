exports.up = function(knex) {
  return knex.schema.hasColumn('sales', 'customer_type').then(function(exists) {
    if (!exists) {
      return knex.schema.table('sales', function(table) {
        // Customer type: walkin, company, government
        table.string('customer_type', 20).nullable().defaultTo('walkin');
        // Customer name (for company/government)
        table.string('customer_name', 255).nullable();
        // Customer TIN (for company/government VAT invoices)
        table.string('customer_tin', 50).nullable();
      });
    }
  });
};

exports.down = function(knex) {
  return knex.schema.table('sales', function(table) {
    table.dropColumn('customer_type');
    table.dropColumn('customer_name');
    table.dropColumn('customer_tin');
  });
};
