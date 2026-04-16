const { hashPassword } = require('../../services/passwordService');

exports.seed = async function(knex) {
  // Deletes ALL existing entries
  await knex('users').del();

  // Hash a default password for the owner
  const ownerPassword = await hashPassword('admin123');

  // Inserts seed entries
  await knex('users').insert([
    {
      full_name: 'Admin Owner',
      email: 'admin@bizhub.com',
      phone: '123-456-7890',
      password: ownerPassword,
      role: 'owner',
      join_date: knex.fn.now(),
      initial_sales_count: 0,
      is_active: true,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
      created_by: null, // This user is the first, so no creator
      updated_by: null,
      deleted_at: null
    },
    {
      full_name: 'John Employee',
      email: 'john.employee@bizhub.com',
      phone: '098-765-4321',
      password: await hashPassword('employeepass'), // IMPORTANT: CHANGE THIS IN PRODUCTION
      role: 'employee',
      join_date: knex.fn.now(),
      initial_sales_count: 5,
      is_active: true,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
      created_by: 1, // Created by the owner
      updated_by: 1,
      deleted_at: null
    },
    {
      full_name: 'Jane Employee',
      email: 'jane.employee@bizhub.com',
      phone: '111-222-3333',
      password: await hashPassword('janepass'), // IMPORTANT: CHANGE THIS IN PRODUCTION
      role: 'employee',
      join_date: knex.fn.now(),
      initial_sales_count: 10,
      is_active: true,
      created_at: knex.fn.now(),
      updated_at: knex.fn.now(),
      created_by: 1, // Created by the owner
      updated_by: 1,
      deleted_at: null
    }
  ]);
};