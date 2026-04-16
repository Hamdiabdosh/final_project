exports.up = function (knex) {
  return knex.schema.hasTable('branches').then(function (exists) {
    if (!exists) {
      return knex.schema.createTable('branches', function (table) {
        table.increments('branch_id').primary();
        table.string('name', 255).notNullable();
        table.string('location', 255).nullable();
        table.string('phone', 50).nullable();
        table.enum('status', ['active', 'inactive']).notNullable().defaultTo('active');
        table.integer('created_by').nullable();
        table.integer('updated_by').nullable();
        table.timestamp('created_at').defaultTo(knex.fn.now());
        table.timestamp('updated_at').defaultTo(knex.fn.now());
      });
    }
    return null;
  });
};

exports.down = function (knex) {
  return knex.schema.dropTableIfExists('branches');
};
