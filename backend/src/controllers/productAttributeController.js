/**
 * Product Attribute Controller
 * Handles CRUD operations for product attributes, values, and variants
 */

const db = require('../config/database');

/**
 * GET all product attributes with their values
 */
const getAllAttributes = async (req, res) => {
  try {
    const attributes = await db('product_attributes')
      .where('is_active', true)
      .orderBy('sort_order');
    
    // Get values for each attribute
    for (const attr of attributes) {
      attr.values = await db('product_attribute_values')
        .where('attribute_id', attr.attribute_id)
        .where('is_active', true)
        .orderBy('sort_order');
    }
    
    res.json({
      success: true,
      data: attributes
    });
  } catch (error) {
    console.error('Error fetching attributes:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attributes',
      error: error.message
    });
  }
};

/**
 * GET single attribute with values
 */
const getAttributeById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const attribute = await db('product_attributes')
      .where('attribute_id', id)
      .first();
    
    if (!attribute) {
      return res.status(404).json({
        success: false,
        message: 'Attribute not found'
      });
    }
    
    attribute.values = await db('product_attribute_values')
      .where('attribute_id', id)
      .where('is_active', true)
      .orderBy('sort_order');
    
    res.json({
      success: true,
      data: attribute
    });
  } catch (error) {
    console.error('Error fetching attribute:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch attribute',
      error: error.message
    });
  }
};

/**
 * POST - Create new attribute
 */
const createAttribute = async (req, res) => {
  try {
    const { name, display_name, type, is_required, description, sort_order } = req.body;
    
    // Validation
    if (!name || !display_name) {
      return res.status(400).json({
        success: false,
        message: 'Name and display name are required'
      });
    }
    
    // Check for duplicate name
    const existing = await db('product_attributes')
      .where('name', name)
      .first();
    
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Attribute with this name already exists'
      });
    }
    
    const [attribute] = await db('product_attributes')
      .insert({
        name,
        display_name,
        type: type || 'text',
        is_required: is_required || false,
        description: description || null,
        sort_order: sort_order || 0,
        created_at: db.fn.now(),
        updated_at: db.fn.now()
      })
      .returning('*');
    
    res.status(201).json({
      success: true,
      data: attribute,
      message: 'Attribute created successfully'
    });
  } catch (error) {
    console.error('Error creating attribute:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create attribute',
      error: error.message
    });
  }
};

/**
 * PUT - Update attribute
 */
const updateAttribute = async (req, res) => {
  try {
    const { id } = req.params;
    const { display_name, type, is_required, description, sort_order, is_active } = req.body;
    
    const attribute = await db('product_attributes')
      .where('attribute_id', id)
      .first();
    
    if (!attribute) {
      return res.status(404).json({
        success: false,
        message: 'Attribute not found'
      });
    }
    
    const [updated] = await db('product_attributes')
      .where('attribute_id', id)
      .update({
        display_name: display_name || attribute.display_name,
        type: type || attribute.type,
        is_required: is_required !== undefined ? is_required : attribute.is_required,
        description: description !== undefined ? description : attribute.description,
        sort_order: sort_order !== undefined ? sort_order : attribute.sort_order,
        is_active: is_active !== undefined ? is_active : attribute.is_active,
        updated_at: db.fn.now()
      })
      .returning('*');
    
    res.json({
      success: true,
      data: updated,
      message: 'Attribute updated successfully'
    });
  } catch (error) {
    console.error('Error updating attribute:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update attribute',
      error: error.message
    });
  }
};

/**
 * DELETE - Soft delete attribute
 */
const deleteAttribute = async (req, res) => {
  try {
    const { id } = req.params;
    
    const attribute = await db('product_attributes')
      .where('attribute_id', id)
      .first();
    
    if (!attribute) {
      return res.status(404).json({
        success: false,
        message: 'Attribute not found'
      });
    }
    
    // Soft delete
    await db('product_attributes')
      .where('attribute_id', id)
      .update({ is_active: false });
    
    res.json({
      success: true,
      message: 'Attribute deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting attribute:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete attribute',
      error: error.message
    });
  }
};

/**
 * POST - Add value to attribute
 */
