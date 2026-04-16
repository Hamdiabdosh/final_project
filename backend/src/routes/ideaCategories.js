const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');

// @route   GET api/idea-categories
// @desc    Get all idea categories
// @access  Private
router.get('/', verifyToken, async (req, res) => {
  try {
    const db = require('../config/database');
    const categories = await db('idea_categories').select('*');
    res.json(categories);
  } catch (error) {
    console.error('Get idea categories error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// @route   POST api/idea-categories
// @desc    Create a new idea category
// @access  Private
router.post('/', verifyToken, async (req, res) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ message: 'Category name is required.' });
  }

  try {
    const db = require('../config/database');

    // Check if category already exists
    const existingCategory = await db('idea_categories').where('name', name).first();
    if (existingCategory) {
      return res.status(409).json({ message: 'Category already exists.' });
    }

    // Create new category
    const [categoryId] = await db('idea_categories').insert({
      name,
      created_at: db.fn.now(),
      updated_at: db.fn.now()
    });

    const newCategory = await db('idea_categories').where('category_id', categoryId).first();
    res.status(201).json({ message: 'Category created successfully!', category: newCategory });
  } catch (error) {
    console.error('Create idea category error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;