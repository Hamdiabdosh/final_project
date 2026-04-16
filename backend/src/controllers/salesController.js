const db = require('../config/database');

// Default settings
const DEFAULT_DISCOUNT_PERCENTAGE = 10; // 10%
const TAX_PERCENTAGE = 15; // 15%

const resolveSaleItemsTable = async (knexLike) => {
  // Check which table exists: sales_items (plural) or sale_items (singular)
  const hasSalesItems = await knexLike.schema.hasTable('sales_items');
  const hasSaleItems = await knexLike.schema.hasTable('sale_items');
  
  // Prefer sale_items (singular) as that's what the user confirmed exists
  if (hasSaleItems) return 'sale_items';
  if (hasSalesItems) return 'sales_items';
  
  // Default to sales_items if neither exists (will fail later anyway)
  return 'sales_items';
};

/**
 * Creates a new sale with items
 * Handles: variant_id, tax calculation, discount calculation, discount approval workflow
 */
const createSale = async (req, res) => {
  console.log('createSale invoked');
  const { 
    items, 
    paymentMethod,
    payment_method, // Accept both camelCase and snake_case
    discountPercentage = DEFAULT_DISCOUNT_PERCENTAGE,
    branchId = 1,
    discountStatus = 'none',
    customer_id = null,
    // Customer type for Tax Invoice
    customerType = 'walkin',
    customerName = null,
    customerTIN = null
  } = req.body;
  
  // Use whichever format was sent
  const rawPaymentMethod = paymentMethod || payment_method;
  const paymentMethodMap = {
    cash: 'cash',
    'bank transfer': 'bank_transfer',
    bank_transfer: 'bank_transfer',
    'mobile agent': 'mobile_agent',
    mobile_agent: 'mobile_agent'
  };
  const finalPaymentMethod = rawPaymentMethod
    ? paymentMethodMap[String(rawPaymentMethod).trim().toLowerCase()]
    : null;
  
  console.log('Sale request:', { customerType, customerName, customerTIN, paymentMethod: finalPaymentMethod });
  
  const userId = req.user.id; // From auth middleware

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'Sale items are required.' });
  }

  if (!finalPaymentMethod) {
    return res.status(400).json({ message: 'Valid payment method is required.' });
  }

  let trx = null;

  try {
    trx = await db.transaction();
    const salesColumnInfo = await trx('sales').columnInfo();
    const salesColumns = new Set(Object.keys(salesColumnInfo));
    const saleItemsTable = await resolveSaleItemsTable(trx);
    const saleItemsColumnInfo = await trx(saleItemsTable).columnInfo();
    const saleItemsColumns = new Set(Object.keys(saleItemsColumnInfo));

    // Normalize item payload from both old and new frontend key styles.
    const normalizedItems = items.map((item) => ({
      productId: item.productId ?? item.product_id,
      variantId: item.variantId ?? item.variant_id ?? null,
      qty: Number(item.qty ?? item.quantity ?? 0),
      unitPrice: Number(item.unitPrice ?? item.unit_price ?? 0),
      productName: item.productName || null,
      variantName: item.variantName || null,
    }));

    const hasInvalidItems = normalizedItems.some(
      (item) => !item.productId || !Number.isFinite(item.qty) || item.qty <= 0 || !Number.isFinite(item.unitPrice) || item.unitPrice < 0
    );
    if (hasInvalidItems) {
      return res.status(400).json({ message: 'Each sale item must include product_id/productId, quantity/qty, and unit_price/unitPrice.' });
    }

    // Stock validation before creating the sale (prevents negative inventory)
    const variantIdsForStock = [...new Set(normalizedItems.map(i => i.variantId).filter(Boolean))];
    const simpleProductIdsForStock = [...new Set(normalizedItems.filter(i => !i.variantId).map(i => i.productId).filter(Boolean))];

    const variantStockMap = {};
    if (variantIdsForStock.length > 0) {
      const variantStocks = await trx('product_variants')
        .whereIn('variant_id', variantIdsForStock)
        .forUpdate()
        .select('variant_id', 'stock_quantity');
      variantStocks.forEach(v => { variantStockMap[v.variant_id] = Number(v.stock_quantity || 0); });
    }

    const productStockMap = {};
    if (simpleProductIdsForStock.length > 0) {
      const productStocks = await trx('product_stock')
        .whereIn('product_id', simpleProductIdsForStock)
        .andWhere('branch_id', branchId)
        .forUpdate()
        .select('product_id', 'stock_quantity');
      productStocks.forEach(p => { productStockMap[p.product_id] = Number(p.stock_quantity || 0); });
    }

    for (const item of normalizedItems) {
      if (item.variantId) {
        const available = variantStockMap[item.variantId];
        if (available == null) {
          return res.status(400).json({ message: `No stock record found for variant_id ${item.variantId}.` });
        }
        if (available < item.qty) {
          return res.status(400).json({ message: `Insufficient stock for variant_id ${item.variantId}. Available: ${available}, requested: ${item.qty}.` });
        }
      } else {
        const available = productStockMap[item.productId];
        if (available == null) {
          return res.status(400).json({ message: `No stock record found for product_id ${item.productId} at branch ${branchId}.` });
        }
        if (available < item.qty) {
          return res.status(400).json({ message: `Insufficient stock for product_id ${item.productId} at branch ${branchId}. Available: ${available}, requested: ${item.qty}.` });
        }
      }
    }

    // Fetch product and variant names/costs for snapshot and movement unit_cost
    const productIds = [...new Set(normalizedItems.map(i => i.productId).filter(Boolean))];
    const variantIds = [...new Set(normalizedItems.map(i => i.variantId).filter(Boolean))];
    
    const productMap = {};
    const productCostMap = {};
    if (productIds.length > 0) {
      const products = await trx('products')
        .whereIn('product_id', productIds)
        .select('product_id', 'name', 'cost_price');
      products.forEach(p => {
        productMap[p.product_id] = p.name;
        productCostMap[p.product_id] = p.cost_price == null ? null : Number(p.cost_price);
      });
    }
    
    const variantMap = {};
    const variantCostMap = {};
    if (variantIds.length > 0) {
      const variants = await trx('product_variants')
        .whereIn('variant_id', variantIds)
        .select('variant_id', 'sku', 'cost_price');
      variants.forEach(v => {
        variantMap[v.variant_id] = v.sku;
        variantCostMap[v.variant_id] = v.cost_price == null ? null : Number(v.cost_price);
      });
    }
    
    // Add product_name and variant_name to items
    normalizedItems.forEach(item => {
      item.productName = item.productName || productMap[item.productId] || null;
      item.variantName = item.variantName || variantMap[item.variantId] || null;
    });

    // Calculate subtotal from items
    let subtotal = 0;
    for (const item of normalizedItems) {
      const itemTotal = (item.qty || 0) * (item.unitPrice || 0);
      subtotal += itemTotal;
    }

    // Calculate discount
    const discountAmount = (subtotal * discountPercentage) / 100;
    const taxableAmount = subtotal - discountAmount;

    // Calculate tax (15% on taxable amount after discount)
    const taxAmount = (taxableAmount * TAX_PERCENTAGE) / 100;
    
    // Total = taxable amount + tax
    const totalAmount = taxableAmount + taxAmount;

    // Handle discount approval workflow
    let finalDiscountPercentage = discountPercentage;
    let finalDiscountStatus = discountStatus;
    let discountApprovedBy = null;
    let discountApprovedAt = null;

    // If discount > default (10%), requires approval
    if (discountPercentage > DEFAULT_DISCOUNT_PERCENTAGE) {
      if (discountStatus === 'approved') {
        // Discount was approved by manager
        discountApprovedBy = userId;
        discountApprovedAt = new Date();
        finalDiscountStatus = 'approved';
      } else if (discountStatus === 'pending') {
        // Discount needs approval - use default 10%
        finalDiscountPercentage = DEFAULT_DISCOUNT_PERCENTAGE;
        finalDiscountStatus = 'pending';
        
        // Recalculate with default discount
        const defaultDiscountAmount = (subtotal * DEFAULT_DISCOUNT_PERCENTAGE) / 100;
        const defaultTaxableAmount = subtotal - defaultDiscountAmount;
        const defaultTaxAmount = (defaultTaxableAmount * TAX_PERCENTAGE) / 100;
        
        // We still save the requested discount in a separate field for reference
      } else {
        // No approval - use default discount
        finalDiscountPercentage = DEFAULT_DISCOUNT_PERCENTAGE;
      }
    } else {
      // Discount is within default range - no approval needed
      finalDiscountPercentage = discountPercentage;
      finalDiscountStatus = 'none';
    }

    // Create the sale record
    const saleInsert = {
      created_at: trx.fn.now(),
      updated_at: trx.fn.now()
    };

    if (salesColumns.has('branch_id')) saleInsert.branch_id = branchId;
    if (salesColumns.has('customer_id')) saleInsert.customer_id = customer_id;
    if (salesColumns.has('customer_type')) saleInsert.customer_type = customerType;
    if (salesColumns.has('customer_name')) saleInsert.customer_name = customerName;
    if (salesColumns.has('customer_tin')) saleInsert.customer_tin = customerTIN;
    if (salesColumns.has('subtotal')) saleInsert.subtotal = subtotal;
    if (salesColumns.has('discount_percentage')) saleInsert.discount_percentage = finalDiscountPercentage;
    if (salesColumns.has('discount_amount')) saleInsert.discount_amount = discountAmount;
    if (salesColumns.has('tax_percentage')) saleInsert.tax_percentage = TAX_PERCENTAGE;
    if (salesColumns.has('tax_amount')) saleInsert.tax_amount = taxAmount;
    if (salesColumns.has('total_amount')) saleInsert.total_amount = totalAmount;
    if (salesColumns.has('total_price')) saleInsert.total_price = totalAmount;
    if (salesColumns.has('payment_method')) saleInsert.payment_method = finalPaymentMethod;
    if (salesColumns.has('discount_status')) saleInsert.discount_status = finalDiscountStatus;
    if (salesColumns.has('discount_approved_by')) saleInsert.discount_approved_by = discountApprovedBy;
    if (salesColumns.has('discount_approved_at')) saleInsert.discount_approved_at = discountApprovedAt;
    if (salesColumns.has('sale_date')) saleInsert.sale_date = new Date();
    if (salesColumns.has('created_by')) saleInsert.created_by = userId;
    if (salesColumns.has('updated_by')) saleInsert.updated_by = userId;
    if (salesColumns.has('user_id')) saleInsert.user_id = userId;

    // Handle schemas where sale_id is not AUTO_INCREMENT.
    const [saleIdCol] = await trx.raw("SHOW COLUMNS FROM sales LIKE 'sale_id'");
    const saleIdIsAutoIncrement = Array.isArray(saleIdCol) && saleIdCol[0] && String(saleIdCol[0].Extra || '').includes('auto_increment');
    let saleId = null;
    if (!saleIdIsAutoIncrement) {
      const maxSale = await trx('sales').max('sale_id as maxId').first();
      saleInsert.sale_id = (Number(maxSale?.maxId) || 0) + 1;
      saleId = saleInsert.sale_id;
    }

    const insertResult = await trx('sales').insert(saleInsert);
    if (saleId == null) {
      saleId = Array.isArray(insertResult) ? insertResult[0] : insertResult;
    }

    // Insert sale items with variant_id support
    const [saleItemIdCol] = await trx.raw(`SHOW COLUMNS FROM ${saleItemsTable} LIKE 'sale_item_id'`);
    const saleItemIdIsAutoIncrement = Array.isArray(saleItemIdCol) && saleItemIdCol[0] && String(saleItemIdCol[0].Extra || '').includes('auto_increment');
    let nextSaleItemId = null;
    if (!saleItemIdIsAutoIncrement && saleItemsColumns.has('sale_item_id')) {
      const maxItem = await trx(saleItemsTable).max('sale_item_id as maxId').first();
      nextSaleItemId = (Number(maxItem?.maxId) || 0) + 1;
    }

    const saleItems = normalizedItems.map(item => {
      const row = {};
      
      // Ensure numeric values are valid
      const validQty = Number.isFinite(item.qty) ? item.qty : 0;
      const validUnitPrice = Number.isFinite(item.unitPrice) ? item.unitPrice : 0;
      const itemTotal = validQty * validUnitPrice;
      
      if (saleItemsColumns.has('sale_item_id') && nextSaleItemId != null) row.sale_item_id = nextSaleItemId++;
      if (saleItemsColumns.has('sale_id')) row.sale_id = saleId;
      if (saleItemsColumns.has('product_id')) row.product_id = item.productId || null;
      if (saleItemsColumns.has('variant_id')) row.variant_id = item.variantId || null;
      if (saleItemsColumns.has('quantity')) row.quantity = validQty;
      if (saleItemsColumns.has('unit_price')) row.unit_price = validUnitPrice;
      if (saleItemsColumns.has('subtotal')) row.subtotal = itemTotal;
      if (saleItemsColumns.has('total_price')) row.total_price = item.qty * item.unitPrice;
      if (saleItemsColumns.has('product_name')) row.product_name = item.productName || null;
      if (saleItemsColumns.has('variant_name')) row.variant_name = item.variantName || null;
      if (saleItemsColumns.has('created_at')) row.created_at = trx.fn.now();
      return row;
    });

    await trx(saleItemsTable).insert(saleItems);

    // Update inventory based on whether it's a variant or simple product
    for (const item of normalizedItems) {
      if (item.variantId) {
        // Update variant stock (single source of truth: product_variants)
        await trx('product_variants')
          .where('variant_id', item.variantId)
          .decrement('stock_quantity', item.qty);
      } else {
        // Update simple product stock
        await trx('product_stock')
          .where('product_id', item.productId)
          .andWhere('branch_id', branchId)
          .decrement('stock_quantity', item.qty);
      }

      const unitCost = item.variantId
        ? (variantCostMap[item.variantId] ?? null)
        : (productCostMap[item.productId] ?? null);

      // Record inventory movement ledger
      await trx('inventory_movements').insert({
        product_id: item.productId || null,
        variant_id: item.variantId || null,
        branch_id: branchId,
        movement_type: 'sale',
        quantity: -Math.abs(item.qty),
        reference_type: 'sale',
        reference_id: saleId,
        created_by: userId,
        created_at: trx.fn.now(),
        unit_cost: unitCost
      });
    }

    await trx.commit();

    // Fetch the created sale with details
    const createdSale = await db('sales')
      .leftJoin('users', 'sales.created_by', 'users.users_id')
      .leftJoin('branches', 'sales.branch_id', 'branches.branch_id')
      .select(
        'sales.*',
        'users.username as user_name',
        'users.email as user_email',
        'branches.name as branch_name'
      )
      .where('sales.sale_id', saleId)
      .first();

    res.status(201).json({
      message: 'Sale created successfully!',
      sale: createdSale
    });

  } catch (error) {
    if (trx) {
      try {
        await trx.rollback();
      } catch (rollbackError) {
        console.error('Rollback error:', rollbackError);
      }
    }
    console.error('Create sale error:', error);
    res.status(500).json({ message: error.message || 'Internal server error.' });
  }
};

