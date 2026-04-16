/**
 * Product Controller
 * Handles product operations with image upload, stock management
 * Products: product_id, name, supplier_id, category_id, cost_price, retail_price, wholesale_price, image, created_by, updated_by, created_at, updated_at
 * Product_stock: stock_id, product_id, branch_id, stock_quantity, low_threshold, retail_max_quantity, wholesale_max_quantity, updated_at
 */

const db = require('../config/database');
const path = require('path');

/**
 * Normalize stored image values to a usable public path.
 * Handles legacy values like quoted strings, backslashes, and missing leading slash.
 */
const sanitizeImagePath = (value) => {
  if (!value || typeof value !== 'string') return null;

  let cleaned = value.trim();
  cleaned = cleaned.replace(/^['"]+|['"]+$/g, '');
  cleaned = cleaned.replace(/\\/g, '/');
  cleaned = cleaned.replace(/\/{2,}/g, '/');

  if (!cleaned) return null;
  if (/^https?:\/\//i.test(cleaned)) return cleaned;

  const lower = cleaned.toLowerCase();
  const uploadsIndex = lower.indexOf('/uploads/');
  if (uploadsIndex >= 0) {
    return cleaned.slice(uploadsIndex);
  }
  if (lower.startsWith('uploads/')) {
    return `/${cleaned}`;
  }
  if (cleaned.startsWith('/')) {
    return cleaned;
  }
  return `/uploads/${cleaned}`;
};

const isBase64DataImage = (value) => (
  typeof value === 'string' && /^data:image\/[a-zA-Z0-9.+-]+;base64,/i.test(value.trim())
);

const slugifySku = (value) => {
  if (!value || typeof value !== 'string') return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
};

const ensureUniqueSku = async (client, rawSku, fallbackBase, usedSkus, excludeVariantId = null) => {
  const base = slugifySku(rawSku) || slugifySku(fallbackBase) || `sku-${Date.now()}`;
  let candidate = base;
  let attempt = 1;

  while (true) {
    if (usedSkus.has(candidate)) {
      attempt += 1;
      candidate = `${base}-${attempt}`;
      continue;
    }

    let query = client('product_variants').where('sku', candidate);
    if (excludeVariantId) {
      query = query.whereNot('variant_id', excludeVariantId);
    }
    const exists = await query.first();
    if (!exists) {
      usedSkus.add(candidate);
      return candidate;
    }

    attempt += 1;
    candidate = `${base}-${attempt}`;
  }
};

const normalizeBoolean = (value) => value === true || value === 'true' || value === 1 || value === '1';

const hasUsableImageValue = (value) => !!sanitizeImagePath(value);

const PRODUCT_STATUSES = new Set(['draft', 'active', 'archived']);

const normalizeStatus = (value, fallback = 'draft') => {
  if (typeof value !== 'string') return fallback;
  const normalized = value.trim().toLowerCase();
  return PRODUCT_STATUSES.has(normalized) ? normalized : fallback;
};

const normalizeNullableString = (value) => {
  if (value === undefined || value === null) return null;
  const normalized = String(value).trim();
  return normalized ? normalized : null;
};

const normalizeBarcodeValue = (value, barcodeEnabled = true) => {
  if (!barcodeEnabled) return null;
  return normalizeNullableString(value);
};

const buildVariantSignature = (attributes) => {
  if (!Array.isArray(attributes) || attributes.length === 0) return null;

  const normalizedParts = attributes.map((attr) => {
    const attributeId = Number.parseInt(attr?.attribute_id, 10);
    const valueId = attr?.value_id !== undefined && attr?.value_id !== null && attr?.value_id !== ''
      ? Number.parseInt(attr.value_id, 10)
      : null;
    const customValue = normalizeNullableString(attr?.custom_value)?.toLowerCase() || '';
    return {
      attributeId: Number.isNaN(attributeId) ? 0 : attributeId,
      valueId: Number.isNaN(valueId) ? null : valueId,
      customValue,
    };
  });

  normalizedParts.sort((a, b) => a.attributeId - b.attributeId);

  return normalizedParts
    .map((part) => `${part.attributeId}:${part.valueId ?? 'custom'}:${part.customValue}`)
    .join('|');
};

const hasDuplicateVariantSignatures = (variants) => {
  const seen = new Set();
  for (const variant of variants) {
    const signature = buildVariantSignature(variant?.attributes);
    if (!signature) return { hasDuplicate: false, missingSignature: true };
    if (seen.has(signature)) return { hasDuplicate: true, missingSignature: false };
    seen.add(signature);
  }
  return { hasDuplicate: false, missingSignature: false };
};

const checkDuplicateBarcode = async (barcode, options = {}) => {
  const normalizedBarcode = normalizeNullableString(barcode);
  if (!normalizedBarcode) return false;

  const {
    excludeProductId = null,
    excludeVariantId = null,
  } = options;

  let productQuery = db('products').where('barcode', normalizedBarcode);
  if (excludeProductId) {
    productQuery = productQuery.whereNot('product_id', excludeProductId);
  }
  const existingProduct = await productQuery.first();
  if (existingProduct) return true;

  let variantQuery = db('product_variants').where('barcode', normalizedBarcode);
  if (excludeVariantId) {
    variantQuery = variantQuery.whereNot('variant_id', excludeVariantId);
  }
  const existingVariant = await variantQuery.first();
  return !!existingVariant;
};

const productHasBusinessHistory = async (productId) => {
  const checks = [
    { table: 'sales_items', column: 'product_id' },
    { table: 'purchase_request_items', column: 'product_id' },
    { table: 'stock_receipt_items', column: 'product_id' },
    { table: 'inventory_movements', column: 'product_id' },
  ];

  for (const check of checks) {
    const hasTable = await db.schema.hasTable(check.table);
    if (!hasTable) continue;
    const row = await db(check.table).where(check.column, productId).first();
    if (row) return true;
  }

  return false;
};

const tableColumnsCache = new Map();

const getTableColumns = async (tableName) => {
  if (tableColumnsCache.has(tableName)) return tableColumnsCache.get(tableName);
  const info = await db(tableName).columnInfo();
  const columns = new Set(Object.keys(info || {}));
  tableColumnsCache.set(tableName, columns);
  return columns;
};

const filterPayloadByColumns = async (tableName, payload) => {
  const columns = await getTableColumns(tableName);
  return Object.fromEntries(
    Object.entries(payload).filter(([key]) => columns.has(key))
  );
};

const getProductsColumnSupport = async () => {
  const columns = await getTableColumns('products');
  return {
    hasStatus: columns.has('status'),
    hasBarcodeEnabled: columns.has('barcode_enabled'),
    hasArchivedAt: columns.has('archived_at'),
    hasArchivedBy: columns.has('archived_by'),
    hasStatusChangedAt: columns.has('status_changed_at'),
    hasStatusChangedBy: columns.has('status_changed_by'),
  };
};

const archiveProductRecord = async (productId, userId) => {
  const {
    hasStatus: hasStatusColumn,
    hasArchivedAt: hasArchivedAtColumn,
    hasArchivedBy: hasArchivedByColumn,
    hasStatusChangedAt: hasStatusChangedAtColumn,
    hasStatusChangedBy: hasStatusChangedByColumn,
  } = await getProductsColumnSupport();

  const updatePayload = {
    updated_by: userId,
    updated_at: db.fn.now(),
  };

  if (hasStatusColumn) updatePayload.status = 'archived';
  if (hasArchivedAtColumn) updatePayload.archived_at = db.fn.now();
  if (hasArchivedByColumn) updatePayload.archived_by = userId;
  if (hasStatusChangedAtColumn) updatePayload.status_changed_at = db.fn.now();
  if (hasStatusChangedByColumn) updatePayload.status_changed_by = userId;

  await db('products').where('product_id', productId).update(updatePayload);
};

/**
 * Validate product data
 */
const validateProductData = (data, isUpdate = false) => {
  const errors = [];

  if (!data.name || typeof data.name !== 'string') {
    errors.push('Product name is required');
  } else if (data.name.trim().length < 2) {
    errors.push('Product name must be at least 2 characters');
  } else if (data.name.trim().length > 255) {
    errors.push('Product name must not exceed 255 characters');
  }

  // Validate sales_type
  const validSalesTypes = ['retail', 'wholesale', 'both'];
  if (data.sales_type && !validSalesTypes.includes(data.sales_type)) {
    errors.push('Sales type must be: retail, wholesale, or both');
  }

  if (data.status && !PRODUCT_STATUSES.has(normalizeStatus(data.status, ''))) {
    errors.push('Status must be: draft, active, or archived');
  }

  // Validate cost_price
  if (data.cost_price !== undefined && data.cost_price !== null) {
    const costPrice = parseFloat(data.cost_price);
    if (isNaN(costPrice) || costPrice < 0) {
      errors.push('Cost price must be a positive number');
    }
  }

  // Validate retail_price - only required if explicitly set to retail or both (but don't require if not set)
  if (data.retail_price !== undefined && data.retail_price !== null && data.retail_price !== '') {
    const retailPrice = parseFloat(data.retail_price);
    if (isNaN(retailPrice) || retailPrice < 0) {
      errors.push('Retail price must be a positive number');
    }
  }

  // Validate wholesale_price - only required if explicitly set to wholesale or both (but don't require if not set)
  if (data.wholesale_price !== undefined && data.wholesale_price !== null && data.wholesale_price !== '') {
    const wholesalePrice = parseFloat(data.wholesale_price);
    if (isNaN(wholesalePrice) || wholesalePrice < 0) {
      errors.push('Wholesale price must be a positive number');
    }
  }

  if (data.supplier_id !== undefined && data.supplier_id !== null && data.supplier_id !== '') {
    const supplierId = parseInt(data.supplier_id);
    if (isNaN(supplierId) || supplierId < 1) {
      errors.push('Invalid supplier');
    }
  }

  if (data.category_id !== undefined && data.category_id !== null && data.category_id !== '') {
    const categoryId = parseInt(data.category_id);
    if (isNaN(categoryId) || categoryId < 1) {
      errors.push('Invalid category');
    }
  }

  const parsedCostPrice = data.cost_price !== undefined && data.cost_price !== null && data.cost_price !== ''
    ? parseFloat(data.cost_price)
    : null;
  const parsedRetailPrice = data.retail_price !== undefined && data.retail_price !== null && data.retail_price !== ''
    ? parseFloat(data.retail_price)
    : null;
  const parsedWholesalePrice = data.wholesale_price !== undefined && data.wholesale_price !== null && data.wholesale_price !== ''
    ? parseFloat(data.wholesale_price)
    : null;

  if (parsedCostPrice !== null && parsedRetailPrice !== null && parsedRetailPrice < parsedCostPrice) {
    errors.push('Retail price cannot be lower than cost price');
  }

  if (parsedCostPrice !== null && parsedWholesalePrice !== null && parsedWholesalePrice < parsedCostPrice) {
    errors.push('Wholesale price cannot be lower than cost price');
  }

  return { valid: errors.length === 0, errors };
};

/**
 * Check for duplicate product name
 */
const checkDuplicateName = async (name, excludeId = null) => {
  let query = db('products').where('name', 'like', name.trim());
  if (excludeId) {
    query = query.whereNot('product_id', excludeId);
  }
  const existing = await query.first();
  return !!existing;
};

/**
 * GET all products with stock
 */
const getAllProducts = async (req, res) => {
  try {
    const { search, page = 1, limit = 50, branch_id, status, include_archived } = req.query;
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 50));
    const statusFilter = typeof status === 'string' ? normalizeStatus(status, '') : '';
    const showArchived = normalizeBoolean(include_archived) || statusFilter === 'archived';
    const productsSupport = await getProductsColumnSupport();
    const productSelectColumns = [
      'products.product_id',
      'products.name',
      'products.supplier_id',
      'products.category_id',
      'products.cost_price',
      'products.retail_price',
      'products.wholesale_price',
      'products.sales_type',
      'products.image',
      'products.barcode',
      'products.description',
      'products.expiry_date',
      'products.created_by',
      'products.updated_by',
      'products.created_at',
      'products.updated_at',
      'product_stock.stock_id',
      'product_stock.variant_id',
      'product_stock.stock_quantity',
      'product_stock.low_threshold',
      'product_stock.retail_max_quantity',
      'product_stock.wholesale_max_quantity',
      'product_stock.branch_id',
      'suppliers.name as supplier_name',
      'categories.name as category_name',
      'variant_prices.variant_count',
      'variant_prices.variant_retail_price',
      'variant_prices.variant_wholesale_price',
      'variant_prices.variant_image',
      'variant_prices.total_variant_stock',
      'variant_prices.variant_low_stock',
    ];
    if (productsSupport.hasStatus) productSelectColumns.push('products.status');
    if (productsSupport.hasBarcodeEnabled) productSelectColumns.push('products.barcode_enabled');
    if (productsSupport.hasArchivedAt) productSelectColumns.push('products.archived_at');

    const variantPricesSubquery = db('product_variants')
      .select('product_id')
      .count({ variant_count: 'variant_id' })
      .min({ variant_retail_price: 'retail_price' })
      .min({ variant_wholesale_price: 'wholesale_price' })
      .min({ variant_image: 'image' })
      .sum({ total_variant_stock: 'stock_quantity' })
      .max({
        variant_low_stock: db.raw(
          'CASE WHEN COALESCE(stock_quantity, 0) <= COALESCE(low_threshold, 0) THEN 1 ELSE 0 END'
        ),
      })
      .where('is_active', 1)
      .groupBy('product_id')
      .as('variant_prices');

    let query = db('products')
      .select(productSelectColumns)
      .leftJoin('product_stock', 'products.product_id', 'product_stock.product_id')
      .leftJoin('suppliers', 'products.supplier_id', 'suppliers.supplier_id')
      .leftJoin('categories', 'products.category_id', 'categories.category_id')
      .leftJoin(variantPricesSubquery, 'products.product_id', 'variant_prices.product_id');

    if (productsSupport.hasStatus && statusFilter) {
      query = query.where('products.status', statusFilter);
    } else if (productsSupport.hasStatus && !showArchived) {
      query = query.where(function() {
        this.whereNull('products.status').orWhere('products.status', '!=', 'archived');
      });
    }

    if (branch_id) {
      query = query.where('product_stock.branch_id', parseInt(branch_id));
    }

    if (search && typeof search === 'string' && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      query = query.where(function() {
        this.where('products.name', 'like', searchTerm);
      });
    }

    const countQuery = db('products').count('* as total');
    if (productsSupport.hasStatus && statusFilter) {
      countQuery.where('status', statusFilter);
    } else if (productsSupport.hasStatus && !showArchived) {
      countQuery.where(function() {
        this.whereNull('status').orWhere('status', '!=', 'archived');
      });
    }
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      countQuery.where('name', 'like', searchTerm);
    }
    const countResult = await countQuery.first();
    const total = countResult?.total || 0;

    const offset = (pageNum - 1) * limitNum;
    const products = await query
      .orderBy('products.product_id', 'desc')
      .limit(limitNum)
      .offset(offset);

    // Build first active variant image map per product (ordered by lowest variant_id)
    const productIds = products.map((p) => p.product_id);
    const firstVariantImageMap = {};
    if (productIds.length > 0) {
      const variantRows = await db('product_variants')
        .select('product_id', 'variant_id', 'image')
        .whereIn('product_id', productIds)
        .where('is_active', 1)
        .orderBy('product_id', 'asc')
        .orderBy('variant_id', 'asc');

      for (const row of variantRows) {
        if (!firstVariantImageMap[row.product_id]) {
          firstVariantImageMap[row.product_id] = sanitizeImagePath(row.image);
        }
      }
    }

    const normalizedProducts = products.map((product) => {
      const hasVariants = Number(product.variant_count || 0) > 0;
      // Strict rule:
      // IF product has variants -> use variant prices only
      // ELSE -> use product prices
      const retailFallback = hasVariants
        ? (product.variant_retail_price ?? null)
        : (product.retail_price ?? null);
      const wholesaleFallback = hasVariants
        ? (product.variant_wholesale_price ?? null)
        : (product.wholesale_price ?? null);
      const totalStock = hasVariants
        ? Number(product.total_variant_stock || 0)
        : Number(product.stock_quantity || 0);
      const isLowStock = hasVariants
        ? Number(product.variant_low_stock || 0) === 1
        : totalStock <= Number(product.low_threshold || 0);
      const productImage = sanitizeImagePath(product.image);
      const firstVariantImage = firstVariantImageMap[product.product_id] || null;
      const cardImage = hasVariants ? (firstVariantImage || productImage) : productImage;

      return {
        ...product,
        has_variants: hasVariants,
        variant_count: Number(product.variant_count || 0),
        total_variant_stock: Number(product.total_variant_stock || 0),
        variant_low_stock: Number(product.variant_low_stock || 0) === 1,
        total_stock: totalStock,
        stock_quantity: totalStock, // keep UI compatibility
        retail_price: retailFallback,
        wholesale_price: wholesaleFallback,
        image: cardImage,
        card_image: cardImage,
        is_low_stock: isLowStock,
      };
    });

    res.json({
      success: true,
      data: normalizedProducts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: total,
        totalPages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Get all products error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch products',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

/**
 * GET single product
 */
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    const product = await db('products')
      .select(
        'products.*',
        'product_stock.stock_id',
        'product_stock.variant_id',
        'product_stock.stock_quantity',
        'product_stock.low_threshold',
        'product_stock.retail_max_quantity',
        'product_stock.wholesale_max_quantity',
        'product_stock.branch_id',
        'suppliers.name as supplier_name',
        'categories.name as category_name'
      )
      .leftJoin('product_stock', 'products.product_id', 'product_stock.product_id')
      .leftJoin('suppliers', 'products.supplier_id', 'suppliers.supplier_id')
      .leftJoin('categories', 'products.category_id', 'categories.category_id')
      .where('products.product_id', id)
      .first();

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Get variants for this product
    let productVariants = [];
    try {
      const hasVariantExpiryDate = await db.schema.hasColumn('product_variants', 'expiry_date');
      const variantColumns = [
        'product_variants.variant_id',
        'product_variants.product_id',
        'product_variants.sku',
        'product_variants.barcode',
        'product_variants.cost_price',
        'product_variants.retail_price',
        'product_variants.wholesale_price',
        'product_variants.image',
        'product_variants.description',
        'product_variants.stock_quantity',
        'product_variants.low_threshold',
        'product_variants.retail_max_quantity',
        'product_variants.wholesale_max_quantity',
        'product_variants.branch_id',
        'product_variants.is_active'
      ];
      if (hasVariantExpiryDate) {
        variantColumns.push('product_variants.expiry_date');
      }

      productVariants = await db('product_variants')
        .select(variantColumns)
        .where('product_variants.product_id', id);
    } catch (err) {
      console.log('No product_variants table or no variants for this product:', err.message);
      productVariants = [];
    }

    // For each variant, try to get attributes from product_variant_attributes table (optional)
    // If table doesn't exist, just return variants without attributes
    const variantsWithAttributes = [];
    for (const variant of productVariants) {
      let attributes = [];
      try {
        // Try to get attributes with proper attribute names and values
        attributes = await db('product_variant_attributes')
          .select(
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
          .where('product_variant_attributes.variant_id', variant.variant_id);
      } catch (err) {
        // Table doesn't exist - just return empty attributes
        attributes = [];
      }
      variantsWithAttributes.push({
        ...variant,
        attributes
      });
    }

    const normalizedVariants = variantsWithAttributes.map((variant) => ({
      ...variant,
      image: sanitizeImagePath(variant.image),
    }));

    const hasVariants = normalizedVariants.length > 0;
    const minVariantRetailPrice = hasVariants
      ? normalizedVariants.reduce((min, v) => {
          if (v.retail_price === null || v.retail_price === undefined) return min;
          if (min === null || min === undefined) return v.retail_price;
          return Number(v.retail_price) < Number(min) ? v.retail_price : min;
        }, null)
      : null;
    const minVariantWholesalePrice = hasVariants
      ? normalizedVariants.reduce((min, v) => {
          if (v.wholesale_price === null || v.wholesale_price === undefined) return min;
          if (min === null || min === undefined) return v.wholesale_price;
          return Number(v.wholesale_price) < Number(min) ? v.wholesale_price : min;
        }, null)
      : null;

    res.json({ 
      success: true, 
      data: {
        ...product,
        has_variants: hasVariants,
        // Strict rule:
        // IF product has variants -> use variant prices only
        // ELSE -> use product prices
        retail_price: hasVariants ? minVariantRetailPrice : product.retail_price,
        wholesale_price: hasVariants ? minVariantWholesalePrice : product.wholesale_price,
        image: sanitizeImagePath(product.image),
        is_low_stock: Number(product.stock_quantity || 0) <= Number(product.low_threshold || 0),
        variants: normalizedVariants
      }
    });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch product' });
  }
};

/**
 * CREATE product with image upload
 */
const createProduct = async (req, res) => {
  try {
    const { 
      name, supplier_id, category_id, cost_price, retail_price, wholesale_price,
      stock_quantity, low_threshold, retail_max_quantity, wholesale_max_quantity, branch_id,
      barcode, description, expiry_date, sales_type, status, barcode_enabled
    } = req.body;
    const userId = req.user?.users_id || 1;
    const normalizedStatus = normalizeStatus(status, 'draft');
    const barcodeEnabled = barcode_enabled !== undefined
      ? normalizeBoolean(barcode_enabled)
      : !!normalizeNullableString(barcode);
    const normalizedBarcode = normalizeBarcodeValue(barcode, barcodeEnabled);

    // Validate including sales_type
    const validation = validateProductData({
      name,
      supplier_id,
      category_id,
      cost_price,
      retail_price,
      wholesale_price,
      sales_type,
      status: normalizedStatus,
    });
    if (!validation.valid) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
    }

    const isDuplicate = await checkDuplicateName(name);
    if (isDuplicate) {
      return res.status(409).json({ success: false, message: 'A product with this name already exists' });
    }

    if (normalizedBarcode) {
      const barcodeExists = await checkDuplicateBarcode(normalizedBarcode);
      if (barcodeExists) {
        return res.status(409).json({ success: false, message: 'This barcode is already used by another product or variant' });
      }
    }

    // Get image path if uploaded
    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

    const productsSupport = await getProductsColumnSupport();
    const productData = {
      name: name.trim(),
      supplier_id: supplier_id || null,
      category_id: category_id || null,
      cost_price: cost_price || 0,
      // Only set prices if provided, otherwise null (for retail-only or wholesale-only)
      retail_price: retail_price || null,
      wholesale_price: wholesale_price || null,
      sales_type: sales_type || 'both',
      status: productsSupport.hasStatus ? normalizedStatus : undefined,
      barcode_enabled: productsSupport.hasBarcodeEnabled ? (barcodeEnabled ? 1 : 0) : undefined,
      image: imagePath,
      barcode: normalizedBarcode,
      description: description || null,
      expiry_date: expiry_date || null,
      created_by: userId,
      updated_at: new Date()
    };

    if (productsSupport.hasArchivedAt && normalizedStatus === 'archived') {
      productData.archived_at = new Date();
    }
    if (productsSupport.hasArchivedBy && normalizedStatus === 'archived') {
      productData.archived_by = userId;
    }
    if (productsSupport.hasStatusChangedAt) {
      productData.status_changed_at = new Date();
    }
    if (productsSupport.hasStatusChangedBy) {
      productData.status_changed_by = userId;
    }

    // Get max product_id and add 1 for MySQL without AUTO_INCREMENT
    const maxResult = await db('products').max('product_id as maxId').first();
    const nextId = (maxResult.maxId || 0) + 1;
    productData.product_id = nextId;

    const safeProductData = await filterPayloadByColumns('products', productData);
    await db('products').insert(safeProductData);

    // Keep stock creation for backward compatibility with the current UI.
    // The next UI step will move opening stock fully into Receive Stock.
    if (stock_quantity !== undefined || low_threshold !== undefined || retail_max_quantity !== undefined || wholesale_max_quantity !== undefined) {
      await db('product_stock').insert({
        product_id: nextId,
        branch_id: branch_id || 1,
        stock_quantity: stock_quantity || 0,
        low_threshold: low_threshold || 0,
        retail_max_quantity: retail_max_quantity || 0,
        wholesale_max_quantity: wholesale_max_quantity || 0,
        updated_at: db.fn.now()
      });
    }

    const product = await db('products')
      .select(
        'products.*',
        'product_stock.stock_id',
        'product_stock.variant_id',
        'product_stock.stock_quantity',
        'product_stock.low_threshold',
        'product_stock.retail_max_quantity',
        'product_stock.wholesale_max_quantity',
        'product_stock.branch_id'
      )
      .leftJoin('product_stock', 'products.product_id', 'product_stock.product_id')
      .where('products.product_id', nextId)
      .first();

    console.log(`Product created: ${product.name} (ID: ${nextId})`);

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product
    });
  } catch (error) {
    console.error('Create product error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A product with this information already exists' });
    }
    res.status(500).json({ success: false, message: 'Failed to create product' });
  }
};

