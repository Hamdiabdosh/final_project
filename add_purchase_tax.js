const mysql = require('mysql2/promise');

async function main() {
  const connection = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '1234',
    database: 'sami_general_trading',
    multipleStatements: true
  });

  try {
    console.log('Adding tax columns to purchase_requests table...');
    
    // Check if columns already exist
    const [columns] = await connection.query('DESCRIBE purchase_requests');
    const hasTaxType = columns.some(c => c.Field === 'tax_type');
    
    if (hasTaxType) {
      console.log('Tax columns already exist in purchase_requests table');
    } else {
      // Add the columns
      await connection.query(`
        ALTER TABLE purchase_requests 
        ADD COLUMN tax_type ENUM('VAT', 'TOT', 'NONE') DEFAULT 'NONE' AFTER total_amount,
        ADD COLUMN tax_amount DECIMAL(15, 2) DEFAULT 0 AFTER tax_type,
        ADD COLUMN grand_total DECIMAL(15, 2) DEFAULT 0 AFTER tax_amount
      `);
      console.log('Tax columns added successfully!');
    }
    
    // Also add tax_type to suppliers if not exists
    const [supplierColumns] = await connection.query('DESCRIBE suppliers');
    const hasSupplierTaxType = supplierColumns.some(c => c.Field === 'tax_type');
    
    if (hasSupplierTaxType) {
      console.log('tax_type already exists in suppliers table');
    } else {
      await connection.query(`
        ALTER TABLE suppliers 
        ADD COLUMN tax_type ENUM('VAT', 'TOT', 'NONE') DEFAULT 'NONE' AFTER address
      `);
      console.log('tax_type column added to suppliers table!');
    }
    
    // Verify
    const [updatedColumns] = await connection.query('DESCRIBE purchase_requests');
    console.log('\nUpdated purchase_requests columns:');
    updatedColumns.forEach(c => {
      if (['tax_type', 'tax_amount', 'grand_total'].includes(c.Field)) {
        console.log(`  - ${c.Field}: ${c.Type} (Default: ${c.Default})`);
      }
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await connection.end();
  }
}

main();
