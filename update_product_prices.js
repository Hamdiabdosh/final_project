const mysql = require('mysql2/promise');

async function updateProductPrices() {
  let connection;

  try {
    // Create connection
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '1234',
      database: 'bizhub',
    });

    console.log('Connected to database');

    // Update products with sample prices
    const updateQuery = `
      UPDATE products SET
        retail_price = CASE
          WHEN product_id = 1 THEN 500
          WHEN product_id = 2 THEN 750
          WHEN product_id = 3 THEN 1200
          WHEN product_id = 4 THEN 300
          WHEN product_id = 5 THEN 2000
          ELSE 1000
        END,
        wholesale_price = CASE
          WHEN product_id = 1 THEN 450
          WHEN product_id = 2 THEN 675
          WHEN product_id = 3 THEN 1080
          WHEN product_id = 4 THEN 270
          WHEN product_id = 5 THEN 1800
          ELSE 900
        END
      WHERE is_active = 1
    `;

    const [result] = await connection.execute(updateQuery);

    console.log(`✅ Updated ${result.affectedRows} products with prices`);

    // Verify the updates
    const [rows] = await connection.execute(
      'SELECT product_id, product_name, retail_price, wholesale_price FROM products WHERE is_active = 1 ORDER BY product_id'
    );

    console.log('Updated products:');
    rows.forEach(product => {
      console.log(`${product.product_id}: ${product.product_name} - Retail: ETB ${product.retail_price}, Wholesale: ETB ${product.wholesale_price}`);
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

updateProductPrices();