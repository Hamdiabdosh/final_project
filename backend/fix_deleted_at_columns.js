const db = require('./src/config/database');

async function fixDeletedAtColumns() {
  try {
    console.log('Checking and adding deleted_at columns...\n');
    
    // Check and add deleted_at to sales table
    console.log('Checking sales table...');
    const [salesColumns] = await db.raw('DESCRIBE sales');
    const hasSalesDeletedAt = salesColumns.some(col => col.Field === 'deleted_at');
    
    if (!hasSalesDeletedAt) {
      console.log('Adding deleted_at column to sales table...');
      await db.raw("ALTER TABLE sales ADD COLUMN deleted_at DATETIME NULL AFTER total_amount");
      console.log('✓ sales.deleted_at added');
    } else {
      console.log('✓ sales.deleted_at already exists');
    }
    
    // Check and add deleted_at to customers table
    console.log('\nChecking customers table...');
    const [customersColumns] = await db.raw('DESCRIBE customers');
    const hasCustomersDeletedAt = customersColumns.some(col => col.Field === 'deleted_at');
    
    if (!hasCustomersDeletedAt) {
      console.log('Adding deleted_at column to customers table...');
      await db.raw("ALTER TABLE customers ADD COLUMN deleted_at DATETIME NULL AFTER updated_at");
      console.log('✓ customers.deleted_at added');
    } else {
      console.log('✓ customers.deleted_at already exists');
    }
    
    console.log('\n✅ All deleted_at columns added successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

fixDeletedAtColumns();
