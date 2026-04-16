/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = function(knex) {
  return knex.schema.createTableIfNotExists('expenses', function(table) {
    table.increments('expense_id').primary();
    table.string('category', 100).notNullable();
    table.decimal('amount', 10, 2).notNullable();
    table.date('date').notNullable();
    table.text('note');
    table.string('employee', 255);
    table.boolean('is_active').notNullable().defaultTo(true);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = function(knex) {
  return knex.schema.dropTable('expenses');
};
