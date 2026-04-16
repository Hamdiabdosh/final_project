exports.up = function(knex) {
  return knex.schema.hasTable('sales_items').then(function(exists) {
    if (!exists) {
      return knex.schema.createTable('sales_items', function(table) {
        table.increments('item_id').primary();
        table.integer('sale_id').unsigned().notNullable();
        table.integer('product_id').unsigned().notNullable();
        table.integer('quantity').notNullable();
        table.decimal('unit_price', 10, 2).notNullable();
        table.decimal('total_price', 10, 2).notNullable();
        table.timestamp('created_at').defaultTo(knex.fn.now());
      });
    }
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('sales_items');
};
