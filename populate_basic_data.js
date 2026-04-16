const mysql = require('mysql2/promise');

async function populateBasicData() {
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

    // Insert roles
    console.log('Inserting roles...');
    const roles = [
      { role_id: 1, role_name: 'Super Admin' },
      { role_id: 2, role_name: 'Normal Admin' },
      { role_id: 3, role_name: 'Manager' },
      { role_id: 4, role_name: 'Employee' },
      { role_id: 5, role_name: 'Sales Representative' }
    ];

    for (const role of roles) {
      try {
        await connection.execute(
          'INSERT INTO roles (role_id, role_name) VALUES (?, ?) ON DUPLICATE KEY UPDATE role_name = VALUES(role_name)',
          [role.role_id, role.role_name]
        );
      } catch (error) {
        console.log(`Role ${role.role_name} already exists or error:`, error.message);
      }
    }

    // Insert departments
    console.log('Inserting departments...');
    const departments = [
      { department_id: 1, name: 'General' },
      { department_id: 2, name: 'Sales' },
      { department_id: 3, name: 'Marketing' },
      { department_id: 4, name: 'Operations' },
      { department_id: 5, name: 'Finance' },
      { department_id: 6, name: 'HR' }
    ];

    for (const dept of departments) {
      try {
        await connection.execute(
          'INSERT INTO departments (department_id, name) VALUES (?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name)',
          [dept.department_id, dept.name]
        );
      } catch (error) {
        console.log(`Department ${dept.name} already exists or error:`, error.message);
      }
    }

    console.log('✅ Basic data populated successfully!');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    if (connection) {
      await connection.end();
      console.log('Database connection closed');
    }
  }
}

populateBasicData();