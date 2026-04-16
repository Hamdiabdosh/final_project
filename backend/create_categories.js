const mysql = require('mysql2/promise');

async function createCategoriesTable() {
  const connection = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '1234',
    database: 'sami_general_trading',
    multipleStatements: true
  });

  // First check if categories table exists
  const [tables] = await connection.execute('SHOW TABLES LIKE "categories"');
  
  if (tables.length > 0) {
    console.log('⚠️  categories table already exists!');
    
    // Show current structure
    const [columns] = await connection.execute('DESCRIBE categories');
    console.log('Current columns:', columns.map(c => c.Field).join(', '));
    
    await connection.end();
    return;
  }

  // Create hierarchical categories table
  const sql = `
    CREATE TABLE categories (
      category_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      parent_id INT DEFAULT NULL,
      description TEXT DEFAULT NULL,
      sort_order INT DEFAULT 0,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      
      INDEX idx_parent_id (parent_id),
      INDEX idx_sort_order (sort_order),
      
      FOREIGN KEY (parent_id) REFERENCES categories(category_id) ON DELETE SET NULL
    );
  `;

  try {
    await connection.execute(sql);
    console.log('✅ categories table created successfully!');
    
    // Insert some default categories
    const insertSql = `
      INSERT INTO categories (name, parent_id, sort_order) VALUES
      ('Construction Materials', NULL, 1),
      ('Metals', 1, 1),
      ('Cement', 1, 2),
      ('Electrical', NULL, 2),
      ('Plumbing', NULL, 3),
      ('Tools', NULL, 4),
      ('Safety Equipment', NULL, 5);
    `;
    
    await connection.execute(insertSql);
    console.log('✅ Default categories inserted!');
    
    // Show the categories
    const [rows] = await connection.execute('SELECT * FROM categories ORDER BY sort_order');
    console.log('\n📁 Categories created:');
    rows.forEach(c => {
      console.log(`  ${c.parent_id ? '  └ ' : '📁 '}${c.name}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await connection.end();
  }
}

createCategoriesTable();
