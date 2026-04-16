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
    console.log('Creating purchase_requests table...');
    
    // Create purchase_requests table (without foreign keys to avoid type mismatch issues)
    await connection.query(`
      CREATE TABLE IF NOT EXISTS purchase_requests (
        purchase_request_id INT AUTO_INCREMENT PRIMARY KEY,
        request_number VARCHAR(50) UNIQUE NOT NULL,
        supplier_id INT NOT NULL,
        branch_id INT NOT NULL,
        status ENUM('pending', 'verified', 'approved', 'purchasing', 'ready_to_receive', 'received', 'denied', 'cancelled') DEFAULT 'pending',
        priority ENUM('low', 'normal', 'high', 'urgent') DEFAULT 'normal',
        total_amount DECIMAL(15, 2) DEFAULT 0,
        tax_type ENUM('VAT', 'TOT', 'NONE') DEFAULT 'NONE',
        tax_amount DECIMAL(15, 2) DEFAULT 0,
        grand_total DECIMAL(15, 2) DEFAULT 0,
        notes TEXT,
        deny_reason TEXT,
        requested_by INT NOT NULL,
        verified_by INT,
        approved_by INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('purchase_requests table created!');
    
    // Create purchase_request_items table
    console.log('Creating purchase_request_items table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS purchase_request_items (
        item_id INT AUTO_INCREMENT PRIMARY KEY,
        purchase_request_id INT NOT NULL,
        product_id INT,
        variant_id INT,
        product_name VARCHAR(255) NOT NULL,
        requested_quantity INT UNSIGNED NOT NULL,
        unit_cost DECIMAL(15, 2),
        total_cost DECIMAL(15, 2) DEFAULT 0,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('purchase_request_items table created!');
    
    // Create stock_receipts table
    console.log('Creating stock_receipts table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS stock_receipts (
        receipt_id INT AUTO_INCREMENT PRIMARY KEY,
        receipt_number VARCHAR(50) UNIQUE NOT NULL,
        purchase_request_id INT,
        supplier_id INT NOT NULL,
        branch_id INT NOT NULL,
        status ENUM('partial', 'complete', 'cancelled') DEFAULT 'partial',
        total_amount DECIMAL(15, 2) DEFAULT 0,
        tax_type ENUM('VAT', 'TOT', 'NONE') DEFAULT 'NONE',
        tax_amount DECIMAL(15, 2) DEFAULT 0,
        grand_total DECIMAL(15, 2) DEFAULT 0,
        notes TEXT,
        received_by INT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    console.log('stock_receipts table created!');
    
    // Create stock_receipt_items table
    console.log('Creating stock_receipt_items table...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS stock_receipt_items (
        receipt_item_id INT AUTO_INCREMENT PRIMARY KEY,
        receipt_id INT NOT NULL,
        purchase_request_item_id INT,
        product_id INT NOT NULL,
        variant_id INT,
        product_name VARCHAR(255) NOT NULL,
        quantity_received INT UNSIGNED NOT NULL,
        unit_cost DECIMAL(15, 2),
        total_cost DECIMAL(15, 2) DEFAULT 0,
        expiry_date DATE,
        batch_number VARCHAR(100),
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('stock_receipt_items table created!');
    
    console.log('\nAll purchase tables created successfully!');
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await connection.end();
  }
}

main();
