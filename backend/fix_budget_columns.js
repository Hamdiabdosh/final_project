const db = require('./src/config/database');

async function addMissingColumns() {
  try {
    console.log('Checking purchase_requests table for budget fields...');
    
    const columns = await db.raw('DESCRIBE purchase_requests');
    const columnNames = columns[0].map(col => col.Field);
    console.log('Existing columns:', columnNames.join(', '));
    
    const missingColumns = [];
    
    if (!columnNames.includes('budget_max_price')) {
      missingColumns.push('ADD COLUMN `budget_max_price` DECIMAL(15,2) DEFAULT NULL');
    }
    
    if (!columnNames.includes('budget_delivery_days')) {
      missingColumns.push('ADD COLUMN `budget_delivery_days` INT DEFAULT NULL');
    }
    
    if (!columnNames.includes('budget_payment_terms')) {
      missingColumns.push('ADD COLUMN `budget_payment_terms` VARCHAR(100) DEFAULT NULL');
    }
    
    if (missingColumns.length > 0) {
      console.log('Adding missing columns:', missingColumns.join(', '));
      await db.raw('ALTER TABLE `purchase_requests` ' + missingColumns.join(', '));
      console.log('Done!');
    } else {
      console.log('All budget columns already exist');
    }
    
    console.log('All done!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

addMissingColumns();