const mysql = require('mysql2/promise');

async function createInventoryMovementsTable() {
  const connection = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '1234',
    database: 'sami_general_trading',
    multipleStatements: true
  });

  const sql = `
    CREATE TABLE IF NOT EXISTS inventory_movements (
      movement_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      variant_id INT DEFAULT NULL,
      product_id INT DEFAULT NULL,
      branch_id INT NOT NULL,
      movement_type ENUM('purchase', 'sale', 'adjustment_in', 'adjustment_out', 'transfer_in', 'transfer_out', 'return', 'damage', 'expired') NOT NULL,
      quantity INT NOT NULL,
      reference_type VARCHAR(50) DEFAULT NULL,
      reference_id INT DEFAULT NULL,
      notes TEXT DEFAULT NULL,
      created_by INT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      
      INDEX idx_variant_id (variant_id),
      INDEX idx_product_id (product_id),
      INDEX idx_branch_id (branch_id),
      INDEX idx_movement_type (movement_type),
      INDEX idx_created_at (created_at)
    );
  `;

  try {
    await connection.execute(sql);
    console.log('✅ inventory_movements table created successfully!');
    
    const [rows] = await connection.execute('SHOW TABLES LIKE "inventory_movements"');
    console.log('Table exists:', rows.length > 0);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await connection.end();
  }
}

createInventoryMovementsTable();
