exports.up = function(knex) {
  return knex.schema.hasTable('ideas').then(function(exists) {
    if (!exists) return null;

    return knex.schema.alterTable('ideas', function(table) {
      table.dropForeign(['created_by']);
      table.foreign('created_by').references('user_id').inTable('users');
    });
  });
};

exports.down = function(knex) {
  return knex.schema.hasTable('ideas').then(function(exists) {
    if (!exists) return null;

    return knex.schema.alterTable('ideas', function(table) {
      table.dropForeign(['created_by']);
      table.foreign('created_by').references('employee_id').inTable('employees');
    });
  });
};
