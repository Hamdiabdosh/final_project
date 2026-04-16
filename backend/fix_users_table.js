const db = require('./src/config/database');

async function fixUsersTable() {
  try {
    // Check if users_id is already auto_increment
    const [columns] = await db.raw("SHOW COLUMNS FROM users WHERE Field = 'users_id'");
    console.log('Current users_id column:', columns);
    
    // Get all tables that might have foreign keys to users
    const tables = ['suppliers', 'products', 'sales', 'expenses', 'stock_receipts', 'purchase_requests', 'ideas', 'issue_reports', 'notifications', 'inventory_transactions', 'messages'];
    
    for (const table of tables) {
      try {
        // Try to find and drop any foreign key referencing users
        const [fkList] = await db.raw(`SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE 
          WHERE TABLE_SCHEMA = 'sami_general_trading' 
          AND TABLE_NAME = '${table}' 
          AND REFERENCED_TABLE_NAME = 'users'`);
        
        if (fkList && fkList.length > 0) {
          for (const fk of fkList) {
            try {
              await db.raw(`ALTER TABLE ${table} DROP FOREIGN KEY ${fk.CONSTRAINT_NAME}`);
              console.log(`Dropped foreign key ${fk.CONSTRAINT_NAME} from ${table}`);
            } catch (e) {
              console.log(`Could not drop ${fk.CONSTRAINT_NAME}: ${e.message}`);
            }
          }
        }
      } catch (e) {
        // Table might not exist
      }
    }
    
    // Modify users_id to be AUTO_INCREMENT
    await db.raw("ALTER TABLE users MODIFY COLUMN users_id INT NOT NULL AUTO_INCREMENT");
    console.log('Successfully modified users_id to AUTO_INCREMENT');
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

fixUsersTable();