const addAttributeValue = async (req, res) => {
  try {
    const { attribute_id } = req.params;
    const { value, display_value, color_code, sort_order } = req.body;
    
    // Validation
    if (!value) {
      return res.status(400).json({
        success: false,
        message: 'Value is required'
      });
    }
    
    // Check attribute exists
    const attribute = await db('product_attributes')
      .where('attribute_id', attribute_id)
      .first();
    
    if (!attribute) {
      return res.status(404).json({
        success: false,
        message: 'Attribute not found'
      });
    }
    
    // Check for duplicate value
    const existing = await db('product_attribute_values')
      .where('attribute_id', attribute_id)
      .where('value', value)
      .first();
    
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Value already exists for this attribute'
      });
    }
    
    const [newValue] = await db('product_attribute_values')
      .insert({
        attribute_id,
        value,
        display_value: display_value || value,
        color_code: color_code || null,
        sort_order: sort_order || 0,
        is_active: true,
        created_at: db.fn.now(),
        updated_at: db.fn.now()
      })
      .returning('*');
    
    res.status(201).json({
      success: true,
      data: newValue,
      message: 'Value added successfully'
    });
  } catch (error) {
    console.error('Error adding value:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add value',
      error: error.message
    });
  }
};

/**
 * PUT - Update attribute value
 */
const updateAttributeValue = async (req, res) => {
  try {
    const { value_id } = req.params;
    const { display_value, color_code, sort_order, is_active } = req.body;
    
    const value = await db('product_attribute_values')
      .where('value_id', value_id)
      .first();
    
    if (!value) {
      return res.status(404).json({
        success: false,
        message: 'Value not found'
      });
    }
    
    const [updated] = await db('product_attribute_values')
      .where('value_id', value_id)
      .update({
        display_value: display_value || value.display_value,
        color_code: color_code !== undefined ? color_code : value.color_code,
        sort_order: sort_order !== undefined ? sort_order : value.sort_order,
        is_active: is_active !== undefined ? is_active : value.is_active,
        updated_at: db.fn.now()
      })
      .returning('*');
    
    res.json({
      success: true,
      data: updated,
      message: 'Value updated successfully'
    });
  } catch (error) {
    console.error('Error updating value:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update value',
      error: error.message
    });
  }
};

/**
 * DELETE - Delete attribute value
 */
const deleteAttributeValue = async (req, res) => {
  try {
    const { value_id } = req.params;
    
    const value = await db('product_attribute_values')
      .where('value_id', value_id)
      .first();
    
    if (!value) {
      return res.status(404).json({
        success: false,
        message: 'Value not found'
      });
    }
    
    // Soft delete
    await db('product_attribute_values')
      .where('value_id', value_id)
      .update({ is_active: false });
    
    res.json({
      success: true,
      message: 'Value deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting value:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete value',
      error: error.message
    });
  }
};

/**
 * POST - Bulk add values to attribute
 */
const bulkAddValues = async (req, res) => {
  try {
    const { attribute_id } = req.params;
    const { values } = req.body; // Array of values
    
    if (!values || !Array.isArray(values) || values.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Values array is required'
      });
    }
    
    // Check attribute exists
    const attribute = await db('product_attributes')
      .where('attribute_id', attribute_id)
      .first();
    
    if (!attribute) {
      return res.status(404).json({
        success: false,
        message: 'Attribute not found'
      });
    }
    
    // Get current max sort_order
    const maxOrder = await db('product_attribute_values')
      .where('attribute_id', attribute_id)
      .max('sort_order as max')
      .first();
    
    let sortOrder = (maxOrder?.max || 0) + 1;
    
    // Insert values
    const valuesToInsert = values.map(v => ({
      attribute_id,
      value: typeof v === 'string' ? v : v.value,
      display_value: v.display_value || (typeof v === 'string' ? v : v.value),
      color_code: v.color_code || null,
      sort_order: sortOrder++,
      is_active: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now()
    }));
    
    const inserted = await db('product_attribute_values')
      .insert(valuesToInsert)
      .returning('*');
    
    res.status(201).json({
      success: true,
      data: inserted,
      message: `${inserted.length} values added successfully`
    });
  } catch (error) {
    console.error('Error bulk adding values:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add values',
      error: error.message
    });
  }
};

module.exports = {
  getAllAttributes,
  getAttributeById,
  createAttribute,
  updateAttribute,
  deleteAttribute,
  addAttributeValue,
  updateAttributeValue,
  deleteAttributeValue,
  bulkAddValues
};
