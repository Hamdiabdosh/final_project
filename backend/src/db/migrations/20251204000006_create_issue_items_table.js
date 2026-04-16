exports.up = function(knex) {
  return knex.schema.hasTable('issue_items').then(function(exists) {
    if (exists) return null;

    return knex.schema.createTable('issue_items', function(table) {
      table.increments('id').primary();
    
    // Link to the issue report
    table.string('report_id', 50)
      .notNullable()
      .references('id')
      .inTable('issue_reports')
      .onDelete('cascade');
    
    // Product information
    table.integer('product_id')
      .notNullable()
      .references('id')
      .inTable('products');
    
    table.string('product_name', 255)
      .notNullable();
    
    table.string('category', 100)
      .nullable();
    
    // Quantities
    table.integer('damaged_quantity')
      .default(0);
    
    table.integer('expired_quantity')
      .default(0);
    
    // Damage type categorization
    table.enum('damage_type', ['supplier', 'warehouse', 'expired'])
      .default('supplier');
    
    // Returnable status (only for supplier damage)
    table.boolean('returnable')
      .default(true);
    
    // Financial values
    table.decimal('unit_cost', 10, 2)
      .notNullable();
    
    table.decimal('total_value', 10, 2)
      .notNullable();
    
    // Reason/notes
    table.text('reason')
      .nullable();
    
    // Timestamps
    table.timestamp('created_at')
      .defaultTo(knex.fn.now());
    
      table.timestamp('updated_at')
        .defaultTo(knex.fn.now());
    });
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('issue_items');
};
