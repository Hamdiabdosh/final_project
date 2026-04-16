exports.up = function(knex) {
  return knex.schema.table('messages', function(table) {
    // Add message_type column for categorizing messages
    table.enum('message_type', ['general', 'issue_report', 'purchase_request', 'approval_request', 'expense_request'])
      .default('general')
      .after('receiver_id');
    
    // Add reference_id for linking to related records (shipment, PO, etc.)
    table.string('reference_id', 50)
      .nullable()
      .after('message_type');
    
    // Add loss value for quick calculations
    table.decimal('total_loss_value', 10, 2)
      .default(0)
      .after('reference_id');
    
    // Add breakdown of losses
    table.decimal('supplier_damage_loss', 10, 2)
      .default(0)
      .after('total_loss_value');
    
    table.decimal('warehouse_damage_loss', 10, 2)
      .default(0)
      .after('supplier_damage_loss');
    
    table.decimal('expired_loss', 10, 2)
      .default(0)
      .after('warehouse_damage_loss');
  });
};

exports.down = function(knex) {
  return knex.schema.table('messages', function(table) {
    table.dropColumn('message_type');
    table.dropColumn('reference_id');
    table.dropColumn('total_loss_value');
    table.dropColumn('supplier_damage_loss');
    table.dropColumn('warehouse_damage_loss');
    table.dropColumn('expired_loss');
  });
};
