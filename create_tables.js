const mysql = require('mysql2/promise');
const fs = require('fs');

async function createTables() {
  let connection;

  try {
    // Create connection
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '1234',
      database: 'bizhub',
      multipleStatements: true
    });

    console.log('Connected to database');

    // Read SQL file
    const sql = fs.readFileSync('database_schema.sql', 'utf8');

    // Execute SQL
    await connection.execute(sql);

    console.log('✅ Database tables created successfully!');

  } catch (error) {
    console.error('❌ Error creating tables:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

createTables();