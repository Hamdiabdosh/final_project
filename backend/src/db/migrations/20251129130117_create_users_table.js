
exports.up = function(knex) {
  return knex.schema.hasTable('users').then(function(exists) {
    if (!exists) {
      return knex.schema.createTable('users', function(table) {
        table.increments('user_id').primary();
        table.string('full_name', 255).notNullable();
        table.string('email', 255).notNullable().unique();
        table.string('phone', 50);
        table.string('password', 255).notNullable();
        table.enum('role', ['owner', 'employee']).notNullable().defaultTo('employee');
        table.date('join_date');
        table.integer('initial_sales_count');
        table.boolean('is_active').defaultTo(true);
        table.timestamp('created_at').defaultTo(knex.fn.now());
        table.timestamp('updated_at').defaultTo(knex.fn.now());
        table.integer('created_by');
        table.integer('updated_by');
        table.timestamp('deleted_at').nullable();
      });
    }
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('users');
};