/**
 * UPDATE product
 */
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      name, supplier_id, category_id, cost_price, retail_price, wholesale_price,
      stock_quantity, low_threshold, retail_max_quantity, wholesale_max_quantity, branch_id,
      barcode, description, expiry_date, sales_type, variant_id, status, barcode_enabled
    } = req.body;
    const userId = req.user?.users_id || 1;

    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    const existing = await db('products').where('product_id', id).first();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const normalizedStatus = status !== undefined
      ? normalizeStatus(status, existing.status || 'draft')
      : (existing.status || 'draft');
    const barcodeEnabled = barcode_enabled !== undefined
      ? normalizeBoolean(barcode_enabled)
      : (barcode !== undefined ? !!normalizeNullableString(barcode) : Boolean(existing.barcode_enabled));
    const normalizedBarcode = barcode !== undefined
      ? normalizeBarcodeValue(barcode, barcodeEnabled)
      : normalizeBarcodeValue(existing.barcode, barcodeEnabled);
    const productsSupport = await getProductsColumnSupport();

    const updateData = { 
      name: name || existing.name, 
      supplier_id, 
      category_id, 
      cost_price, 
      retail_price, 
      wholesale_price,
      sales_type,
      status: normalizedStatus
    };
    const validation = validateProductData(updateData, true);
    if (!validation.valid) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
    }

    if (name && name.trim() !== existing.name) {
      const isDuplicate = await checkDuplicateName(name, id);
      if (isDuplicate) {
        return res.status(409).json({ success: false, message: 'A product with this name already exists' });
      }
    }

    if (normalizedBarcode) {
      const barcodeExists = await checkDuplicateBarcode(normalizedBarcode, { excludeProductId: id });
      if (barcodeExists) {
        return res.status(409).json({ success: false, message: 'This barcode is already used by another product or variant' });
      }
    }

    // Handle image update
    let imagePath = existing.image;
    if (req.file) {
      imagePath = `/uploads/${req.file.filename}`;
    }

    const productData = {
      name: name ? name.trim() : existing.name,
      supplier_id: supplier_id !== undefined ? (supplier_id || null) : existing.supplier_id,
      category_id: category_id !== undefined ? (category_id || null) : existing.category_id,
      cost_price: cost_price !== undefined ? cost_price : existing.cost_price,
      retail_price: retail_price !== undefined ? (retail_price || null) : existing.retail_price,
      wholesale_price: wholesale_price !== undefined ? (wholesale_price || null) : existing.wholesale_price,
      sales_type: sales_type !== undefined ? sales_type : existing.sales_type,
      status: productsSupport.hasStatus ? normalizedStatus : undefined,
      barcode_enabled: productsSupport.hasBarcodeEnabled ? (barcodeEnabled ? 1 : 0) : undefined,
      image: imagePath,
      barcode: normalizedBarcode,
      description: description !== undefined ? (description || null) : existing.description,
      expiry_date: expiry_date !== undefined ? (expiry_date || null) : existing.expiry_date,
      updated_by: userId,
      updated_at: db.fn.now()
    };

    if ((existing.status || 'draft') !== normalizedStatus) {
      if (productsSupport.hasStatusChangedAt) productData.status_changed_at = db.fn.now();
      if (productsSupport.hasStatusChangedBy) productData.status_changed_by = userId;
      if (normalizedStatus === 'archived') {
        if (productsSupport.hasArchivedAt) productData.archived_at = db.fn.now();
        if (productsSupport.hasArchivedBy) productData.archived_by = userId;
      } else {
        if (productsSupport.hasArchivedAt) productData.archived_at = null;
        if (productsSupport.hasArchivedBy) productData.archived_by = null;
      }
    }

    const safeProductData = await filterPayloadByColumns('products', productData);
    await db('products').where('product_id', id).update(safeProductData);

    // Update stock (now with variant_id support)
    if (stock_quantity !== undefined || low_threshold !== undefined || retail_max_quantity !== undefined || wholesale_max_quantity !== undefined) {
      // Try to find existing stock with same product_id and variant_id
      const stockQuery = db('product_stock').where('product_id', id);
      if (variant_id) {
        stockQuery.where('variant_id', variant_id);
      } else {
        stockQuery.whereNull('variant_id');
      }
      const existingStock = await stockQuery.first();
      
      if (existingStock) {
        await db('product_stock').where('stock_id', existingStock.stock_id).update({
          stock_quantity: stock_quantity !== undefined ? stock_quantity : existingStock.stock_quantity,
          low_threshold: low_threshold !== undefined ? low_threshold : existingStock.low_threshold,
          retail_max_quantity: retail_max_quantity !== undefined ? retail_max_quantity : existingStock.retail_max_quantity,
          wholesale_max_quantity: wholesale_max_quantity !== undefined ? wholesale_max_quantity : existingStock.wholesale_max_quantity,
          branch_id: branch_id || existingStock.branch_id,
          variant_id: variant_id || null,
          updated_at: db.fn.now()
        });
      } else {
        await db('product_stock').insert({
          product_id: id,
          branch_id: branch_id || 1,
          variant_id: variant_id || null,
          stock_quantity: stock_quantity || 0,
          low_threshold: low_threshold || 0,
          retail_max_quantity: retail_max_quantity || 0,
          wholesale_max_quantity: wholesale_max_quantity || 0,
          updated_at: db.fn.now()
        });
      }
    }

    const product = await db('products')
      .select(
        'products.*',
        'product_stock.stock_id',
        'product_stock.variant_id',
        'product_stock.stock_quantity',
        'product_stock.low_threshold',
        'product_stock.retail_max_quantity',
        'product_stock.wholesale_max_quantity',
        'product_stock.branch_id'
      )
      .leftJoin('product_stock', 'products.product_id', 'product_stock.product_id')
      .where('products.product_id', id)
      .first();

    res.json({ success: true, message: 'Product updated successfully', data: product });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ success: false, message: 'Failed to update product' });
  }
};

