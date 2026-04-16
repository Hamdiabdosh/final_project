/**
 * Product Variant Controller
 * Handles product variant operations with stock tracking
 * Product variants: variant_id, product_id, sku, barcode, cost_price, retail_price, wholesale_price, 
 *                   image, description, stock_quantity, low_threshold, is_active, created_at, updated_at
 */

const db = require('../config/database');

const sanitizeImagePath = (value) => {
  if (!value || typeof value !== 'string') return null;
  let cleaned = value.trim();
  cleaned = cleaned.replace(/^['"]+|['"]+$/g, '');
  cleaned = cleaned.replace(/\\/g, '/');
  cleaned = cleaned.replace(/\/{2,}/g, '/');
  if (!cleaned) return null;
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  const uploadsIndex = cleaned.toLowerCase().indexOf('/uploads/');
  if (uploadsIndex >= 0) return cleaned.slice(uploadsIndex);
  if (cleaned.toLowerCase().startsWith('uploads/')) return `/${cleaned}`;
  if (cleaned.startsWith('/')) return cleaned;
  return `/uploads/${cleaned}`;
};

/**
 * Validate variant data
 */
const validateVariantData = (data, isUpdate = false) => {
  const errors = [];

  if (!data.product_id || isNaN(parseInt(data.product_id))) {
    errors.push('Product ID is required');
  }

  if (data.sku !== undefined && data.sku !== null && data.sku.trim()) {
    // Check for duplicate SKU
  }

  if (data.cost_price !== undefined && data.cost_price !== null) {
    const costPrice = parseFloat(data.cost_price);
    if (isNaN(costPrice) || costPrice < 0) {
      errors.push('Cost price must be a positive number');
    }
  }

  if (data.retail_price !== undefined && data.retail_price !== null) {
    const retailPrice = parseFloat(data.retail_price);
    if (isNaN(retailPrice) || retailPrice < 0) {
      errors.push('Retail price must be a positive number');
    }
  }

  if (data.wholesale_price !== undefined && data.wholesale_price !== null) {
    const wholesalePrice = parseFloat(data.wholesale_price);
    if (isNaN(wholesalePrice) || wholesalePrice < 0) {
      errors.push('Wholesale price must be a positive number');
    }
  }

  if (data.stock_quantity !== undefined && data.stock_quantity !== null) {
    const stockQty = parseInt(data.stock_quantity);
    if (isNaN(stockQty) || stockQty < 0) {
      errors.push('Stock quantity must be a non-negative number');
    }
  }

  if (data.low_threshold !== undefined && data.low_threshold !== null) {
    const threshold = parseInt(data.low_threshold);
    if (isNaN(threshold) || threshold < 0) {
      errors.push('Low threshold must be a non-negative number');
    }
  }

  return { valid: errors.length === 0, errors };
};

/**
 * Check for duplicate SKU
 */
const checkDuplicateSku = async (sku, excludeId = null) => {
  if (!sku || !sku.trim()) return false;
  
  let query = db('product_variants').where('sku', 'like', sku.trim());
  if (excludeId) {
    query = query.whereNot('variant_id', excludeId);
  }
  const existing = await query.first();
  return !!existing;
};

/**
 * GET all variants (optionally filtered by product_id)
 */
const getAllVariants = async (req, res) => {
  try {
    const { product_id, search, page = 1, limit = 50 } = req.query;
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 50));

    let query = db('product_variants')
      .select(
        'product_variants.*',
        'products.name as product_name',
        'categories.name as category_name'
      )
      .leftJoin('products', 'product_variants.product_id', 'products.product_id')
      .leftJoin('categories', 'products.category_id', 'categories.category_id');

    if (product_id) {
      query = query.where('product_variants.product_id', parseInt(product_id));
    }

    if (search && typeof search === 'string' && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      query = query.where(function() {
        this.where('product_variants.sku', 'like', searchTerm)
          .orWhere('product_variants.barcode', 'like', searchTerm)
          .orWhere('products.name', 'like', searchTerm);
      });
    }

    const countQuery = db('product_variants')
      .leftJoin('products', 'product_variants.product_id', 'products.product_id');
    
    if (product_id) {
      countQuery.where('product_variants.product_id', parseInt(product_id));
    }
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      countQuery.where(function() {
        this.where('product_variants.sku', 'like', searchTerm)
          .orWhere('product_variants.barcode', 'like', searchTerm);
      });
    }
    
    const countResult = await countQuery.count('* as total').first();
    const total = countResult?.total || 0;

    const offset = (pageNum - 1) * limitNum;
    const variants = await query
      .orderBy('product_variants.variant_id', 'desc')
      .limit(limitNum)
      .offset(offset);

    // Add stock status to each variant
    const variantsWithStatus = variants.map(variant => ({
      ...variant,
      image: sanitizeImagePath(variant.image),
      is_low_stock: variant.stock_quantity <= variant.low_threshold
    }));

    res.json({
      success: true,
      data: variantsWithStatus,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Get all variants error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch variants',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * GET single variant by ID
 */
const getVariantById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ success: false, message: 'Invalid variant ID' });
    }

    const variant = await db('product_variants')
      .select(
        'product_variants.*',
        'products.name as product_name',
        'products.product_id',
        'categories.name as category_name'
      )
      .leftJoin('products', 'product_variants.product_id', 'products.product_id')
      .leftJoin('categories', 'products.category_id', 'categories.category_id')
      .where('product_variants.variant_id', id)
      .first();

    if (!variant) {
      return res.status(404).json({ success: false, message: 'Variant not found' });
    }

    // Add stock status
    variant.image = sanitizeImagePath(variant.image);
    variant.is_low_stock = variant.stock_quantity <= variant.low_threshold;

    res.json({ success: true, data: variant });
  } catch (error) {
    console.error('Get variant error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch variant' });
  }
};

