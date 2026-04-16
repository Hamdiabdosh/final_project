const db = require('../config/database');
const { hashPassword } = require('../services/passwordService');

/**
 * Creates a new user (employee or owner).
 */
const createUser = async (req, res) => {
  console.log('Create user attempt:', { username: req.body.username, email: req.body.email, role: req.body.role });
  const { username, email, password_hash, role, status, branch_id } = req.body;

  if (!username || !email || !password_hash) {
    return res.status(400).json({ message: 'Username, email, and password are required.' });
  }

  try {
    const hashedPassword = await hashPassword(password_hash);
    const branchId = branch_id === undefined || branch_id === null || branch_id === '' ? null : Number(branch_id);

    if (branchId !== null && !Number.isInteger(branchId)) {
      return res.status(400).json({ message: 'branch_id must be a valid integer or null.' });
    }

    if (branchId !== null) {
      const branch = await db('branches').where({ branch_id: branchId }).first();
      if (!branch) {
        return res.status(400).json({ message: `Invalid branch_id: ${branchId}. Branch does not exist.` });
      }
    }

    // Get the max users_id and add 1 for manual ID generation
    const maxUser = await db('users').max('users_id as maxId').first();
    const newUsersId = (maxUser.maxId || 0) + 1;

    const newUser = {
      users_id: newUsersId,
      username,
      email,
      password_hash: hashedPassword,
      role: role || 'cashier',
      status: status || 'active',
      branch_id: branchId,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
      created_by: req.user?.users_id || req.user?.id || null,
      updated_by: req.user?.users_id || req.user?.id || null
    };

    await db('users').insert(newUser);

    const user = await db('users').where({ users_id: newUsersId })
      .select('users_id', 'username', 'email', 'role', 'status', 'branch_id', 'created_at')
      .first();

    res.status(201).json({ message: 'User created successfully!', user });

  } catch (error) {
    // Specific error for unique constraint violation
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'A user with this email already exists.' });
    }
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

/**
 * Gets all users from the database.
 */
const getAllUsers = async (req, res) => {
  try {
    const users = await db('users')
      .select('users_id', 'username', 'email', 'role', 'status', 'branch_id', 'created_at', 'updated_at');
    res.json(users);
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

/**
 * Gets all employees from the database.
 */
const getEmployees = async (req, res) => {
  try {
    console.log('getEmployees called by user:', req.user?.id);
    const employees = await db('users')
      .whereIn('role', ['cashier', 'inventory_staff', 'accountant', 'procurement', 'manager'])
      .where('status', 'active')
      .select('users_id', 'username', 'email', 'role', 'status', 'branch_id', 'created_at');
    console.log('Found employees:', employees.length);
    res.json(employees);
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

/**
 * Updates a user's active status.
 */
const toggleUserStatus = async (req, res) => {
  console.log('Toggle user status for id:', req.params.id);
  const { id } = req.params;

  try {
    const user = await db('users').where({ users_id: id }).first();
    console.log('User found for toggle:', !!user);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    
    await db('users').where({ users_id: id }).update({
      status: newStatus,
      updated_at: db.fn.now(),
      updated_by: req.user.id
    });

    res.json({ message: 'User status updated successfully.' });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

/**
 * Updates a user.
 */
const updateUser = async (req, res) => {
  console.log('Update user for id:', req.params.id, 'data:', req.body);
  const { id } = req.params;
  const { username, email, role, status, branch_id, password_hash } = req.body;

  if (!username || !email) {
    return res.status(400).json({ message: 'Username and email are required.' });
  }

  try {
    const user = await db('users').where({ users_id: id }).first();
    console.log('User found for update:', !!user);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const branchId =
      branch_id === undefined
        ? user.branch_id
        : branch_id === null || branch_id === ''
          ? null
          : Number(branch_id);

    if (branchId !== null && !Number.isInteger(branchId)) {
      return res.status(400).json({ message: 'branch_id must be a valid integer or null.' });
    }

    if (branchId !== null) {
      const branch = await db('branches').where({ branch_id: branchId }).first();
      if (!branch) {
        return res.status(400).json({ message: `Invalid branch_id: ${branchId}. Branch does not exist.` });
      }
    }

    const updateData = {
      username,
      email,
      role: role || user.role,
      status: status || user.status,
      branch_id: branchId,
      updated_at: db.fn.now(),
      updated_by: req.user?.users_id || req.user?.id || null
    };

    if (password_hash) {
      updateData.password_hash = await hashPassword(password_hash);
    }

    await db('users').where({ users_id: id }).update(updateData);

    res.json({ message: 'User updated successfully.' });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

/**
 * Hard deletes a user.
 */
const deleteUser = async (req, res) => {
  const { id } = req.params;

  try {
    const deletedRows = await db('users').where({ users_id: id }).del();

    if (deletedRows === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json({ message: 'User deleted successfully.' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

module.exports = {
  createUser,
  getAllUsers,
  getEmployees,
  updateUser,
  toggleUserStatus,
  deleteUser,
};
