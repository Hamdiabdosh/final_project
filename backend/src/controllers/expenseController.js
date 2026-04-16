const db = require('../config/database');

/**
 * Gets all expenses from the database.
 */
const getAllExpenses = async (req, res) => {
  try {
    const expenses = await db('expenses').where({ is_active: true }).select(
      'expense_id',
      'category',
      'amount',
      'date',
      'note',
      'employee',
      'created_at'
    );
    res.json(expenses);
  } catch (error) {
    console.error('Get all expenses error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

/**
 * Creates a new expense.
 */
const createExpense = async (req, res) => {
  const {
    category,
    amount,
    date,
    note,
    employee
  } = req.body;

  if (!category || !amount || !date) {
    return res.status(400).json({ message: 'Category, amount, and date are required.' });
  }

  try {
    const newExpense = {
      category,
      amount,
      date,
      note,
      employee,
      is_active: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now()
    };

    const [expenseId] = await db('expenses').insert(newExpense);

    const expense = await db('expenses').where({ expense_id: expenseId }).select(
      'expense_id',
      'category',
      'amount',
      'date',
      'note',
      'employee',
      'created_at'
    ).first();

    res.status(201).json({ message: 'Expense created successfully!', expense });

  } catch (error) {
    console.error('Create expense error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

/**
 * Deletes an expense (soft delete).
 */
const deleteExpense = async (req, res) => {
  const { id } = req.params;

  try {
    const deletedRows = await db('expenses').where({ expense_id: id }).update({ is_active: false });

    if (deletedRows === 0) {
      return res.status(404).json({ message: 'Expense not found.' });
    }

    res.json({ message: 'Expense deleted successfully.' });
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

module.exports = {
  createExpense,
  getAllExpenses,
  deleteExpense,
};