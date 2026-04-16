/**
 * Migration to update users table with the new schema
 * Based on: users table
 * Columns:
 * - users_id int PK 
 * - username varchar(100) 
 * - email varchar(255) 
 * - password_hash varchar(255) 
 * - role enum('admin','manager','cashier','inventory_staff','accountant','procurement') 
 * - status enum('active','inactive') 
 * - branch_id int 
 * - created_by int 
 * - updated_by int 
 * - created_at datetime 
 * - updated_at datetime
 */

exports.up = function(knex) {
  return knex.schema.hasTable('users').then(async function(exists) {
    if (exists) {
      // Check if we need to add new columns or modify existing ones
      
      // Rename user_id to users_id if needed
      const hasUserId = await knex.schema.hasColumn('users', 'user_id');
      const hasUsersId = await knex.schema.hasColumn('users', 'users_id');
      
      if (hasUserId && !hasUsersId) {
        // Rename user_id to users_id
        await knex.schema.table('users', function(table) {
          table.renameColumn('user_id', 'users_id');
        });
      }
      
      // Add username column if it doesn't exist
      const hasUsername = await knex.schema.hasColumn('users', 'username');
      if (!hasUsername) {
        await knex.schema.table('users', function(table) {
          table.string('username', 100);
        });
      }
      
      // Rename password to password_hash if needed
      const hasPassword = await knex.schema.hasColumn('users', 'password');
      const hasPasswordHash = await knex.schema.hasColumn('users', 'password_hash');
      
      if (hasPassword && !hasPasswordHash) {
        await knex.schema.table('users', function(table) {
          table.renameColumn('password', 'password_hash');
        });
      }
      
      // Add full_name as username if username doesn't exist and full_name exists
      const hasFullName = await knex.schema.hasColumn('users', 'full_name');
      if (!hasUsername && hasFullName) {
        // Copy full_name to username
        await knex('users').update('username', knex.raw('full_name')).whereNull('username');
      }
      
      // Update role enum - need to drop and recreate
      const hasRole = await knex.schema.hasColumn('users', 'role');
      if (hasRole) {
        // First, update any existing roles to new format
        await knex('users').where('role', 'owner').update('role', 'admin');
        await knex('users').where('role', 'employee').update('role', 'cashier');
      }
      
      // Add branch_id column if it doesn't exist
      const hasBranchId = await knex.schema.hasColumn('users', 'branch_id');
      if (!hasBranchId) {
        await knex.schema.table('users', function(table) {
          table.integer('branch_id');
        });
      }
      
      // Rename is_active to status if needed
      const hasIsActive = await knex.schema.hasColumn('users', 'is_active');
      const hasStatus = await knex.schema.hasColumn('users', 'status');
      
      if (hasIsActive && !hasStatus) {
        // Convert is_active to status
        await knex.schema.table('users', function(table) {
          table.enum('status', ['active', 'inactive']).defaultTo('active');
        });
        
        // Copy is_active values to status
        await knex('users').update('status', knex.raw('CASE WHEN is_active = true THEN "active" ELSE "inactive" END'));
        
        // Drop is_active column
        await knex.schema.table('users', function(table) {
          table.dropColumn('is_active');
        });
      }
      
      // Remove columns that are no longer needed
      const hasInitialSalesCount = await knex.schema.hasColumn('users', 'initial_sales_count');
      if (hasInitialSalesCount) {
        await knex.schema.table('users', function(table) {
          table.dropColumn('initial_sales_count');
        });
      }
      
      const hasJoinDate = await knex.schema.hasColumn('users', 'join_date');
      if (hasJoinDate) {
        await knex.schema.table('users', function(table) {
          table.dropColumn('join_date');
        });
      }
      
      const hasPhone = await knex.schema.hasColumn('users', 'phone');
      if (hasPhone) {
        await knex.schema.table('users', function(table) {
          table.dropColumn('phone');
        });
      }
      
      const hasDeletedAt = await knex.schema.hasColumn('users', 'deleted_at');
      if (hasDeletedAt) {
        await knex.schema.table('users', function(table) {
          table.dropColumn('deleted_at');
        });
      }
      
      // Ensure required columns exist
      const hasFullNameCol = await knex.schema.hasColumn('users', 'full_name');
      if (!hasFullNameCol) {
        await knex.schema.table('users', function(table) {
          table.string('full_name', 255);
        });
      }
      
      const hasEmailCol = await knex.schema.hasColumn('users', 'email');
      if (!hasEmailCol) {
        await knex.schema.table('users', function(table) {
          table.string('email', 255).unique();
        });
      }
      
      const hasPasswordHashCol = await knex.schema.hasColumn('users', 'password_hash');
      if (!hasPasswordHashCol) {
        await knex.schema.table('users', function(table) {
          table.string('password_hash', 255);
        });
      }
      
      const hasRoleCol = await knex.schema.hasColumn('users', 'role');
      if (!hasRoleCol) {
        await knex.schema.table('users', function(table) {
          table.enum('role', ['admin', 'manager', 'cashier', 'inventory_staff', 'accountant', 'procurement']).notNullable().defaultTo('cashier');
        });
      }
      
      const hasStatusCol = await knex.schema.hasColumn('users', 'status');
      if (!hasStatusCol) {
        await knex.schema.table('users', function(table) {
          table.enum('status', ['active', 'inactive']).defaultTo('active');
        });
      }
      
      const hasCreatedAt = await knex.schema.hasColumn('users', 'created_at');
      if (!hasCreatedAt) {
        await knex.schema.table('users', function(table) {
          table.timestamp('created_at').defaultTo(knex.fn.now());
        });
      }
      
      const hasUpdatedAt = await knex.schema.hasColumn('users', 'updated_at');
      if (!hasUpdatedAt) {
        await knex.schema.table('users', function(table) {
          table.timestamp('updated_at').defaultTo(knex.fn.now());
        });
      }
      
      const hasCreatedBy = await knex.schema.hasColumn('users', 'created_by');
      if (!hasCreatedBy) {
        await knex.schema.table('users', function(table) {
          table.integer('created_by');
        });
      }
      
      const hasUpdatedBy = await knex.schema.hasColumn('users', 'updated_by');
      if (!hasUpdatedBy) {
        await knex.schema.table('users', function(table) {
          table.integer('updated_by');
        });
      }
      
      return Promise.resolve();
    }
  });
};

exports.down = function(knex) {
  return knex.schema.hasTable('users').then(function(exists) {
    if (exists) {
      return knex.schema.dropTableIfExists('users');
    }
  });
};