/**
 * DELETE product
 */
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.users_id || 1;
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    const existing = await db('products').where('product_id', id).first();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const hasHistory = await productHasBusinessHistory(id);
    if (hasHistory) {
      await archiveProductRecord(id, userId);
      return res.json({
        success: true,
        message: 'Product has business history, so it was archived instead of deleted',
      });
    }

    await db.transaction(async (trx) => {
      const variantIds = await trx('product_variants')
        .where('product_id', id)
        .pluck('variant_id');

      if (variantIds.length > 0) {
        await trx('product_variant_attributes').whereIn('variant_id', variantIds).del();
      }

      await trx('product_stock').where('product_id', id).del();
      await trx('product_variants').where('product_id', id).del();
      await trx('products').where('product_id', id).del();
    });
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete product because it is referenced by other records (e.g. sales history).',
      });
    }
    res.status(500).json({ success: false, message: 'Failed to delete product' });
  }
};

const archiveProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.users_id || 1;

    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    const existing = await db('products').where('product_id', id).first();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    await archiveProductRecord(id, userId);
    res.json({ success: true, message: 'Product archived successfully' });
  } catch (error) {
    console.error('Archive product error:', error);
    res.status(500).json({ success: false, message: 'Failed to archive product' });
  }
};

/**
 * Search products
 */
