const db = require('./src/config/database');

async function fixSalesTable() {
  try {
    console.log('Checking sales table structure...');
    
    // Check if total_amount column exists using knex
    const columns = await db.raw('DESCRIBE sales');
    const hasTotalAmount = columns[0].some(col => col.Field === 'total_amount');
    
    if (!hasTotalAmount) {
      console.log('Adding total_amount column to sales table...');
      await db.raw('ALTER TABLE sales ADD COLUMN total_amount DECIMAL(15, 2) DEFAULT 0 AFTER subtotal');
      console.log('Column added successfully!');
      
      // Update existing records
      console.log('Updating existing records...');
      await db.raw('UPDATE sales SET total_amount = subtotal WHERE total_amount = 0');
      console.log('Records updated!');
    } else {
      console.log('total_amount column already exists!');
    }
    
    console.log('\nSales table fix completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error fixing sales table:', error.message);
    process.exit(1);
  }
}

fixSalesTable();
