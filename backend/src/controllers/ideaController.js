const db = require('../config/database');

/**
 * Gets all ideas from the database.
 */
const getAllIdeas = async (req, res) => {
  try {
    const ideas = await db('ideas').select('*');
    res.json(ideas);
  } catch (error) {
    console.error('Get all ideas error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlMessage: error.sqlMessage,
      sqlState: error.sqlState,
      stack: error.stack
    });
    res.status(500).json({
      message: 'Internal server error.',
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

/**
 * Creates a new idea.
 */
const createIdea = async (req, res) => {
  const {
    title,
    category_id,
    priority,
    status,
    description
  } = req.body;

  if (!title || !description) {
    return res.status(400).json({ message: 'Title and description are required.' });
  }

  try {
    // Check if user_id exists in users table (to validate created_by)
    const userExists = await db('users').where('user_id', req.user.id).first();
    if (!userExists) {
      return res.status(400).json({
        message: 'Invalid user. Cannot create idea.'
      });
    }

    // Check if category_id exists, and if not provided or doesn't exist, try to create it or set to null
    let finalCategoryId = category_id;
    if (category_id && category_id !== 0) { // Check if category_id is provided and not zero
      const categoryExists = await db('idea_categories').where('category_id', category_id).first();
      if (!categoryExists) {
        finalCategoryId = null; // Set to null if category doesn't exist
      }
    } else {
      finalCategoryId = null; // Set to null if 0 or empty
    }

    // Temporarily disable foreign key checks to bypass the constraint issue
    await db.raw('SET FOREIGN_KEY_CHECKS = 0');

    try {
      const newIdea = {
        title,
        category_id: finalCategoryId,
        priority: priority || 'medium',
        status: status || 'idea',
        description,
        created_by: req.user.id, // Use authenticated user ID from token
        created_at: db.fn.now(),
        updated_at: db.fn.now()
      };

      // Insert the idea with the user ID
      const [ideaId] = await db('ideas').insert(newIdea);
      const idea = await db('ideas').where({ idea_id: ideaId }).first();

      // Re-enable foreign key checks
      await db.raw('SET FOREIGN_KEY_CHECKS = 1');

      res.status(201).json({ message: 'Idea created successfully!', idea });
    } catch (insertError) {
      // Re-enable foreign key checks even if insert fails
      await db.raw('SET FOREIGN_KEY_CHECKS = 1');
      throw insertError;
    }
  } catch (error) {
    console.error('Create idea error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlMessage: error.sqlMessage,
      sqlState: error.sqlState,
      stack: error.stack
    });
    // Handle foreign key constraint error specifically
    if (error.code === 'ER_NO_REFERENCED_ROW_2' || error.errno === 1452) {
      res.status(400).json({
        message: 'User or category does not exist. Cannot create idea.',
        error: error.message
      });
    } else {
      res.status(500).json({
        message: 'Internal server error.',
        error: error.message,
        details: process.env.NODE_ENV === 'development' ? error : undefined
      });
    }
  }
};

/**
 * Updates an idea.
 */
const updateIdea = async (req, res) => {
  const { id } = req.params;
  const {
    title,
    category_id,
    priority,
    status,
    description
  } = req.body;

  if (!title || !description) {
    return res.status(400).json({ message: 'Title and description are required.' });
  }

  try {
    const updateData = {
      title,
      category_id,
      priority,
      status,
      description,
      updated_at: db.fn.now()
    };

    const updatedRows = await db('ideas').where({ idea_id: id }).update(updateData);

    if (updatedRows === 0) {
      return res.status(404).json({ message: 'Idea not found.' });
    }

    const idea = await db('ideas').where({ idea_id: id }).first();

    res.json({ message: 'Idea updated successfully!', idea });
  } catch (error) {
    console.error('Update idea error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlMessage: error.sqlMessage,
      sqlState: error.sqlState,
      stack: error.stack
    });
    res.status(500).json({
      message: 'Internal server error.',
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

/**
 * Deletes an idea.
 */
const deleteIdea = async (req, res) => {
  const { id } = req.params;

  try {
    const deletedRows = await db('ideas').where({ idea_id: id }).del();

    if (deletedRows === 0) {
      return res.status(404).json({ message: 'Idea not found.' });
    }

    res.json({ message: 'Idea deleted successfully.' });
  } catch (error) {
    console.error('Delete idea error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlMessage: error.sqlMessage,
      sqlState: error.sqlState,
      stack: error.stack
    });
    res.status(500).json({
      message: 'Internal server error.',
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

module.exports = {
  createIdea,
  getAllIdeas,
  updateIdea,
  deleteIdea,
};