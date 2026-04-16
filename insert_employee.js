const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function insertEmployee() {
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

    // Hash the password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash('1234', saltRounds);

    console.log('Password hashed successfully');

    // Insert employee
    const sql = `
      INSERT INTO employees (
        full_name, email, password, role_id, department_id,
        join_date, initial_sales_count, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      'Natay Zewdu',
      'owner@gmail.com',
      hashedPassword,
      3, // Manager role
      1, // General department
      '2025-11-28',
      0,
      true
    ];

    const [result] = await connection.execute(sql, values);

    console.log('✅ Employee inserted successfully!');
    console.log('Employee ID:', result.insertId);
    console.log('Hashed Password:', hashedPassword);

    // Verify the insertion
    const [rows] = await connection.execute(
      'SELECT employee_id, full_name, email FROM employees WHERE email = ?',
      ['owner@gmail.com']
    );

    console.log('Verification:', rows[0]);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

insertEmployee();