const searchProducts = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.json({ success: true, data: [] });
    }

    const searchTerm = `%${q}%`;
    const products = await db('products')
      .where('name', 'like', searchTerm)
      .select('product_id', 'name', 'cost_price', 'retail_price', 'wholesale_price', 'image')
      .limit(20);

    res.json({ success: true, data: products });
  } catch (error) {
    console.error('Search products error:', error);
    res.status(500).json({ success: false, message: 'Failed to search products' });
  }
};

/**
 * GET categories
 */
const getCategories = async (req, res) => {
  try {
    const categories = await db('categories').orderBy('name', 'asc');
    res.json({ success: true, data: categories });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch categories' });
  }
};

/**
 * CREATE category
 */
const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const existing = await db('categories').where('name', name.trim()).first();
    if (existing) {
      return res.status(409).json({ success: false, message: 'Category already exists' });
    }

    const [categoryId] = await db('categories').insert({
      name: name.trim(),
      description: description?.trim() || null,
      created_at: db.fn.now(),
      updated_at: db.fn.now()
    });

    const category = await db('categories').where('category_id', categoryId).first();
    res.status(201).json({ success: true, message: 'Category created', data: category });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ success: false, message: 'Failed to create category' });
  }
};

/**
 * CREATE product with multiple variants at once
 * This allows adding all variants (e.g., 10mm, 16mm, 20mm) in ONE request
 */