/**
 * GET variants by product ID
 */
const getVariantsByProductId = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!productId || isNaN(parseInt(productId))) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    const variants = await db('product_variants')
      .where('product_id', productId)
      .where('is_active', 1)
      .orderBy('variant_id', 'asc');

    const variantIds = variants.map((variant) => variant.variant_id);
    let attributesByVariant = {};
    if (variantIds.length > 0) {
      try {
        const attributeRows = await db('product_variant_attributes')
          .select(
            'product_variant_attributes.variant_id',
            'product_variant_attributes.attribute_id',
            'product_variant_attributes.value_id',
            'product_variant_attributes.custom_value',
            'product_attributes.name as attribute_name',
            'product_attribute_values.value as attribute_value'
          )
          .leftJoin('product_attributes', 'product_variant_attributes.attribute_id', 'product_attributes.attribute_id')
          .leftJoin('product_attribute_values', function() {
            this.on('product_variant_attributes.value_id', '=', 'product_attribute_values.value_id')
              .andOn('product_variant_attributes.attribute_id', '=', 'product_attribute_values.attribute_id');
          })
          .whereIn('product_variant_attributes.variant_id', variantIds);
        attributesByVariant = attributeRows.reduce((acc, row) => {
          if (!acc[row.variant_id]) acc[row.variant_id] = [];
          acc[row.variant_id].push(row);
          return acc;
        }, {});
      } catch (error) {
        attributesByVariant = {};
      }
    }

    const variantsWithStatus = variants.map(variant => ({
      ...variant,
      image: sanitizeImagePath(variant.image),
      attributes: attributesByVariant[variant.variant_id] || [],
      is_low_stock: variant.stock_quantity <= variant.low_threshold
    }));

    res.json({ success: true, data: variantsWithStatus });
  } catch (error) {
    console.error('Get variants by product error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch variants' });
  }
};

/**
 * CREATE variant
 */
