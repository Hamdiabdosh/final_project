exports.up = function(knex) {
  return knex.schema.hasTable('sales').then(function(exists) {
    if (!exists) {
      return knex.schema.createTable('sales', function(table) {
        table.increments('sale_id').primary();
        table.integer('user_id').unsigned().notNullable();
        table.decimal('total_amount', 10, 2).notNullable();
        table.string('payment_method', 50).notNullable();
        table.timestamp('sale_date').defaultTo(knex.fn.now());
        table.timestamp('created_at').defaultTo(knex.fn.now());
        table.timestamp('updated_at').defaultTo(knex.fn.now());
        table.integer('created_by').unsigned();
        table.integer('updated_by').unsigned();
        table.timestamp('deleted_at').nullable();

        // Foreign key constraints
        table.foreign('user_id').references('user_id').inTable('users');
        table.foreign('created_by').references('user_id').inTable('users');
        table.foreign('updated_by').references('user_id').inTable('users');
      });
    }
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('sales');
};