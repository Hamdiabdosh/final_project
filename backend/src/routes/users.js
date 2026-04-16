const express = require('express');
const router = express.Router();
const { createUser, getAllUsers, getEmployees, updateUser, toggleUserStatus, deleteUser } = require('../controllers/userController');
const { verifyToken } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/roleMiddleware');

// @route   GET api/users
// @desc    Get all users
// @access  Private (requires token)
router.get('/', verifyToken, getAllUsers);

// @route   GET api/users/employees
// @desc    Get all employees
// @access  Private (requires token)
router.get('/employees', verifyToken, getEmployees);

// @route   POST api/users
// @desc    Create a new user
// @access  Private (Admin role required)
router.post('/', [verifyToken, isAdmin], createUser);

// @route   PUT api/users/:id
// @desc    Update a user
// @access  Private (Admin role required)
router.put('/:id', [verifyToken, isAdmin], updateUser);

// @route   PATCH api/users/:id/toggle-status
// @desc    Toggle user active status
// @access  Private (Admin role required)
router.patch('/:id/toggle-status', [verifyToken, isAdmin], toggleUserStatus);

// @route   DELETE api/users/:id
// @desc    Soft delete a user
// @access  Private (Admin role required)
router.delete('/:id', [verifyToken, isAdmin], deleteUser);

module.exports = router;
