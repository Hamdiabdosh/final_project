exports.up = function(knex) {
  return knex.schema.hasTable('customers').then(function(exists) {
    if (!exists) {
      return knex.schema.createTable('customers', function(table) {
        table.increments('customer_id').primary();
        table.string('name', 255).notNullable();
        table.enum('type', ['individual', 'company', 'government', 'vip']).defaultTo('individual');
        table.string('phone', 50);
        table.string('email', 255);
        table.text('address');
        table.string('tin_number', 50);
        table.boolean('is_vip').defaultTo(false);
        table.text('notes');
        table.timestamp('created_at').defaultTo(knex.fn.now());
        table.timestamp('updated_at').defaultTo(knex.fn.now());
        table.timestamp('deleted_at').nullable();
      });
    }
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('customers');
};
