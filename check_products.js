const mysql = require('mysql2/promise');

async function checkProducts() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '1234',
      database: 'bizhub',
    });

    console.log('Connected to database');

    // Check all products
    const [rows] = await connection.execute(
      'SELECT product_id, product_name, sku, retail_price, wholesale_price, is_active FROM products ORDER BY product_id'
    );

    console.log('All products in database:');
    rows.forEach(product => {
      console.log(`${product.product_id}: ${product.product_name} (${product.sku}) - Active: ${product.is_active}, Retail: ETB ${product.retail_price || 'NULL'}, Wholesale: ETB ${product.wholesale_price || 'NULL'}`);
    });

    // Check active products only
    const [activeRows] = await connection.execute(
      'SELECT product_id, product_name, sku, retail_price, wholesale_price FROM products WHERE is_active = 1 ORDER BY product_id'
    );

    console.log('\nActive products (is_active = 1):');
    activeRows.forEach(product => {
      console.log(`${product.product_id}: ${product.product_name} (${product.sku}) - Retail: ETB ${product.retail_price || 'NULL'}, Wholesale: ETB ${product.wholesale_price || 'NULL'}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

checkProducts();