const mysql = require('mysql2/promise');

async function updateCategoriesTable() {
  const connection = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '1234',
    database: 'sami_general_trading',
    multipleStatements: true
  });

  try {
    // Check current structure
    const [columns] = await connection.execute('DESCRIBE categories');
    const columnNames = columns.map(c => c.Field);
    console.log('Current columns:', columnNames.join(', '));

    // Add parent_id if it doesn't exist
    if (!columnNames.includes('parent_id')) {
      await connection.execute('ALTER TABLE categories ADD COLUMN parent_id INT DEFAULT NULL AFTER name');
      console.log('✅ Added parent_id column');
    }

    // Add sort_order if it doesn't exist
    if (!columnNames.includes('sort_order')) {
      await connection.execute('ALTER TABLE categories ADD COLUMN sort_order INT DEFAULT 0 AFTER description');
      console.log('✅ Added sort_order column');
    }

    // Add is_active if it doesn't exist
    if (!columnNames.includes('is_active')) {
      await connection.execute('ALTER TABLE categories ADD COLUMN is_active BOOLEAN DEFAULT TRUE AFTER sort_order');
      console.log('✅ Added is_active column');
    }

    // Add foreign key for parent_id if not exists (need to drop old FK first if exists)
    try {
      await connection.execute('ALTER TABLE categories ADD FOREIGN KEY (parent_id) REFERENCES categories(category_id) ON DELETE SET NULL');
      console.log('✅ Added parent_id foreign key');
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME') {
        console.log('ℹ️  Foreign key already exists');
      } else {
        console.log('ℹ️  Foreign key may already exist:', e.message);
      }
    }

    // Add indexes
    try {
      await connection.execute('CREATE INDEX idx_parent_id ON categories(parent_id)');
      console.log('✅ Added parent_id index');
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME') {
        console.log('ℹ️  parent_id index already exists');
      }
    }

    try {
      await connection.execute('CREATE INDEX idx_sort_order ON categories(sort_order)');
      console.log('✅ Added sort_order index');
    } catch (e) {
      if (e.code === 'ER_DUP_KEYNAME') {
        console.log('ℹ️  sort_order index already exists');
      }
    }

    // Show updated structure
    console.log('\n📋 Updated columns:');
    const [updatedColumns] = await connection.execute('DESCRIBE categories');
    updatedColumns.forEach(c => {
      console.log(`  ${c.Field}: ${c.Type} ${c.Key === 'PRI' ? '(PRIMARY)' : ''} ${c.Key === 'MUL' ? '(INDEX)' : ''}`);
    });

    // Show sample data
    const [rows] = await connection.execute('SELECT * FROM categories ORDER BY parent_id, sort_order LIMIT 10');
    console.log('\n📁 Sample categories:');
    rows.forEach(c => {
      console.log(`  ${c.parent_id ? '  └ ' : '📁 '}${c.name} (ID: ${c.category_id}, Parent: ${c.parent_id})`);
    });

    console.log('\n✅ Categories table updated for hierarchical structure!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await connection.end();
  }
}

updateCategoriesTable();