const createVariant = async (req, res) => {
  try {
    const { 
      product_id, sku, barcode, cost_price, retail_price, wholesale_price,
      image, description, stock_quantity, low_threshold, retail_max_quantity, wholesale_max_quantity, is_active
    } = req.body;
    const userId = req.user?.users_id || 1;

    const validation = validateVariantData({ product_id, sku, cost_price, retail_price, wholesale_price, stock_quantity, low_threshold });
    if (!validation.valid) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
    }

    // Verify product exists
    const product = await db('products').where('product_id', product_id).first();
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Check for duplicate SKU
    if (sku && sku.trim()) {
      const isDuplicate = await checkDuplicateSku(sku);
      if (isDuplicate) {
        return res.status(409).json({ success: false, message: 'A variant with this SKU already exists' });
      }
    }

    const variantData = {
      product_id: parseInt(product_id),
      sku: sku?.trim() || null,
      barcode: barcode?.trim() || null,
      cost_price: cost_price || 0,
      retail_price: retail_price || null,
      wholesale_price: wholesale_price || null,
      image: sanitizeImagePath(image),
      description: description || null,
      stock_quantity: stock_quantity !== undefined ? parseInt(stock_quantity) : 0,
      low_threshold: low_threshold !== undefined ? parseInt(low_threshold) : 0,
      retail_max_quantity: retail_max_quantity !== undefined ? parseInt(retail_max_quantity) : 0,
      wholesale_max_quantity: wholesale_max_quantity !== undefined ? parseInt(wholesale_max_quantity) : 0,
      is_active: is_active !== undefined ? (is_active ? 1 : 0) : 1,
      created_at: new Date(),
      updated_at: new Date()
    };

    const [variantId] = await db('product_variants').insert(variantData);

    const variant = await db('product_variants')
      .where('variant_id', variantId)
      .first();

    console.log(`Variant created: SKU ${variant.sku} (ID: ${variantId}) for product ${product_id}`);

    variant.image = sanitizeImagePath(variant.image);
    variant.is_low_stock = variant.stock_quantity <= variant.low_threshold;

    res.status(201).json({
      success: true,
      message: 'Variant created successfully',
      data: variant
    });
  } catch (error) {
    console.error('Create variant error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A variant with this information already exists' });
    }
    res.status(500).json({ success: false, message: 'Failed to create variant' });
  }
};

/**
 * UPDATE variant
 */
const updateVariant = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      product_id, sku, barcode, cost_price, retail_price, wholesale_price,
      image, description, stock_quantity, low_threshold, retail_max_quantity, wholesale_max_quantity, is_active
    } = req.body;
    const userId = req.user?.users_id || 1;

    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ success: false, message: 'Invalid variant ID' });
    }

    const existing = await db('product_variants').where('variant_id', id).first();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Variant not found' });
    }

    // Verify product exists if changing
    if (product_id && product_id !== existing.product_id) {
      const product = await db('products').where('product_id', product_id).first();
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }
    }

    // Check for duplicate SKU if changing
    if (sku && sku.trim() && sku.trim() !== existing.sku) {
      const isDuplicate = await checkDuplicateSku(sku, id);
      if (isDuplicate) {
        return res.status(409).json({ success: false, message: 'A variant with this SKU already exists' });
      }
    }

    const uploadedImagePath = req.file ? `/uploads/variants/${req.file.filename}` : null;

    const variantData = {
      product_id: product_id ? parseInt(product_id) : existing.product_id,
      sku: sku !== undefined ? (sku?.trim() || null) : existing.sku,
      barcode: barcode !== undefined ? (barcode?.trim() || null) : existing.barcode,
      cost_price: cost_price !== undefined ? cost_price : existing.cost_price,
      retail_price: retail_price !== undefined ? (retail_price || null) : existing.retail_price,
      wholesale_price: wholesale_price !== undefined ? (wholesale_price || null) : existing.wholesale_price,
      image: uploadedImagePath || (image !== undefined ? sanitizeImagePath(image) : existing.image),
      description: description !== undefined ? description : existing.description,
      stock_quantity: stock_quantity !== undefined ? parseInt(stock_quantity) : existing.stock_quantity,
      low_threshold: low_threshold !== undefined ? parseInt(low_threshold) : existing.low_threshold,
      retail_max_quantity: retail_max_quantity !== undefined ? parseInt(retail_max_quantity) : (existing.retail_max_quantity || 0),
      wholesale_max_quantity: wholesale_max_quantity !== undefined ? parseInt(wholesale_max_quantity) : (existing.wholesale_max_quantity || 0),
      is_active: is_active !== undefined ? (is_active ? 1 : 0) : existing.is_active,
      updated_at: new Date()
    };

    await db('product_variants').where('variant_id', id).update(variantData);

    const variant = await db('product_variants')
      .where('variant_id', id)
      .first();

    variant.image = sanitizeImagePath(variant.image);
    variant.is_low_stock = variant.stock_quantity <= variant.low_threshold;

    res.json({ 
      success: true, 
      message: 'Variant updated successfully', 
      data: variant 
    });
  } catch (error) {
    console.error('Update variant error:', error);
    res.status(500).json({ success: false, message: 'Failed to update variant' });
  }
};

