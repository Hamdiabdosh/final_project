const express = require('express');
const router = express.Router();
const { createIdea, getAllIdeas, updateIdea, deleteIdea } = require('../controllers/ideaController');
const { verifyToken } = require('../middleware/authMiddleware');

// @route   GET api/ideas
// @desc    Get all ideas
// @access  Private (requires token)
router.get('/', verifyToken, getAllIdeas);

// @route   POST api/ideas
// @desc    Create a new idea
// @access  Private (requires token)
router.post('/', verifyToken, createIdea);

// @route   PUT api/ideas/:id
// @desc    Update an idea
// @access  Private (requires token)
router.put('/:id', verifyToken, updateIdea);

// @route   DELETE api/ideas/:id
// @desc    Delete an idea
// @access  Private (requires token)
router.delete('/:id', verifyToken, deleteIdea);

module.exports = router;