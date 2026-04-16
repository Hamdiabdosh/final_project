/**
 * Supplier Controller
 * Handles supplier operations with comprehensive validation and error handling
 */

const db = require('../config/database');

/**
 * Validate supplier data
 * @param {Object} data - Supplier data to validate
 * @returns {Object} - { valid: boolean, errors: string[] }
 */
const validateSupplierData = (data, isUpdate = false) => {
  const errors = [];

  // Name validation
  if (!data.name || typeof data.name !== 'string') {
    errors.push('Supplier name is required');
  } else if (data.name.trim().length < 2) {
    errors.push('Supplier name must be at least 2 characters');
  } else if (data.name.trim().length > 255) {
    errors.push('Supplier name must not exceed 255 characters');
  }

  // Email validation (if provided)
  if (data.email && typeof data.email === 'string') {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email.trim())) {
      errors.push('Please provide a valid email address');
    }
    if (data.email.trim().length > 255) {
      errors.push('Email must not exceed 255 characters');
    }
  }

  // Phone validation (if provided)
  if (data.phone && typeof data.phone === 'string') {
    if (data.phone.trim().length > 50) {
      errors.push('Phone number must not exceed 50 characters');
    }
    // Check for valid phone format (allows international formats)
    const phoneRegex = /^[\d\s\-\+\(\)]{7,50}$/;
    if (!phoneRegex.test(data.phone.trim())) {
      errors.push('Please provide a valid phone number');
    }
  }

  // Address validation (if provided)
  if (data.address && typeof data.address === 'string') {
    if (data.address.trim().length > 255) {
      errors.push('Address must not exceed 255 characters');
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
};

/**
 * Check for duplicate supplier (same name)
 * @param {string} name - Supplier name
 * @param {number} excludeId - ID to exclude from check (for updates)
 * @returns {boolean}
 */
const checkDuplicateName = async (name, excludeId = null) => {
  let query = db('suppliers')
    .where('name', 'like', name.trim())
    .andWhere('deleted_at', null);
  
  if (excludeId) {
    query = query.whereNot('supplier_id', excludeId);
  }
  
  const existing = await query.first();
  return !!existing;
};

/**
 * Get all suppliers with optional filtering and pagination
 */
const getAllSuppliers = async (req, res) => {
  try {
    const { search, page = 1, limit = 50, sortBy = 'name', sortOrder = 'asc' } = req.query;

    // Validate pagination params
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 50));

    // Get total count with search
    const searchTrimmed = (search && typeof search === 'string') ? search.trim() : '';
    const hasSearch = searchTrimmed.length > 0;
    const searchTerm = hasSearch ? `%${searchTrimmed}%` : '';

    // Build where conditions using closure to capture searchTerm
    const buildSearchConditions = (queryBuilder) => {
      queryBuilder
        .where('name', 'like', searchTerm)
        .orWhere('phone', 'like', searchTerm)
        .orWhere('email', 'like', searchTerm)
        .orWhere('address', 'like', searchTerm);
    };

    let baseWhere = db('suppliers').where('deleted_at', null);

    if (hasSearch) {
      baseWhere = baseWhere.where(buildSearchConditions);
    }

    const countResult = await baseWhere.clone().count('* as total').first();
    const total = countResult?.total || 0;

    // Sorting
    const allowedSortFields = ['name', 'created_at', 'updated_at'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'name';
    const sortDirection = sortOrder.toLowerCase() === 'desc' ? 'desc' : 'asc';

    // Pagination
    const offset = (pageNum - 1) * limitNum;

    // Build main query
    let query = db('suppliers')
      .select(
        'supplier_id',
        'name',
        'phone',
        'email',
        'address',
        'tax_type',
        'tin_number',
        'vat_registration_number',
        'created_by',
        'updated_by',
        'created_at',
        'updated_at'
      )
      .where('deleted_at', null);

    if (hasSearch) {
      query = query.where(buildSearchConditions);
    }
    
    const suppliers = await query
      .orderBy(sortField, sortDirection)
      .limit(limitNum)
      .offset(offset);

    res.json({
      success: true,
      data: suppliers,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Get suppliers error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch suppliers',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Get supplier by ID
 */
const getSupplierById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid supplier ID' 
      });
    }

    const supplier = await db('suppliers')
      .select(
        'supplier_id',
        'name',
        'phone',
        'email',
        'address',
        'tax_type',
        'tin_number',
        'vat_registration_number',
        'created_by',
        'updated_by',
        'created_at',
        'updated_at'
      )
      .where('supplier_id', id)
      .andWhere('deleted_at', null)
      .first();

    if (!supplier) {
      return res.status(404).json({ 
        success: false, 
        message: 'Supplier not found' 
      });
    }

    res.json({ success: true, data: supplier });
  } catch (error) {
    console.error('Get supplier error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch supplier',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Create new supplier
 */
const createSupplier = async (req, res) => {
  try {
    const { name, phone, email, address, tax_type, tin_number, vat_registration_number } = req.body;
    const userId = req.user?.users_id || 1;

    // Validate input data
    const validation = validateSupplierData({ name, phone, email, address });
    if (!validation.valid) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation failed',
        errors: validation.errors
      });
    }

    // Check for duplicate name
    const isDuplicate = await checkDuplicateName(name);
    if (isDuplicate) {
      return res.status(409).json({ 
        success: false, 
        message: 'A supplier with this name already exists' 
      });
    }

    // Prepare supplier data
    const supplierData = {
      name: name.trim(),
      phone: phone?.trim() || null,
      email: email?.trim().toLowerCase() || null,
      address: address?.trim() || null,
      tax_type: ['VAT', 'TOT', 'EXEMPT', 'NONE'].includes(String(tax_type || '').toUpperCase())
        ? String(tax_type).toUpperCase()
        : 'NONE',
      tin_number: tin_number?.trim() || null,
      vat_registration_number: vat_registration_number?.trim() || null,
      created_by: userId,
      created_at: db.fn.now(),
      updated_at: db.fn.now()
    };

    // Insert supplier
    const [supplierId] = await db('suppliers').insert(supplierData);

    // Fetch created supplier
    const supplier = await db('suppliers')
      .where('supplier_id', supplierId)
      .first();

    console.log(`Supplier created: ${supplier.name} (ID: ${supplierId}) by User ID: ${userId}`);

    res.status(201).json({
      success: true,
      message: 'Supplier created successfully',
      data: supplier
    });
  } catch (error) {
    console.error('Create supplier error:', error);
    
    // Handle duplicate entry error
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ 
        success: false, 
        message: 'A supplier with this information already exists' 
      });
    }

    res.status(500).json({ 
      success: false, 
      message: 'Failed to create supplier',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Update supplier
 */
const updateSupplier = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, email, address, tax_type, tin_number, vat_registration_number } = req.body;
    const userId = req.user?.users_id || 1;

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid supplier ID' 
      });
    }

    // Check if supplier exists
    const existing = await db('suppliers')
      .where('supplier_id', id)
      .andWhere('deleted_at', null)
      .first();

    if (!existing) {
      return res.status(404).json({ 
        success: false, 
        message: 'Supplier not found' 
      });
    }

    // Validate input data (only validate fields that are being updated)
    const updateData = { name: name || existing.name, phone, email, address };
    const validation = validateSupplierData(updateData, true);
    if (!validation.valid) {
      return res.status(400).json({ 
        success: false, 
        message: 'Validation failed',
        errors: validation.errors
      });
    }

    // Check for duplicate name (excluding current supplier)
    if (name && name.trim() !== existing.name) {
      const isDuplicate = await checkDuplicateName(name, id);
      if (isDuplicate) {
        return res.status(409).json({ 
          success: false, 
          message: 'A supplier with this name already exists' 
        });
      }
    }

    // Prepare update data
    const supplierData = {
      name: name ? name.trim() : existing.name,
      phone: phone !== undefined ? (phone?.trim() || null) : existing.phone,
      email: email !== undefined ? (email?.trim().toLowerCase() || null) : existing.email,
      address: address !== undefined ? (address?.trim() || null) : existing.address,
      tax_type: tax_type !== undefined
        ? (['VAT', 'TOT', 'EXEMPT', 'NONE'].includes(String(tax_type || '').toUpperCase()) ? String(tax_type).toUpperCase() : (existing.tax_type || 'NONE'))
        : (existing.tax_type || 'NONE'),
      tin_number: tin_number !== undefined ? (tin_number?.trim() || null) : existing.tin_number,
      vat_registration_number: vat_registration_number !== undefined ? (vat_registration_number?.trim() || null) : existing.vat_registration_number,
      updated_by: userId,
      updated_at: db.fn.now()
    };

    // Update supplier
    await db('suppliers')
      .where('supplier_id', id)
      .update(supplierData);

    // Fetch updated supplier
    const supplier = await db('suppliers')
      .where('supplier_id', id)
      .first();

    console.log(`Supplier updated: ${supplier.name} (ID: ${id}) by User ID: ${userId}`);

    res.json({
      success: true,
      message: 'Supplier updated successfully',
      data: supplier
    });
  } catch (error) {
    console.error('Update supplier error:', error);
    
    // Handle duplicate entry error
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ 
        success: false, 
        message: 'A supplier with this information already exists' 
      });
    }

    res.status(500).json({ 
      success: false, 
      message: 'Failed to update supplier',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * Soft delete supplier
 */
const deleteSupplier = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.users_id || 1;

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid supplier ID' 
      });
    }

    // Check if supplier exists
    const existing = await db('suppliers')
      .where('supplier_id', id)
      .andWhere('deleted_at', null)
      .first();

    if (!existing) {
      return res.status(404).json({ 
        success: false, 
        message: 'Supplier not found' 
      });
    }

    // Soft delete
    await db('suppliers')
      .where('supplier_id', id)
      .update({
        deleted_by: userId,
        deleted_at: db.fn.now()
      });

    console.log(`Supplier deleted: ${existing.name} (ID: ${id}) by User ID: ${userId}`);

    res.json({ 
      success: true, 
      message: 'Supplier deleted successfully' 
    });
  } catch (error) {
    console.error('Delete supplier error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete supplier',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  getAllSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier
};