const createProductWithVariants = async (req, res) => {
  const trx = await db.transaction();
  try {
    let { 
      name, supplier_id, category_id, cost_price, retail_price, wholesale_price,
      sales_type, barcode, description, expiry_date, image, status, barcode_enabled,
      variants
    } = req.body;
    const userId = req.user?.users_id || 1;
    const normalizedStatus = normalizeStatus(status, 'draft');
    const barcodeEnabled = barcode_enabled !== undefined
      ? normalizeBoolean(barcode_enabled)
      : !!normalizeNullableString(barcode);
    const normalizedProductBarcode = normalizeBarcodeValue(barcode, barcodeEnabled);

    // Parse variants if it's a string (from FormData)
    if (typeof variants === 'string') {
      try {
        variants = JSON.parse(variants);
      } catch (e) {
        console.error('Error parsing variants:', e);
        return res.status(400).json({ success: false, message: 'Invalid variants data format' });
      }
    }

    // Get image path if file was uploaded via Multer
    const uploadedProductImage = req.files?.image?.[0];
    const uploadedVariantImages = [
      ...(req.files?.variant_images || []),
      ...(req.files?.['variant_images[]'] || []),
    ];
    const imagePath = uploadedProductImage
      ? `/uploads/${uploadedProductImage.filename}`
      : sanitizeImagePath(image);

    console.log("Request body:", { name, supplier_id, category_id, variants: variants?.length });

    // Validate product data
    const validation = validateProductData({
      name,
      supplier_id,
      category_id,
      cost_price,
      retail_price,
      wholesale_price,
      sales_type,
      status: normalizedStatus,
    });
    if (!validation.valid) {
      console.log("Validation failed:", validation.errors);
      return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
    }

    // Check for duplicate name (using transaction)
    const existingProduct = await trx('products').where('name', 'like', name.trim()).first();
    if (existingProduct) {
      await trx.rollback();
      return res.status(409).json({ success: false, message: 'A product with this name already exists' });
    }

    if (normalizedProductBarcode) {
      const barcodeExists = await checkDuplicateBarcode(normalizedProductBarcode);
      if (barcodeExists) {
        await trx.rollback();
        return res.status(409).json({ success: false, message: 'This barcode is already used by another product or variant' });
      }
    }

    // Validate variants array
    if (!variants || !Array.isArray(variants) || variants.length === 0) {
      await trx.rollback();
      return res.status(400).json({ success: false, message: 'At least one variant is required' });
    }

    if (variants.some((v) => isBase64DataImage(v?.image))) {
      await trx.rollback();
      return res.status(400).json({
        success: false,
        message: 'Base64 images are not allowed. Upload files using multipart/form-data.',
      });
    }

    const signatureCheck = hasDuplicateVariantSignatures(variants);
    if (signatureCheck.missingSignature) {
      await trx.rollback();
      return res.status(400).json({
        success: false,
        message: 'Each variant must include at least one attribute combination.',
      });
    }
    if (signatureCheck.hasDuplicate) {
      await trx.rollback();
      return res.status(409).json({
        success: false,
        message: 'Duplicate variant combinations are not allowed for the same product.',
      });
    }

    // Variant image is required for each variant.
    // Rules:
    // 1) has_new_image=true  -> corresponding upload file must exist
    // 2) has_new_image=false -> variant.image must already exist (path/url)
    // 3) otherwise -> reject
    let requiredUploadCount = 0;
    for (const variant of variants) {
      const hasNewImage = normalizeBoolean(variant?.has_new_image);
      const hasExistingImage = hasUsableImageValue(variant?.image);
      if (hasNewImage) {
        requiredUploadCount += 1;
      } else if (!hasExistingImage) {
        await trx.rollback();
        return res.status(400).json({
          success: false,
          message: 'Each variant must have an image.',
        });
      }
    }
    if (uploadedVariantImages.length < requiredUploadCount) {
      await trx.rollback();
      return res.status(400).json({
        success: false,
        message: 'Each variant must have an image.',
      });
    }

    console.log("Inserting product into database...");
    const hasVariantExpiryDate = await db.schema.hasColumn('product_variants', 'expiry_date');
    const productsSupport = await getProductsColumnSupport();
    
    // Insert product using transaction
    const productInsertPayload = {
      name: name.trim(),
      supplier_id: supplier_id || null,
      category_id: category_id || null,
      cost_price: cost_price || 0,
      retail_price: retail_price || null,
      wholesale_price: wholesale_price || null,
      sales_type: sales_type || 'both',
      status: productsSupport.hasStatus ? normalizedStatus : undefined,
      barcode_enabled: productsSupport.hasBarcodeEnabled ? (barcodeEnabled ? 1 : 0) : undefined,
      image: imagePath,
      barcode: normalizedProductBarcode,
      description: description || null,
      expiry_date: expiry_date || null,
      created_by: userId,
      updated_by: userId,
      status_changed_at: productsSupport.hasStatusChangedAt ? db.fn.now() : undefined,
      status_changed_by: productsSupport.hasStatusChangedBy ? userId : undefined,
      archived_at: productsSupport.hasArchivedAt ? (normalizedStatus === 'archived' ? db.fn.now() : null) : undefined,
      archived_by: productsSupport.hasArchivedBy ? (normalizedStatus === 'archived' ? userId : null) : undefined,
    };
    const safeProductInsertPayload = await filterPayloadByColumns('products', productInsertPayload);
    const [productId] = await trx('products').insert(safeProductInsertPayload);

    console.log("Product created with ID:", productId);

    // Create variants within the same transaction
    const createdVariants = [];
    const usedSkus = new Set();
    let variantUploadIndex = 0;
    for (let variantIndex = 0; variantIndex < variants.length; variantIndex += 1) {
      const variant = variants[variantIndex];
      const { 
        sku, barcode: variantBarcode, cost_price: variantCostPrice, 
        retail_price: variantRetailPrice, wholesale_price: variantWholesalePrice,
        image: variantImage, description: variantDescription,
        expiry_date: variantExpiryDate,
        low_threshold, retail_max_quantity, wholesale_max_quantity, stock_quantity, branch_id,
        attributes
      } = variant;
      const variantSignature = buildVariantSignature(attributes);
      const normalizedVariantBarcode = normalizeBarcodeValue(variantBarcode, barcodeEnabled);

      const hasNewImage = normalizeBoolean(variant.has_new_image);
      let persistedVariantImage = sanitizeImagePath(variantImage);
      if (hasNewImage) {
        const uploadedFile = uploadedVariantImages[variantUploadIndex];
        if (!uploadedFile) {
          await trx.rollback();
          return res.status(400).json({
            success: false,
            message: `Missing uploaded file for variant SKU: ${sku || 'unknown'}`,
          });
        }
        persistedVariantImage = `/uploads/${uploadedFile.filename}`;
        variantUploadIndex += 1;
      }
      const finalSku = await ensureUniqueSku(
        trx,
        sku,
        `${name}-${variantIndex + 1}-${Date.now()}`,
        usedSkus
      );

      if (normalizedVariantBarcode) {
        const barcodeExists = await checkDuplicateBarcode(normalizedVariantBarcode);
        if (barcodeExists) {
          await trx.rollback();
          return res.status(409).json({
            success: false,
            message: `Barcode ${normalizedVariantBarcode} is already used by another product or variant`,
          });
        }
      }

      // Insert variant using transaction
      const variantInsertData = {
        product_id: productId,
        sku: finalSku,
        barcode: normalizedVariantBarcode,
        cost_price: variantCostPrice || cost_price || 0,
        retail_price: variantRetailPrice || retail_price || null,
        wholesale_price: variantWholesalePrice || wholesale_price || null,
        image: persistedVariantImage,
        description: variantDescription || null,
        variant_signature: variantSignature,
        low_threshold: low_threshold || 0,
        retail_max_quantity: retail_max_quantity || 0,
        wholesale_max_quantity: wholesale_max_quantity || 0,
        stock_quantity: stock_quantity || 0,
        branch_id: branch_id || null,
        is_active: 1
      };
      if (hasVariantExpiryDate) {
        variantInsertData.expiry_date = variantExpiryDate || null;
      }

      const [variantId] = await trx('product_variants').insert(variantInsertData);

      // Link variant to attribute values (optional - only if table exists)
      if (attributes && Array.isArray(attributes)) {
        try {
          for (const attr of attributes) {
            await trx('product_variant_attributes').insert({
              variant_id: variantId,
              attribute_id: attr.attribute_id,
              value_id: attr.value_id || null,
              custom_value: attr.custom_value || null
            });
          }
        } catch (err) {
          console.log('Warning: Could not insert variant attributes (table may not exist):', err.message);
        }
      }

      createdVariants.push({ variant_id: variantId, sku: finalSku });
    }

    // Commit the transaction
    await trx.commit();

    console.log(`Product created with variants: ${name} (ID: ${productId}), Variants: ${createdVariants.length}`);

    res.status(201).json({
      success: true,
      message: 'Product with variants created successfully',
      data: {
        product_id: productId,
        name,
        variants_created: createdVariants.length,
        variants: createdVariants
      }
    });

  } catch (error) {
    // Rollback on any error
    await trx.rollback();
    console.error('Create product with variants error:', error);
    
    let errorMessage = 'Failed to create product with variants';
    let statusCode = 500;
    
    if (error.code === 'ER_DUP_ENTRY') {
      errorMessage = 'A product or variant with this information already exists';
      statusCode = 409;
    } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      errorMessage = 'Invalid reference: The selected supplier or category does not exist';
      statusCode = 400;
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    res.status(statusCode).json({ success: false, message: errorMessage, error: error.message });
  }
};

