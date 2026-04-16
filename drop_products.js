const mysql = require('mysql2/promise');

async function dropProductsTable() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: '127.0.0.1',
      user: 'root',
      password: '1234',
      database: 'bizhub',
    });

    console.log('Connected to database');

    await connection.execute('SET FOREIGN_KEY_CHECKS = 0');
    await connection.execute('DROP TABLE IF EXISTS product_images');
    await connection.execute('DROP TABLE IF EXISTS sale_items');
    await connection.execute('DROP TABLE IF EXISTS products');
    await connection.execute('SET FOREIGN_KEY_CHECKS = 1');
    console.log('Products tables dropped');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

dropProductsTable();