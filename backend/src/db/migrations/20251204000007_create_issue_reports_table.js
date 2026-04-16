exports.up = function(knex) {
  return knex.schema.hasTable('issue_reports').then(function(exists) {
    if (exists) return null;

    return knex.schema.createTable('issue_reports', function(table) {
      table.string('id', 50).primary();
    
    // Shipment/Purchase Order references
    table.string('shipment_id', 50)
      .notNullable();
    
    table.string('purchase_order_id', 50)
      .notNullable();
    
    // Supplier information
    table.string('supplier', 255)
      .notNullable();
    
    // Received by
    table.integer('received_by')
      .notNullable()
      .references('users_id')
      .inTable('users');
    
    table.timestamp('received_at')
      .notNullable();
    
    // Totals
    table.integer('total_damaged')
      .default(0);
    
    table.integer('total_expired')
      .default(0);
    
    // Financial breakdown
    table.decimal('supplier_damage_loss', 10, 2)
      .default(0);
    
    table.decimal('warehouse_damage_loss', 10, 2)
      .default(0);
    
    table.decimal('expired_loss', 10, 2)
      .default(0);
    
    table.decimal('total_loss_value', 10, 2)
      .default(0);
    
    // Message link (when sent to accountant)
    table.integer('message_id')
      .nullable()
      .references('message_id')
      .inTable('messages');
    
    // Status
    table.boolean('sent_to_accountant')
      .default(false);
    
    table.timestamp('sent_at')
      .nullable();
    
    table.boolean('resolved')
      .default(false);
    
    table.timestamp('resolved_at')
      .nullable();
    
    table.integer('resolved_by')
      .nullable()
      .references('users_id')
      .inTable('users');
    
    // Timestamps
    table.timestamp('created_at')
      .defaultTo(knex.fn.now());
    
      table.timestamp('updated_at')
        .defaultTo(knex.fn.now());
    });
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('issue_reports');
};
