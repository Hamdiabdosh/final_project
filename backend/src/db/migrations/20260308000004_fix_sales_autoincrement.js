exports.up = function(knex) {
  return knex.schema.hasTable('sales').then(async function(exists) {
    if (exists) {
      // Check if sale_id has AUTO_INCREMENT, if not add it
      const [columns] = await knex.raw("SHOW COLUMNS FROM sales WHERE Field = 'sale_id'");
      const columnDef = columns[0];
      
      // Check if it's not already AUTO_INCREMENT
      if (columnDef && !columnDef.Extra.includes('auto_increment')) {
        // Drop the primary key first
        await knex.schema.table('sales', function(table) {
          table.dropPrimary();
        });
        
        // Modify the column to be AUTO_INCREMENT
        await knex.raw("ALTER TABLE sales MODIFY COLUMN sale_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY");
        
        console.log('✅ Fixed: Added AUTO_INCREMENT to sales.sale_id');
      }
    }
  });
};

exports.down = function(knex) {
  return knex.schema.hasTable('sales').then(async function(exists) {
    if (exists) {
      // Remove AUTO_INCREMENT (not recommended to rollback)
      await knex.raw("ALTER TABLE sales MODIFY COLUMN sale_id INT NOT NULL PRIMARY KEY");
    }
  });
};