/**
 * UPDATE product with multiple variants
 */
const updateProductWithVariants = async (req, res) => {
  try {
    const { id } = req.params;
    let { 
      name, supplier_id, category_id, cost_price, retail_price, wholesale_price,
      sales_type, barcode, description, expiry_date, image, status, barcode_enabled,
      variants
    } = req.body;
    const userId = req.user?.users_id || 1;

    // Parse variants if it's a string (from FormData)
    if (typeof variants === 'string') {
      try {
        variants = JSON.parse(variants);
      } catch (e) {
        console.error('Error parsing variants:', e);
        return res.status(400).json({ success: false, message: 'Invalid variants data format' });
      }
    }

    // Validate product ID
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({ success: false, message: 'Invalid product ID' });
    }

    // Check if product exists
    const existingProduct = await db('products').where('product_id', id).first();
    if (!existingProduct) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    const normalizedStatus = status !== undefined
      ? normalizeStatus(status, existingProduct.status || 'draft')
      : (existingProduct.status || 'draft');
    const barcodeEnabled = barcode_enabled !== undefined
      ? normalizeBoolean(barcode_enabled)
      : (barcode !== undefined ? !!normalizeNullableString(barcode) : Boolean(existingProduct.barcode_enabled));
    const normalizedProductBarcode = barcode !== undefined
      ? normalizeBarcodeValue(barcode, barcodeEnabled)
      : normalizeBarcodeValue(existingProduct.barcode, barcodeEnabled);
    const productsSupport = await getProductsColumnSupport();

    // Get image path if file was uploaded via Multer
    const uploadedProductImage = req.files?.image?.[0];
    const uploadedVariantImages = [
      ...(req.files?.variant_images || []),
      ...(req.files?.['variant_images[]'] || []),
    ];
    const imagePath = uploadedProductImage
      ? `/uploads/${uploadedProductImage.filename}`
      : (sanitizeImagePath(image) || existingProduct.image);

    const validation = validateProductData({
      name: name ? name.trim() : existingProduct.name,
      supplier_id: supplier_id !== undefined ? supplier_id : existingProduct.supplier_id,
      category_id: category_id !== undefined ? category_id : existingProduct.category_id,
      cost_price: cost_price !== undefined ? cost_price : existingProduct.cost_price,
      retail_price: retail_price !== undefined ? retail_price : existingProduct.retail_price,
      wholesale_price: wholesale_price !== undefined ? wholesale_price : existingProduct.wholesale_price,
      sales_type: sales_type || existingProduct.sales_type,
      status: normalizedStatus,
    }, true);
    if (!validation.valid) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors: validation.errors });
    }

    if (name && name.trim() !== existingProduct.name) {
      const duplicateName = await checkDuplicateName(name, id);
      if (duplicateName) {
        return res.status(409).json({ success: false, message: 'A product with this name already exists' });
      }
    }

    if (normalizedProductBarcode) {
      const barcodeExists = await checkDuplicateBarcode(normalizedProductBarcode, { excludeProductId: id });
      if (barcodeExists) {
        return res.status(409).json({ success: false, message: 'This barcode is already used by another product or variant' });
      }
    }

    // Update product
    const updatePayload = {
      name: name ? name.trim() : existingProduct.name,
      supplier_id: supplier_id !== undefined ? (supplier_id || null) : existingProduct.supplier_id,
      category_id: category_id !== undefined ? (category_id || null) : existingProduct.category_id,
      cost_price: cost_price !== undefined ? cost_price : existingProduct.cost_price,
      retail_price: retail_price !== undefined ? (retail_price || null) : existingProduct.retail_price,
      wholesale_price: wholesale_price !== undefined ? (wholesale_price || null) : existingProduct.wholesale_price,
      sales_type: sales_type || existingProduct.sales_type,
      status: productsSupport.hasStatus ? normalizedStatus : undefined,
      barcode_enabled: productsSupport.hasBarcodeEnabled ? (barcodeEnabled ? 1 : 0) : undefined,
      image: imagePath,
      barcode: normalizedProductBarcode,
      description: description !== undefined ? (description || null) : existingProduct.description,
      expiry_date: expiry_date !== undefined ? (expiry_date || null) : existingProduct.expiry_date,
      status_changed_at: productsSupport.hasStatusChangedAt
        ? (normalizedStatus !== (existingProduct.status || 'draft') ? db.fn.now() : existingProduct.status_changed_at)
        : undefined,
      status_changed_by: productsSupport.hasStatusChangedBy
        ? (normalizedStatus !== (existingProduct.status || 'draft') ? userId : existingProduct.status_changed_by)
        : undefined,
      archived_at: productsSupport.hasArchivedAt ? (normalizedStatus === 'archived' ? db.fn.now() : null) : undefined,
      archived_by: productsSupport.hasArchivedBy ? (normalizedStatus === 'archived' ? userId : null) : undefined,
      updated_by: userId,
      updated_at: db.fn.now()
    };
    const safeUpdatePayload = await filterPayloadByColumns('products', updatePayload);
    await db('products').where('product_id', id).update(safeUpdatePayload);

    const hasVariantExpiryDate = await db.schema.hasColumn('product_variants', 'expiry_date');

    // If variants are provided, update them
    if (variants && Array.isArray(variants)) {
      if (variants.some((v) => isBase64DataImage(v?.image))) {
        return res.status(400).json({
          success: false,
          message: 'Base64 images are not allowed. Upload files using multipart/form-data.',
        });
      }

      const signatureCheck = hasDuplicateVariantSignatures(variants);
      if (signatureCheck.missingSignature) {
        return res.status(400).json({
          success: false,
          message: 'Each variant must include at least one attribute combination.',
        });
      }
      if (signatureCheck.hasDuplicate) {
        return res.status(409).json({
          success: false,
          message: 'Duplicate variant combinations are not allowed for the same product.',
        });
      }

      // Variant image is required for each variant.
      let requiredUploadCount = 0;
      for (const variant of variants) {
        const hasNewImage = normalizeBoolean(variant?.has_new_image);
        const hasExistingImage = hasUsableImageValue(variant?.image);
        if (hasNewImage) {
          requiredUploadCount += 1;
        } else if (!hasExistingImage) {
          return res.status(400).json({
            success: false,
            message: 'Each variant must have an image.',
          });
        }
      }
      if (uploadedVariantImages.length < requiredUploadCount) {
        return res.status(400).json({
          success: false,
          message: 'Each variant must have an image.',
        });
      }

      // Get existing variants for this product
      const existingVariants = await db('product_variants')
        .where('product_id', id)
        .select('variant_id');
      
      const existingVariantIds = existingVariants.map(v => v.variant_id);
      const newVariantIds = variants.filter(v => v.variant_id).map(v => v.variant_id);
      
      // Delete variants that are no longer in the list
      const toDelete = existingVariantIds.filter(vid => !newVariantIds.includes(vid));
      if (toDelete.length > 0) {
        await db('product_variant_attributes').whereIn('variant_id', toDelete).del();
        await db('product_variants').whereIn('variant_id', toDelete).del();
      }

      // Update or create variants
      let variantUploadIndex = 0;
      const usedSkus = new Set();
      for (const variant of variants) {
        const { 
          variant_id, sku, barcode: variantBarcode, cost_price: variantCostPrice, 
          retail_price: variantRetailPrice, wholesale_price: variantWholesalePrice,
          image: variantImage, description: variantDescription,
          expiry_date: variantExpiryDate,
          low_threshold, retail_max_quantity, wholesale_max_quantity, stock_quantity, branch_id,
          attributes
        } = variant;
        const variantSignature = buildVariantSignature(attributes);
        const normalizedVariantBarcode = normalizeBarcodeValue(variantBarcode, barcodeEnabled);

        const hasNewImage = normalizeBoolean(variant.has_new_image);
        let persistedVariantImage = sanitizeImagePath(variantImage);
        if (hasNewImage) {
          const uploadedFile = uploadedVariantImages[variantUploadIndex];
          if (!uploadedFile) {
            return res.status(400).json({
              success: false,
              message: `Missing uploaded file for variant SKU: ${sku || 'unknown'}`,
            });
          }
          persistedVariantImage = `/uploads/${uploadedFile.filename}`;
          variantUploadIndex += 1;
        }

        if (variant_id) {
          const existingVariant = await db('product_variants').where('variant_id', variant_id).first();
          if (normalizedVariantBarcode) {
            const barcodeExists = await checkDuplicateBarcode(normalizedVariantBarcode, {
              excludeProductId: id,
              excludeVariantId: variant_id,
            });
            if (barcodeExists) {
              return res.status(409).json({
                success: false,
                message: `Barcode ${normalizedVariantBarcode} is already used by another product or variant`,
              });
            }
          }
          const finalSku = await ensureUniqueSku(
            db,
            sku || existingVariant?.sku,
            `${name || existingProduct.name}-${variant_id}-${Date.now()}`,
            usedSkus,
            variant_id
          );
          // Update existing variant
          const variantUpdateData = {
            sku: finalSku,
            barcode: normalizedVariantBarcode,
            cost_price: variantCostPrice || 0,
            retail_price: variantRetailPrice || null,
            wholesale_price: variantWholesalePrice || null,
            image: persistedVariantImage || existingVariant?.image || null,
            description: variantDescription || null,
            variant_signature: variantSignature,
            low_threshold: low_threshold || 0,
            retail_max_quantity: retail_max_quantity || 0,
            wholesale_max_quantity: wholesale_max_quantity || 0,
            stock_quantity: stock_quantity || 0,
            branch_id: branch_id || null
          };
          if (hasVariantExpiryDate) {
            variantUpdateData.expiry_date = variantExpiryDate || null;
          }
          await db('product_variants').where('variant_id', variant_id).update(variantUpdateData);

          // Update variant attributes - delete old and insert new (optional)
          if (attributes && Array.isArray(attributes)) {
            try {
              await db('product_variant_attributes').where('variant_id', variant_id).del();
              for (const attr of attributes) {
                await db('product_variant_attributes').insert({
                  variant_id: variant_id,
                  attribute_id: attr.attribute_id,
                  value_id: attr.value_id || null,
                  custom_value: attr.custom_value || null
                });
              }
            } catch (err) {
              console.log('Warning: Could not update variant attributes (table may not exist):', err.message);
            }
          }
        } else {
          if (normalizedVariantBarcode) {
            const barcodeExists = await checkDuplicateBarcode(normalizedVariantBarcode, { excludeProductId: id });
            if (barcodeExists) {
              return res.status(409).json({
                success: false,
                message: `Barcode ${normalizedVariantBarcode} is already used by another product or variant`,
              });
            }
          }
          const finalSku = await ensureUniqueSku(
            db,
            sku,
            `${name || existingProduct.name}-${Date.now()}`,
            usedSkus
          );
          // Create new variant
          const newVariantData = {
            product_id: parseInt(id),
            sku: finalSku,
            barcode: normalizedVariantBarcode,
            cost_price: variantCostPrice || 0,
            retail_price: variantRetailPrice || null,
            wholesale_price: variantWholesalePrice || null,
            image: persistedVariantImage,
            description: variantDescription || null,
            variant_signature: variantSignature,
            low_threshold: low_threshold || 0,
            retail_max_quantity: retail_max_quantity || 0,
            wholesale_max_quantity: wholesale_max_quantity || 0,
            stock_quantity: stock_quantity || 0,
            branch_id: branch_id || null,
            is_active: 1
          };
          if (hasVariantExpiryDate) {
            newVariantData.expiry_date = variantExpiryDate || null;
          }
          const [newVariantId] = await db('product_variants').insert(newVariantData);

          // Insert variant attributes (optional)
          if (attributes && Array.isArray(attributes)) {
            try {
              for (const attr of attributes) {
                await db('product_variant_attributes').insert({
                  variant_id: newVariantId,
                  attribute_id: attr.attribute_id,
                  value_id: attr.value_id || null,
                  custom_value: attr.custom_value || null
                });
              }
            } catch (err) {
              console.log('Warning: Could not insert variant attributes (table may not exist):', err.message);
            }
          }
        }
      }
    }

    console.log(`Product updated with variants: ${name || existingProduct.name} (ID: ${id})`);

    res.json({
      success: true,
      message: 'Product with variants updated successfully',
      data: {
        product_id: parseInt(id),
        name: name || existingProduct.name
      }
    });

  } catch (error) {
    console.error('Update product with variants error:', error);
    
    let errorMessage = 'Failed to update product with variants';
    let statusCode = 500;
    
    if (error.code === 'ER_DUP_ENTRY') {
      errorMessage = 'A product or variant with this information already exists';
      statusCode = 409;
    } else if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      errorMessage = 'Invalid reference: The selected supplier or category does not exist';
      statusCode = 400;
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    res.status(statusCode).json({ success: false, message: errorMessage, error: error.message });
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  createProductWithVariants,
  updateProduct,
  updateProductWithVariants,
  archiveProduct,
  deleteProduct,
  searchProducts,
  getCategories,
  createCategory
};
