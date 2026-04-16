const express = require('express');
const router = express.Router();
const { createExpense, getAllExpenses, deleteExpense } = require('../controllers/expenseController');
const { verifyToken } = require('../middleware/authMiddleware');
const { requirePermission } = require('../middleware/permissionMiddleware');

// @route   GET api/expenses
// @desc    Get all expenses
// @access  Private (requires token)
router.get('/', [verifyToken, requirePermission('page_expenses')], getAllExpenses);

// @route   POST api/expenses
// @desc    Create a new expense
// @access  Private (requires token)
router.post('/', [verifyToken, requirePermission('expenses_create')], createExpense);

// @route   DELETE api/expenses/:id
// @desc    Delete an expense
// @access  Private (requires token)
router.delete('/:id', [verifyToken, requirePermission('expenses_delete')], deleteExpense);

module.exports = router;