/**
 * DELETE variant
 */
const deleteVariant = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ success: false, message: 'Invalid variant ID' });
    }

    const existing = await db('product_variants').where('variant_id', id).first();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Variant not found' });
    }

    await db('product_variants').where('variant_id', id).del();
    res.json({ success: true, message: 'Variant deleted successfully' });
  } catch (error) {
    console.error('Delete variant error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete variant' });
  }
};

/**
 * UPDATE variant stock
 */
const updateVariantStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { stock_quantity, low_threshold, operation, quantity } = req.body;

    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ success: false, message: 'Invalid variant ID' });
    }

    const existing = await db('product_variants').where('variant_id', id).first();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Variant not found' });
    }

    let newStockQuantity;
    
    if (operation === 'add') {
      // Add to stock
      newStockQuantity = (existing.stock_quantity || 0) + (parseInt(quantity) || 0);
    } else if (operation === 'subtract') {
      // Subtract from stock (with validation)
      const qty = parseInt(quantity) || 0;
      newStockQuantity = Math.max(0, (existing.stock_quantity || 0) - qty);
    } else if (stock_quantity !== undefined) {
      // Direct set
      newStockQuantity = Math.max(0, parseInt(stock_quantity) || 0);
    } else {
      return res.status(400).json({ success: false, message: 'Invalid stock update operation' });
    }

    const updateData = {
      stock_quantity: newStockQuantity,
      low_threshold: low_threshold !== undefined ? parseInt(low_threshold) : existing.low_threshold,
      updated_at: new Date()
    };

    await db('product_variants').where('variant_id', id).update(updateData);

    const variant = await db('product_variants')
      .where('variant_id', id)
      .first();

    variant.image = sanitizeImagePath(variant.image);
    variant.is_low_stock = variant.stock_quantity <= variant.low_threshold;

    res.json({ 
      success: true, 
      message: 'Stock updated successfully', 
      data: variant 
    });
  } catch (error) {
    console.error('Update variant stock error:', error);
    res.status(500).json({ success: false, message: 'Failed to update stock' });
  }
};

/**
 * GET low stock variants
 */
const getLowStockVariants = async (req, res) => {
  try {
    const { branch_id } = req.query;

    // Get variants where stock is at or below threshold
    const variants = await db('product_variants')
      .select(
        'product_variants.*',
        'products.name as product_name',
        'categories.name as category_name'
      )
      .leftJoin('products', 'product_variants.product_id', 'products.product_id')
      .leftJoin('categories', 'products.category_id', 'categories.category_id')
      .where('product_variants.is_active', 1)
      .whereRaw('product_variants.stock_quantity <= product_variants.low_threshold')
      .orderBy('product_variants.stock_quantity', 'asc');

    // Add stock status
    const variantsWithStatus = variants.map(variant => ({
      ...variant,
      image: sanitizeImagePath(variant.image),
      is_low_stock: true,
      stock_difference: variant.low_threshold - variant.stock_quantity
    }));

    res.json({ 
      success: true, 
      data: variantsWithStatus,
      count: variantsWithStatus.length 
    });
  } catch (error) {
    console.error('Get low stock variants error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch low stock variants' });
  }
};

module.exports = {
  getAllVariants,
  getVariantById,
  getVariantsByProductId,
  createVariant,
  updateVariant,
  deleteVariant,
  updateVariantStock,
  getLowStockVariants
};