/**
 * Gets all sales
 */
const getAllSales = async (req, res) => {
  try {
    const sales = await db('sales')
      .leftJoin('users', 'sales.created_by', 'users.users_id')
      .leftJoin('branches', 'sales.branch_id', 'branches.branch_id')
      .select(
        'sales.*',
        'users.username as user_name',
        'users.email as user_email',
        'branches.name as branch_name'
      )
      .orderBy('sales.created_at', 'desc');

    // For each sale, get the items with variant info
    const salesWithItems = await Promise.all(sales.map(async (sale) => {
      const saleItemsTable = await resolveSaleItemsTable(db);
      const saleItems = await db(saleItemsTable)
        .leftJoin('products', `${saleItemsTable}.product_id`, 'products.product_id')
        .leftJoin('product_variants', `${saleItemsTable}.variant_id`, 'product_variants.variant_id')
        .select(
          `${saleItemsTable}.*`,
          'products.name as product_name',
          'products.barcode',
          'product_variants.sku as variant_sku'
        )
        .where(`${saleItemsTable}.sale_id`, sale.sale_id);

      return {
        ...sale,
        items: saleItems
      };
    }));

    res.json(salesWithItems);
  } catch (error) {
    console.error('Get all sales error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

/**
 * Gets sales for a specific user
 */
const getUserSales = async (req, res) => {
  try {
    const userId = req.user.id;
    const sales = await db('sales')
      .select('sales.*')
      .where('sales.created_by', userId)
      .orderBy('sales.created_at', 'desc');

    res.json(sales);
  } catch (error) {
    console.error('Get user sales error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

/**
 * Gets a specific sale by ID
 */
const getSaleById = async (req, res) => {
  try {
    const { id } = req.params;
    const sale = await db('sales')
      .leftJoin('users', 'sales.created_by', 'users.users_id')
      .leftJoin('branches', 'sales.branch_id', 'branches.branch_id')
      .select(
        'sales.*',
        'users.username as user_name',
        'users.email as user_email',
        'branches.name as branch_name'
      )
      .where('sales.sale_id', id)
      .first();

    if (!sale) {
      return res.status(404).json({ message: 'Sale not found.' });
    }

    // Get sale items with variant info
    const saleItemsTable = await resolveSaleItemsTable(db);
    const saleItems = await db(saleItemsTable)
      .leftJoin('products', `${saleItemsTable}.product_id`, 'products.product_id')
      .leftJoin('product_variants', `${saleItemsTable}.variant_id`, 'product_variants.variant_id')
      .select(
        `${saleItemsTable}.*`,
        'products.name as product_name',
        'products.barcode',
        'product_variants.sku as variant_sku'
      )
      .where(`${saleItemsTable}.sale_id`, id);

    res.json({
      ...sale,
      items: saleItems
    });
  } catch (error) {
    console.error('Get sale by ID error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

/**
 * Approve or reject a discount request
 */
const approveDiscount = async (req, res) => {
  try {
    const { saleId } = req.params;
    const { approved, approvedBy } = req.body;
    
    const sale = await db('sales').where('sale_id', saleId).first();
    
    if (!sale) {
      return res.status(404).json({ message: 'Sale not found.' });
    }

    if (sale.discount_status !== 'pending') {
      return res.status(400).json({ message: 'This sale does not have a pending discount request.' });
    }

    if (approved) {
      // Recalculate with the requested discount
      const subtotal = sale.subtotal;
      const originalDiscountAmount = (subtotal * sale.discount_percentage) / 100;
      const taxableAmount = subtotal - originalDiscountAmount;
      const taxAmount = (taxableAmount * sale.tax_percentage) / 100;
      const totalAmount = taxableAmount + taxAmount;

      await db('sales')
        .where('sale_id', saleId)
        .update({
          discount_status: 'approved',
          discount_approved_by: approvedBy,
          discount_approved_at: new Date(),
          discount_amount: originalDiscountAmount,
          tax_amount: taxAmount,
          total_amount: totalAmount,
          updated_at: new Date()
        });

      res.json({ message: 'Discount approved successfully!' });
    } else {
      // Reject - keep default discount (10%)
      await db('sales')
        .where('sale_id', saleId)
        .update({
          discount_status: 'rejected',
          discount_approved_by: approvedBy,
          discount_approved_at: new Date(),
          discount_percentage: DEFAULT_DISCOUNT_PERCENTAGE,
          updated_at: new Date()
        });

      res.json({ message: 'Discount rejected. Default 10% applied.' });
    }
  } catch (error) {
    console.error('Approve discount error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

module.exports = {
  createSale,
  getAllSales,
  getUserSales,
  getSaleById,
  approveDiscount,
};
