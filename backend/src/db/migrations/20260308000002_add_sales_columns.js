exports.up = function(knex) {
  return knex.schema.hasColumn('sales', 'discount_percentage').then(function(exists) {
    if (!exists) {
      return knex.schema.table('sales', function(table) {
        table.decimal('subtotal', 10, 2).nullable();
        table.decimal('discount_percentage', 5, 2).defaultTo(0);
        table.decimal('discount_amount', 10, 2).defaultTo(0);
        table.decimal('tax_percentage', 5, 2).defaultTo(15);
        table.decimal('tax_amount', 10, 2).defaultTo(0);
        table.string('discount_status', 20).nullable();
        table.integer('discount_approved_by').unsigned().nullable();
        table.timestamp('discount_approved_at').nullable();
        table.string('payment_proof', 500).nullable();
        table.string('transaction_ref', 100).nullable();
      });
    }
  });
};

exports.down = function(knex) {
  return knex.schema.table('sales', function(table) {
    table.dropColumn('subtotal');
    table.dropColumn('discount_percentage');
    table.dropColumn('discount_amount');
    table.dropColumn('tax_percentage');
    table.dropColumn('tax_amount');
    table.dropColumn('discount_status');
    table.dropColumn('discount_approved_by');
    table.dropColumn('discount_approved_at');
    table.dropColumn('payment_proof');
    table.dropColumn('transaction_ref');
  });
};
