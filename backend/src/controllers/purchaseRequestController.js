/**
 * Purchase Request Controller
 * Handles all purchase request operations
 */

const db = require('../config/database');

const ROLE = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  INVENTORY: 'inventory_staff',
  ACCOUNTANT: 'accountant',
  PROCUREMENT: 'procurement',
};

const STATUS = {
  PENDING: 'pending',
  PENDING_MANAGER_APPROVAL: 'pending_manager_approval',
  VERIFIED: 'verified',
  APPROVED: 'approved',
  NEGOTIATING: 'negotiating',
  PO_CREATED: 'po_created',
  ADVANCE_PAID: 'advance_paid',
  AWAITING_DELIVERY: 'awaiting_delivery',
  DELIVERED: 'delivered',
  INSPECTED: 'inspected',
  DAMAGE_RESOLUTION: 'damage_resolution',
  RECONCILED: 'reconciled',
  FINAL_PAYMENT: 'final_payment',
  PURCHASING: 'purchasing',
  SELLING_PRICE_PENDING: 'selling_price_pending',
  READY_TO_RECEIVE: 'ready_to_receive',
  RECEIVED: 'received',
  CLOSED: 'closed',
  DENIED: 'denied',
  CANCELLED: 'cancelled',
};

const ALLOWED_TRANSITIONS = {
  [STATUS.PENDING]: [STATUS.PENDING_MANAGER_APPROVAL, STATUS.CANCELLED],
  [STATUS.PENDING_MANAGER_APPROVAL]: [STATUS.VERIFIED, STATUS.DENIED],
  [STATUS.VERIFIED]: [STATUS.APPROVED, STATUS.DENIED],
  [STATUS.APPROVED]: [STATUS.NEGOTIATING],
  [STATUS.NEGOTIATING]: [STATUS.PO_CREATED],
  [STATUS.PO_CREATED]: [STATUS.ADVANCE_PAID],
  [STATUS.ADVANCE_PAID]: [STATUS.AWAITING_DELIVERY],
  [STATUS.AWAITING_DELIVERY]: [STATUS.DELIVERED],
  [STATUS.DELIVERED]: [STATUS.INSPECTED],
  [STATUS.INSPECTED]: [STATUS.DAMAGE_RESOLUTION],
  [STATUS.DAMAGE_RESOLUTION]: [STATUS.RECONCILED],
  [STATUS.RECONCILED]: [STATUS.FINAL_PAYMENT],
  [STATUS.FINAL_PAYMENT]: [STATUS.SELLING_PRICE_PENDING],
  [STATUS.SELLING_PRICE_PENDING]: [STATUS.READY_TO_RECEIVE],
  [STATUS.READY_TO_RECEIVE]: [STATUS.RECEIVED],
  [STATUS.RECEIVED]: [STATUS.CLOSED],
};

const hasAllowedRole = (req, allowedRoles = []) => {
  const userRole = String(req.user?.role || '').toLowerCase();
  return allowedRoles.includes(userRole);
};

const enforceRole = (req, res, allowedRoles, actionLabel) => {
  if (hasAllowedRole(req, allowedRoles)) return true;
  res.status(403).json({
    success: false,
    message: `Access denied. ${actionLabel} requires role: ${allowedRoles.join(', ')}`,
  });
  return false;
};

const canTransition = (fromStatus, toStatus) => {
  const nextSteps = ALLOWED_TRANSITIONS[fromStatus] || [];
  return nextSteps.includes(toStatus);
};

const enforceTransition = (res, fromStatus, toStatus) => {
  if (canTransition(fromStatus, toStatus)) return true;
  const allowed = (ALLOWED_TRANSITIONS[fromStatus] || []).join(', ') || 'none';
  res.status(400).json({
    success: false,
    message: `Invalid transition: ${fromStatus} -> ${toStatus}. Allowed next: ${allowed}`,
  });
  return false;
};

const buildRequestItemSignature = (items = []) => {
  const signatureRows = (Array.isArray(items) ? items : [])
    .map((item) => {
      const productId = Number(item.product_id || 0);
      const variantId = Number(item.variant_id || 0);
      const qty = Number(item.requested_quantity || 0);
      return `${productId}:${variantId}:${qty}`;
    })
    .sort();
  return signatureRows.join('|');
};

const normalizeTaxType = (value) => {
  const taxType = String(value || 'NONE').toUpperCase();
  if (['VAT', 'TOT', 'EXEMPT', 'NONE'].includes(taxType)) return taxType;
  return 'NONE';
};

const defaultTaxRateByType = (taxType) => {
  if (taxType === 'VAT') return 0.15;
  if (taxType === 'TOT') return 0.02;
  return 0;
};

const toAmount = (value) => {
  const amount = Number(value || 0);
  return Number.isFinite(amount) ? amount : 0;
};

const round2 = (value) => Number((toAmount(value)).toFixed(2));
const SUPPLIER_COMM_CHANNELS = ['email', 'whatsapp', 'sms', 'telegram'];

const computeTotals = ({
  itemsTotal = 0,
  taxType = 'NONE',
  taxRate,
  transportCost = 0,
  loadingCost = 0,
  otherCost = 0,
  withholdingTax = 0,
  advanceAmount = 0,
}) => {
  const resolvedTaxType = normalizeTaxType(taxType);
  const resolvedTaxRate = taxRate !== undefined ? toAmount(taxRate) : defaultTaxRateByType(resolvedTaxType);
  const taxAmount = round2(resolvedTaxType === 'NONE' || resolvedTaxType === 'EXEMPT' ? 0 : itemsTotal * resolvedTaxRate);
  const subtotalWithCosts = round2(itemsTotal + toAmount(transportCost) + toAmount(loadingCost) + toAmount(otherCost));
  const grandTotal = round2(subtotalWithCosts + taxAmount);
  const remainingBalance = round2(Math.max(grandTotal - toAmount(advanceAmount) - toAmount(withholdingTax), 0));

  return {
    taxType: resolvedTaxType,
    taxRate: resolvedTaxRate,
    taxAmount,
    grandTotal,
    remainingBalance,
  };
};

const generateDocumentNumber = async (prefix) => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const row = await db('purchase_requests').count('* as count').first();
  const countNum = Number(row?.count || 0);
  return `${prefix}-${dateStr}-${String(countNum + 1).padStart(5, '0')}`;
};

// Generate unique request number
const generateRequestNumber = async () => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const count = await db('purchase_requests')
    .where('created_at', '>=', today.toISOString().slice(0, 10))
    .count('* as count');
  const countNum = count[0]?.count || 0;
  return `PR-${dateStr}-${String(countNum + 1).padStart(4, '0')}`;
};

// Helper to create audit log
const createAuditLog = async (entityType, entityId, action, performedBy, previousValue, newValue, req) => {
  try {
    const hasTable = await db.schema.hasTable('audit_logs');
    if (!hasTable) {
      await db.schema.createTable('audit_logs', (t) => {
        t.increments('audit_log_id').primary();
        t.string('entity_type', 100).notNullable();
        t.integer('entity_id').unsigned().notNullable();
        t.string('action', 100).notNullable();
        t.integer('performed_by').unsigned().nullable();
        t.text('previous_value').nullable();
        t.text('new_value').nullable();
        t.string('ip_address', 45).nullable();
        t.text('user_agent').nullable();
        t.timestamp('created_at').defaultTo(db.fn.now());
      });
    }
    await db('audit_logs').insert({
      entity_type: entityType,
      entity_id: entityId,
      action,
      performed_by: performedBy,
      previous_value: previousValue ? JSON.stringify(previousValue) : null,
      new_value: newValue ? JSON.stringify(newValue) : null,
      ip_address: req.ip || req.connection?.remoteAddress,
      user_agent: req.headers['user-agent'],
      created_at: db.fn.now(),
    });
  } catch (error) {
    console.error('Error creating audit log:', error);
  }
};

// Helper to create notification
const createNotification = async (userId, type, title, message, entityType, entityId) => {
  try {
    await db('notifications').insert({
      user_id: userId,
      type,
      title,
      message,
      entity_type: entityType,
      entity_id: entityId,
      created_at: db.fn.now(),
    });
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

const createStatusHistory = async (purchaseRequestId, fromStatus, toStatus, changedBy, note = null) => {
  try {
    const hasTable = await db.schema.hasTable('purchase_request_status_history');
    if (!hasTable) return;
    await db('purchase_request_status_history').insert({
      purchase_request_id: purchaseRequestId,
      from_status: fromStatus || null,
      to_status: toStatus,
      changed_by: changedBy || null,
      note: note || null,
      changed_at: db.fn.now(),
    });
  } catch (error) {
    console.error('Error creating purchase request status history:', error);
  }
};

const getRequestItemsDetailed = async (purchaseRequestId) => {
  const items = await db('purchase_request_items as pri')
    .select(
      'pri.*',
      'pv.sku as variant_sku',
      'pv.sku as variant_name',
      'pv.barcode as variant_barcode',
      'pv.image as variant_image',
      'pv.description as variant_description',
      'pv.cost_price as variant_cost_price',
      'pv.retail_price as variant_retail_price',
      'pv.wholesale_price as variant_wholesale_price',
      'p.name as product_catalog_name',
      'p.description as product_description',
      'p.barcode as product_barcode',
      'p.image as product_image',
      'p.sales_type as product_sales_type',
      'p.status as product_status',
      'p.cost_price as product_cost_price',
      'p.retail_price as product_retail_price',
      'p.wholesale_price as product_wholesale_price',
      'c.name as category_name',
      's.name as product_supplier_name'
    )
    .leftJoin('product_variants as pv', 'pri.variant_id', 'pv.variant_id')
    .leftJoin('products as p', 'pri.product_id', 'p.product_id')
    .leftJoin('categories as c', 'p.category_id', 'c.category_id')
    .leftJoin('suppliers as s', 'p.supplier_id', 's.supplier_id')
    .where('pri.purchase_request_id', purchaseRequestId);

  for (const item of items) {
    if (!item.variant_id) {
      item.variant_attributes = [];
      item.variant_attributes_label = null;
      continue;
    }

    const attrs = await db('product_variant_attributes as pva')
      .select(
        'pva.attribute_id',
        'pa.display_name as attribute_name',
        'pav.value as attribute_value',
        'pva.custom_value'
      )
      .leftJoin('product_attributes as pa', 'pva.attribute_id', 'pa.attribute_id')
      .leftJoin('product_attribute_values as pav', 'pva.value_id', 'pav.value_id')
      .where('pva.variant_id', item.variant_id)
      .orderBy('pva.attribute_id', 'asc');

    item.variant_attributes = attrs;
    item.variant_attributes_label = attrs
      .map((row) => row.attribute_value || row.custom_value)
      .filter(Boolean)
      .join(' / ') || null;
  }

  return items;
};

/**
 * Get all purchase requests with filters
 */
const getAllPurchaseRequests = async (req, res) => {
  try {
    const { status, supplier_id, branch_id, priority, from_date, to_date, page = 1, limit = 20 } = req.query;
    
    let query = db('purchase_requests as pr')
      .select(
        'pr.*',
        's.name as supplier_name',
        's.tax_type as supplier_tax_type',
        'b.name as branch_name',
        'req.username as requested_by_name',
        'ver.username as verified_by_name',
        'app.username as approved_by_name'
      )
      .leftJoin('suppliers as s', 'pr.supplier_id', 's.supplier_id')
      .leftJoin('branches as b', 'pr.branch_id', 'b.branch_id')
      .leftJoin('users as req', 'pr.requested_by', 'req.users_id')
      .leftJoin('users as ver', 'pr.verified_by', 'ver.users_id')
      .leftJoin('users as app', 'pr.approved_by', 'app.users_id');

    // Apply filters
    if (status) query.where('pr.status', status);
    if (supplier_id) query.where('pr.supplier_id', supplier_id);
    if (branch_id) query.where('pr.branch_id', branch_id);
    if (priority) query.where('pr.priority', priority);
    if (from_date) query.where('pr.created_at', '>=', from_date);
    if (to_date) query.where('pr.created_at', '<=', to_date);

    // Get total count with a clean aggregate query (ONLY_FULL_GROUP_BY safe)
    const countQuery = db('purchase_requests as pr');
    if (status) countQuery.where('pr.status', status);
    if (supplier_id) countQuery.where('pr.supplier_id', supplier_id);
    if (branch_id) countQuery.where('pr.branch_id', branch_id);
    if (priority) countQuery.where('pr.priority', priority);
    if (from_date) countQuery.where('pr.created_at', '>=', from_date);
    if (to_date) countQuery.where('pr.created_at', '<=', to_date);
    const total = await countQuery.count('* as total').first();
    
    // Apply pagination
    const offset = (page - 1) * limit;
    const requests = await query
      .orderBy('pr.created_at', 'desc')
      .limit(parseInt(limit))
      .offset(offset);

    // Get items for each request
    for (const request of requests) {
      request.items = await getRequestItemsDetailed(request.purchase_request_id);
    }

    res.json({
      success: true,
      data: requests,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: total?.total || 0,
        pages: Math.ceil((total?.total || 0) / limit),
      },
    });
  } catch (error) {
    console.error('Get all purchase requests error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Get purchase request by ID
 */
const getPurchaseRequestById = async (req, res) => {
  try {
    const { id } = req.params;

    const request = await db('purchase_requests as pr')
      .select(
        'pr.*',
        's.name as supplier_name',
        'b.name as branch_name',
        'req.username as requested_by_name',
        'ver.username as verified_by_name',
        'app.username as approved_by_name'
      )
      .leftJoin('suppliers as s', 'pr.supplier_id', 's.supplier_id')
      .leftJoin('branches as b', 'pr.branch_id', 'b.branch_id')
      .leftJoin('users as req', 'pr.requested_by', 'req.users_id')
      .leftJoin('users as ver', 'pr.verified_by', 'ver.users_id')
      .leftJoin('users as app', 'pr.approved_by', 'app.users_id')
      .where('pr.purchase_request_id', id)
      .first();

    if (!request) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    // Get items with full product + variant details
    request.items = await getRequestItemsDetailed(id);

    res.json({ success: true, data: request });
  } catch (error) {
    console.error('Get purchase request error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Create new purchase request
 */
const createPurchaseRequest = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.INVENTORY, ROLE.ADMIN, ROLE.MANAGER], 'Create purchase request')) return;

    const {
      supplier_id,
      branch_id,
      priority,
      notes,
      items,
      tax_type,
      tax_rate,
      withholding_tax,
      transport_cost,
      loading_cost,
      other_cost,
      approved_budget,
      advance_amount,
    } = req.body;
    const userId = req.user?.users_id || 1; // Get from auth middleware

    if (!supplier_id || !branch_id || !items || items.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Supplier, branch, and items are required' 
      });
    }

    // Duplicate PR guard: same supplier + same item signature within a short time window.
    const currentSignature = buildRequestItemSignature(items);
    const duplicateWindowHours = 6;
    const duplicateCandidates = await db('purchase_requests')
      .where('supplier_id', supplier_id)
      .andWhere('branch_id', branch_id)
      .whereIn('status', [
        STATUS.PENDING,
        STATUS.VERIFIED,
        STATUS.APPROVED,
        STATUS.NEGOTIATING,
        STATUS.PO_CREATED,
        STATUS.ADVANCE_PAID,
        STATUS.AWAITING_DELIVERY,
        STATUS.DELIVERED,
        STATUS.INSPECTED,
        STATUS.RECONCILED,
        STATUS.FINAL_PAYMENT,
        STATUS.READY_TO_RECEIVE,
        STATUS.PURCHASING,
      ])
      .andWhere('created_at', '>=', db.raw(`DATE_SUB(NOW(), INTERVAL ${duplicateWindowHours} HOUR)`))
      .select('purchase_request_id', 'request_number', 'created_at');

    for (const candidate of duplicateCandidates) {
      const candidateItems = await db('purchase_request_items')
        .where('purchase_request_id', candidate.purchase_request_id)
        .select('product_id', 'variant_id', 'requested_quantity');
      const candidateSignature = buildRequestItemSignature(candidateItems);
      if (candidateSignature && candidateSignature === currentSignature) {
        return res.status(409).json({
          success: false,
          message: `Duplicate request detected. Similar PR already exists: ${candidate.request_number}`,
          data: {
            existing_request_number: candidate.request_number,
            existing_purchase_request_id: candidate.purchase_request_id,
            duplicate_window_hours: duplicateWindowHours,
          },
        });
      }
    }

    const requestNumber = await generateRequestNumber();

    // Calculate total amount
    const totalAmount = items.reduce((sum, item) => {
      const cost = item.unit_cost || 0;
      const qty = item.requested_quantity || 0;
      return sum + (cost * qty);
    }, 0);

    // Get supplier's tax type
    const supplier = await db('suppliers')
      .where('supplier_id', supplier_id)
      .first();
    
    const supplierTaxType = supplier?.tax_type || 'NONE';
    const resolvedTaxType = normalizeTaxType(tax_type || supplierTaxType);
    const totals = computeTotals({
      itemsTotal: totalAmount,
      taxType: resolvedTaxType,
      taxRate: tax_rate,
      transportCost: transport_cost,
      loadingCost: loading_cost,
      otherCost: other_cost,
      withholdingTax: withholding_tax,
      advanceAmount: advance_amount,
    });

    const approvedBudget = round2(approved_budget || 0);
    const negotiatedPrice = round2(totalAmount);
    const varianceAmount = round2(negotiatedPrice - approvedBudget);

    // Create purchase request
    const [requestId] = await db('purchase_requests').insert({
      request_number: requestNumber,
      supplier_id,
      branch_id,
      status: STATUS.PENDING,
      priority: priority || 'normal',
      total_amount: totalAmount,
      tax_type: totals.taxType,
      tax_rate: totals.taxRate,
      tax_amount: totals.taxAmount,
      withholding_tax: round2(withholding_tax),
      transport_cost: round2(transport_cost),
      loading_cost: round2(loading_cost),
      other_cost: round2(other_cost),
      grand_total: totals.grandTotal,
      approved_budget: approvedBudget,
      negotiated_price: negotiatedPrice,
      variance_amount: varianceAmount,
      advance_amount: round2(advance_amount),
      remaining_balance: totals.remainingBalance,
      notes,
      requested_by: userId,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    // Create items
    const requestItems = [];
    for (const item of items) {
      const itemTotal = (item.unit_cost || 0) * (item.requested_quantity || 0);
      const [itemId] = await db('purchase_request_items').insert({
        purchase_request_id: requestId,
        product_id: item.product_id || null,
        variant_id: item.variant_id || null,
        product_name: item.product_name,
        requested_quantity: item.requested_quantity,
        unit_cost: item.unit_cost || null,
        total_cost: itemTotal,
        notes: item.notes || null,
        created_at: db.fn.now(),
      });
      requestItems.push({ ...item, purchase_request_item_id: itemId });
    }

    // Create audit log
    await createAuditLog('purchase_request', requestId, 'created', userId, null, {
      request_number: requestNumber,
      supplier_id,
      branch_id,
      total_amount: totalAmount,
    }, req);
    await createStatusHistory(requestId, null, STATUS.PENDING, userId, notes || 'PR created');

    // Get created request
    const request = await db('purchase_requests')
      .where('purchase_request_id', requestId)
      .first();

    res.status(201).json({
      success: true,
      message: 'Purchase request created successfully',
      data: { ...request, items: requestItems },
    });
  } catch (error) {
    console.error('Create purchase request error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Update purchase request (draft only)
 */
const updatePurchaseRequest = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.INVENTORY, ROLE.ADMIN, ROLE.MANAGER], 'Update purchase request')) return;

    const { id } = req.params;
    const { supplier_id, branch_id, priority, notes, items } = req.body;
    const userId = req.user?.users_id || 1;

    // Check if request exists and is in draft/pending status
    const existing = await db('purchase_requests')
      .where('purchase_request_id', id)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    if (!['pending'].includes(existing.status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Only pending requests can be updated' 
      });
    }

    // Calculate total amount
    const totalAmount = items?.reduce((sum, item) => {
      const cost = item.unit_cost || 0;
      const qty = item.requested_quantity || 0;
      return sum + (cost * qty);
    }, existing.total_amount) || existing.total_amount;

    // Update request
    await db('purchase_requests')
      .where('purchase_request_id', id)
      .update({
        supplier_id: supplier_id || existing.supplier_id,
        branch_id: branch_id || existing.branch_id,
        priority: priority || existing.priority,
        notes: notes !== undefined ? notes : existing.notes,
        total_amount: totalAmount,
        updated_at: db.fn.now(),
      });

    // Update items if provided
    if (items && Array.isArray(items)) {
      // Delete existing items
      await db('purchase_request_items')
        .where('purchase_request_id', id)
        .del();

      // Create new items
      for (const item of items) {
        const itemTotal = (item.unit_cost || 0) * (item.requested_quantity || 0);
        await db('purchase_request_items').insert({
          purchase_request_id: id,
          product_id: item.product_id || null,
          variant_id: item.variant_id || null,
          product_name: item.product_name,
          requested_quantity: item.requested_quantity,
          unit_cost: item.unit_cost || null,
          total_cost: itemTotal,
          notes: item.notes || null,
          created_at: db.fn.now(),
        });
      }
    }

    // Create audit log
    await createAuditLog('purchase_request', id, 'updated', userId, existing, {
      supplier_id,
      branch_id,
      priority,
      notes,
      total_amount: totalAmount,
    }, req);

    // Get updated request
    const request = await getPurchaseRequestById(req, res);

    res.json({
      success: true,
      message: 'Purchase request updated successfully',
      data: request.data,
    });
  } catch (error) {
    console.error('Update purchase request error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Verify purchase request (Accountant) - sends to Manager for approval
 */
const verifyPurchaseRequest = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.ACCOUNTANT, ROLE.ADMIN, ROLE.MANAGER], 'Verify purchase request')) return;

    const { id } = req.params;
    const { items, notes, accountant_notes, budget_max_price, budget_delivery_days, budget_payment_terms } = req.body;
    const userId = req.user?.users_id || 1;

    const existing = await db('purchase_requests')
      .where('purchase_request_id', id)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    if (!enforceTransition(res, existing.status, STATUS.PENDING_MANAGER_APPROVAL)) return;

    const normalizedItems = Array.isArray(items) ? items : [];
    let totalAmount = 0;

    // Update items with costs
    if (normalizedItems.length > 0) {
      for (const item of normalizedItems) {
        const itemTotal = (item.unit_cost || 0) * (item.requested_quantity || 0);
        totalAmount += itemTotal;
        if (!item.purchase_request_item_id) continue;
        await db('purchase_request_items')
          .where('purchase_request_item_id', item.purchase_request_item_id)
          .update({
            unit_cost: item.unit_cost || null,
            total_cost: itemTotal,
          });
      }
    } else {
      const existingItems = await db('purchase_request_items')
        .where('purchase_request_id', id);
      totalAmount = existingItems.reduce(
        (sum, item) => sum + Number(item.total_cost || (item.unit_cost || 0) * (item.requested_quantity || 0)),
        0
      );
    }

    // Update request - go to pending_manager_approval status
    const previousStatus = existing.status;
    await db('purchase_requests')
      .where('purchase_request_id', id)
      .update({
        status: STATUS.PENDING_MANAGER_APPROVAL,
        total_amount: totalAmount,
        notes: notes || existing.notes,
        accountant_notes: accountant_notes || null,
        budget_approved: true,
        budget_max_price: budget_max_price || null,
        budget_delivery_days: budget_delivery_days || null,
        budget_payment_terms: budget_payment_terms || null,
        budget_set_by: 'Accountant',
        verified_by: userId,
        accountant_verified_at: db.fn.now(),
        updated_at: db.fn.now(),
      });

    // Create audit log
    await createAuditLog('purchase_request', id, 'pending_manager_approval', userId, 
      { status: previousStatus }, 
      { status: STATUS.PENDING_MANAGER_APPROVAL, total_amount: totalAmount, accountant_notes, budget_max_price }, 
      req
    );
    await createStatusHistory(id, previousStatus, STATUS.PENDING_MANAGER_APPROVAL, userId, accountant_notes || 'Sent to manager for approval');

    // Get the io instance
    const io = req.app.get('io');
    
    // Emit Socket.io event to managers
    if (io) {
      io.to('role_manager').to('role_admin').emit('request:status_changed', {
        purchase_request_id: id,
        request_number: existing.request_number,
        status: STATUS.PENDING_MANAGER_APPROVAL,
        action: 'sent_to_manager',
        message: `Purchase request ${existing.request_number} ready for your approval`,
        from: 'accountant',
        budget_max_price
      });
    }

    // Notify manager roles (manager + admin)
    const managers = await db('users')
      .whereIn('role', [ROLE.MANAGER, ROLE.ADMIN])
      .andWhere('status', 'active');

    for (const manager of managers) {
      await createNotification(
        manager.users_id,
        'purchase_request_pending_approval',
        'Purchase Request Ready for Approval',
        `Purchase request ${existing.request_number} has been verified by accountant and awaits your approval`,
        'purchase_request',
        id
      );
      
      // Emit Socket.io notification to specific user
      if (io) {
        io.to(`user_${manager.users_id}`).emit('notification:new', {
          users_id: manager.users_id,
          title: 'Purchase Request Ready for Approval',
          message: `Purchase request ${existing.request_number} awaits your approval`,
          type: 'pending_approval',
          href: '/dashboard/manager-approval'
        });
      }
    }

    // Fetch the updated request
    const updatedRequest = await db('purchase_requests as pr')
      .select(
        'pr.*',
        's.name as supplier_name',
        's.tax_type as supplier_tax_type',
        'b.name as branch_name',
        'req.username as requested_by_name',
        'ver.username as verified_by_name',
        'app.username as approved_by_name'
      )
      .leftJoin('suppliers as s', 'pr.supplier_id', 's.supplier_id')
      .leftJoin('branches as b', 'pr.branch_id', 'b.branch_id')
      .leftJoin('users as req', 'pr.requested_by', 'req.users_id')
      .leftJoin('users as ver', 'pr.verified_by', 'ver.users_id')
      .leftJoin('users as app', 'pr.approved_by', 'app.users_id')
      .where('pr.purchase_request_id', id)
      .first();

    res.json({
      success: true,
      message: 'Purchase request verified and sent to manager for approval',
      data: updatedRequest,
    });
  } catch (error) {
    console.error('Verify purchase request error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Approve purchase request (Manager)
 */
const approvePurchaseRequest = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.ADMIN, ROLE.MANAGER], 'Approve purchase request')) return;

    const { id } = req.params;
    const { manager_notes } = req.body;
    const userId = req.user?.users_id || 1;

    const existing = await db('purchase_requests')
      .where('purchase_request_id', id)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    // Allow transition from PENDING_MANAGER_APPROVAL to APPROVED
    if (existing.status !== STATUS.PENDING_MANAGER_APPROVAL && !enforceTransition(res, existing.status, STATUS.APPROVED)) return;

    const previousStatus = existing.status;
    const io = req.app.get('io');
    
    // Update request
    await db('purchase_requests')
      .where('purchase_request_id', id)
      .update({
        status: STATUS.APPROVED,
        approved_by: userId,
        manager_notes: manager_notes || null,
        manager_reviewed_at: db.fn.now(),
        updated_at: db.fn.now(),
      });

    // Create audit log
    await createAuditLog('purchase_request', id, 'approved', userId,
      { status: previousStatus },
      { status: STATUS.APPROVED, manager_notes },
      req
    );
    await createStatusHistory(id, previousStatus, STATUS.APPROVED, userId, manager_notes || 'Approved by manager');

    // Emit Socket.io event
    if (io) {
      io.to('role_accountant').emit('request:status_changed', {
        purchase_request_id: id,
        request_number: existing.request_number,
        status: STATUS.APPROVED,
        action: 'approved',
        message: `Purchase request ${existing.request_number} has been approved by manager`,
        from: 'manager'
      });
      
      io.to('role_procurement').emit('request:status_changed', {
        purchase_request_id: id,
        request_number: existing.request_number,
        status: STATUS.APPROVED,
        action: 'ready_for_procurement',
        message: `Purchase request ${existing.request_number} is approved. Ready for procurement.`,
        from: 'manager'
      });
    }

    // Notify procurement team first (operational buying).
    const procurementUsers = await db('users')
      .where('role', ROLE.PROCUREMENT)
      .andWhere('status', 'active');

    for (const procurementUser of procurementUsers) {
      await createNotification(
        procurementUser.users_id,
        'purchase_request_approved',
        'Purchase Request Approved',
        `Purchase request ${existing.request_number} is approved. Proceed with supplier ordering.`,
        'purchase_request',
        id
      );
    }

    // Also notify accountant so payment prep can start.
    const accountants = await db('users')
      .where('role', ROLE.ACCOUNTANT)
      .andWhere('status', 'active');

    for (const accountant of accountants) {
      await createNotification(
        accountant.users_id,
        'purchase_request_approved',
        'Purchase Request Approved',
        `Purchase request ${existing.request_number} is approved. Prepare payment and financial checks.`,
        'purchase_request',
        id
      );
    }

    const request = await getPurchaseRequestById(req, res);

    res.json({
      success: true,
      message: 'Purchase request approved successfully',
      data: request.data,
    });
  } catch (error) {
    console.error('Approve purchase request error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Deny purchase request
 */
const denyPurchaseRequest = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.ADMIN, ROLE.MANAGER], 'Deny purchase request')) return;

    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user?.users_id || 1;

    if (!reason) {
      return res.status(400).json({ success: false, message: 'Deny reason is required' });
    }

    const existing = await db('purchase_requests')
      .where('purchase_request_id', id)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    if (!enforceTransition(res, existing.status, STATUS.DENIED)) return;

    const previousStatus = existing.status;
    const io = req.app.get('io');

    // Update request
    await db('purchase_requests')
      .where('purchase_request_id', id)
      .update({
        status: STATUS.DENIED,
        deny_reason: reason,
        manager_notes: `REJECTED: ${reason}`,
        manager_reviewed_at: db.fn.now(),
        updated_at: db.fn.now(),
      });

    // Create audit log
    await createAuditLog('purchase_request', id, 'denied', userId,
      { status: previousStatus },
      { status: STATUS.DENIED, deny_reason: reason },
      req
    );
    await createStatusHistory(id, previousStatus, STATUS.DENIED, userId, reason);

    // Emit Socket.io event to accountant
    if (io) {
      io.to('role_accountant').emit('request:status_changed', {
        purchase_request_id: id,
        request_number: existing.request_number,
        status: STATUS.DENIED,
        action: 'rejected',
        message: `Purchase request ${existing.request_number} has been rejected by manager. Reason: ${reason}`,
        from: 'manager',
        reason
      });
    }

    // Notify requester
    await createNotification(
      existing.requested_by,
      'purchase_request_deny',
      'Purchase Request Denied',
      `Your purchase request ${existing.request_number} has been denied. Reason: ${reason}`,
      'purchase_request',
      id
    );

    // Also notify verifier if different
    if (existing.verified_by && existing.verified_by !== userId) {
      await createNotification(
        existing.verified_by,
        'purchase_request_deny',
        'Purchase Request Denied',
        `Purchase request ${existing.request_number} has been denied by manager.`,
        'purchase_request',
        id
      );
    }

    res.json({
      success: true,
      message: 'Purchase request denied',
    });
  } catch (error) {
    console.error('Deny purchase request error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Request discussion - send back to accountant for clarification
 */
const requestDiscussion = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.ADMIN, ROLE.MANAGER], 'Request discussion')) return;

    const { id } = req.params;
    const { manager_notes } = req.body;
    const userId = req.user?.users_id || 1;

    if (!manager_notes) {
      return res.status(400).json({ success: false, message: 'Discussion note is required' });
    }

    const existing = await db('purchase_requests')
      .where('purchase_request_id', id)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    if (existing.status !== STATUS.PENDING_MANAGER_APPROVAL) {
      return res.status(400).json({ success: false, message: 'Can only request discussion on pending items' });
    }

    const previousStatus = existing.status;
    const io = req.app.get('io');

    // Update request - send back to pending (accountant can see it and respond)
    await db('purchase_requests')
      .where('purchase_request_id', id)
      .update({
        status: STATUS.PENDING, // Send back to pending so accountant can see discussion
        manager_notes: `DISCUSSION REQUESTED: ${manager_notes}`,
        manager_reviewed_at: db.fn.now(),
        updated_at: db.fn.now(),
      });

    // Create audit log
    await createAuditLog('purchase_request', id, 'discussion_requested', userId,
      { status: previousStatus },
      { status: STATUS.PENDING, manager_notes },
      req
    );
    await createStatusHistory(id, previousStatus, STATUS.PENDING, userId, `Discussion requested: ${manager_notes}`);

    // Emit Socket.io event
    if (io) {
      io.to('role_accountant').emit('request:status_changed', {
        purchase_request_id: id,
        request_number: existing.request_number,
        status: STATUS.PENDING,
        action: 'discussion_requested',
        message: `Manager requested discussion on ${existing.request_number}. Note: ${manager_notes}`,
        from: 'manager',
        manager_notes
      });
    }

    // Notify accountant
    const accountants = await db('users')
      .where('role', ROLE.ACCOUNTANT)
      .andWhere('status', 'active');

    for (const accountant of accountants) {
      await createNotification(
        accountant.users_id,
        'purchase_request_discussion',
        'Discussion Requested',
        `Manager requested discussion on ${existing.request_number}. Note: ${manager_notes}`,
        'purchase_request',
        id
      );
    }

    res.json({
      success: true,
      message: 'Discussion requested. Accountant will be notified.',
    });
  } catch (error) {
    console.error('Request discussion error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Mark purchase as complete (Accountant)
 */
const purchaseComplete = async (req, res) => {
  try {
    return res.status(400).json({
      success: false,
      message: 'This legacy action is disabled. Use negotiation -> PO -> payment flow.',
    });
  } catch (error) {
    console.error('Purchase complete error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Mark as ready to receive (Accountant)
 */
const readyToReceive = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.ACCOUNTANT, ROLE.ADMIN, ROLE.MANAGER], 'Mark request ready to receive')) return;

    const { id } = req.params;
    const { supplier_invoice_number, supplier_invoice_date, items, notes } = req.body;
    const userId = req.user?.users_id || 1;

    const existing = await db('purchase_requests')
      .where('purchase_request_id', id)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    if (!enforceTransition(res, existing.status, STATUS.READY_TO_RECEIVE)) return;

    const previousStatus = existing.status;

    // Ensure supplier_invoice columns exist
    const columns = await db.schema.columnNames('purchase_requests');
    if (!columns.includes('supplier_invoice_number')) {
      await db.schema.alterTable('purchase_requests', (t) => {
        t.string('supplier_invoice_number', 100).nullable();
        t.date('supplier_invoice_date').nullable();
      });
    }

    // Calculate total amount from items
    let totalAmount = 0;
    if (items && Array.isArray(items)) {
      // Update items with costs if provided
      for (const item of items) {
        if (item.purchase_request_item_id) {
          const itemTotal = (item.unit_cost || 0) * (item.requested_quantity || 0);
          await db('purchase_request_items')
            .where('purchase_request_item_id', item.purchase_request_item_id)
            .update({
              unit_cost: item.unit_cost || null,
              total_cost: itemTotal,
            });
          totalAmount += itemTotal;
        }
      }
    }

    // Get existing total or use calculated
    if (totalAmount === 0) {
      const requestItems = await db('purchase_request_items')
        .where('purchase_request_id', id);
      totalAmount = requestItems.reduce((sum, item) => sum + (item.total_cost || 0), 0);
    }

    const totals = computeTotals({
      itemsTotal: totalAmount,
      taxType: existing.tax_type || 'NONE',
      taxRate: existing.tax_rate,
      transportCost: existing.transport_cost,
      loadingCost: existing.loading_cost,
      otherCost: existing.other_cost,
      withholdingTax: existing.withholding_tax,
      advanceAmount: existing.advance_amount,
    });

    // Update request
    await db('purchase_requests')
      .where('purchase_request_id', id)
      .update({
        status: STATUS.READY_TO_RECEIVE,
        supplier_invoice_number: supplier_invoice_number || null,
        supplier_invoice_date: supplier_invoice_date || null,
        total_amount: totalAmount,
        tax_amount: totals.taxAmount,
        grand_total: totals.grandTotal,
        remaining_balance: totals.remainingBalance,
        notes: notes !== undefined ? notes : existing.notes,
        updated_at: db.fn.now(),
      });

    // Create audit log
    await createAuditLog('purchase_request', id, 'ready_to_receive', userId,
      { status: previousStatus },
      { 
        status: STATUS.READY_TO_RECEIVE, 
        supplier_invoice_number, 
        supplier_invoice_date,
        total_amount: totalAmount,
        grand_total: totals.grandTotal
      },
      req
    );
    await createStatusHistory(id, previousStatus, STATUS.READY_TO_RECEIVE, userId, notes || 'Ready to receive');

    // Notify inventory staff
    const inventoryStaff = await db('users')
      .where('role', 'inventory_staff')
      .andWhere('status', 'active');

    for (const staff of inventoryStaff) {
      await createNotification(
        staff.users_id,
        'stock_ready',
        'Stock Ready to Receive',
        `Purchase request ${existing.request_number} is ready to receive. Please proceed with inspection.`,
        'purchase_request',
        id
      );
    }

    const request = await getPurchaseRequestById(req, res);

    res.json({
      success: true,
      message: 'Request marked as ready to receive',
      data: request.data,
    });
  } catch (error) {
    console.error('Ready to receive error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const startNegotiation = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.PROCUREMENT, ROLE.ADMIN, ROLE.MANAGER], 'Start negotiation')) return;
    const { id } = req.params;
    const { note } = req.body;
    const userId = req.user?.users_id || 1;

    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    if (!enforceTransition(res, existing.status, STATUS.NEGOTIATING)) return;

    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: STATUS.NEGOTIATING,
      notes: note ? `${existing.notes || ''}\n${note}` : existing.notes,
      updated_at: db.fn.now(),
    });
    await createAuditLog('purchase_request', id, 'start_negotiation', userId, { status: previousStatus }, { status: STATUS.NEGOTIATING }, req);
    await createStatusHistory(id, previousStatus, STATUS.NEGOTIATING, userId, note || 'Negotiation started');
    return res.json({ success: true, message: 'Negotiation started' });
  } catch (error) {
    console.error('Start negotiation error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const createPO = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.PROCUREMENT, ROLE.ADMIN, ROLE.MANAGER], 'Create PO')) return;
    const { id } = req.params;
    const { negotiated_price, note } = req.body;
    const userId = req.user?.users_id || 1;
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    if (!enforceTransition(res, existing.status, STATUS.PO_CREATED)) return;

    const poNumber = existing.po_number || await generateDocumentNumber('PO');
    const negotiatedPrice = negotiated_price !== undefined ? round2(negotiated_price) : round2(existing.total_amount);
    const approvedBudget = round2(existing.approved_budget);
    const varianceAmount = round2(negotiatedPrice - approvedBudget);
    
    // Budget validation - warn if over budget, block if significantly over
    if (approvedBudget > 0) {
      if (varianceAmount > approvedBudget * 0.1) {
        // More than 10% over budget - require manager approval or block
        return res.status(400).json({ 
          success: false, 
          message: `Cannot create PO: Price ${negotiatedPrice} ETB exceeds budget ${approvedBudget} ETB by ${varianceAmount} ETB (${Math.round((varianceAmount/approvedBudget)*100)}%). Manager approval required.`
        });
      }
      if (varianceAmount > 0) {
        // Under 10% over budget - allow but warn
        console.warn(`Budget warning: PO price ${negotiatedPrice} ETB is ${varianceAmount} ETB over budget ${approvedBudget} ETB`);
      }
    }

    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: STATUS.PO_CREATED,
      po_number: poNumber,
      negotiated_price: negotiatedPrice,
      variance_amount: varianceAmount,
      notes: note ? `${existing.notes || ''}\n${note}` : existing.notes,
      updated_at: db.fn.now(),
    });
    await createAuditLog('purchase_request', id, 'po_created', userId, { status: previousStatus }, { status: STATUS.PO_CREATED, po_number: poNumber }, req);
    await createStatusHistory(id, previousStatus, STATUS.PO_CREATED, userId, note || `PO created (${poNumber})`);
    
    // System message - audit only, no decisions
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Purchase Order created: ${poNumber}, Negotiated price ${negotiatedPrice} ETB`,
      message_type: 'system',
      stage: 'po_created',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'PO created', data: { po_number: poNumber, negotiated_price: negotiatedPrice } });
  } catch (error) {
    console.error('Create PO error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const recordAdvancePayment = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.ACCOUNTANT, ROLE.ADMIN, ROLE.MANAGER], 'Record advance payment')) return;
    const { id } = req.params;
    const { advance_amount, payment_reference, proforma_invoice_number, proforma_invoice_date, note } = req.body;
    const userId = req.user?.users_id || 1;
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    if (!enforceTransition(res, existing.status, STATUS.ADVANCE_PAID)) return;

    const advanceAmount = round2(advance_amount);
    const totals = computeTotals({
      itemsTotal: existing.total_amount,
      taxType: existing.tax_type,
      taxRate: existing.tax_rate,
      transportCost: existing.transport_cost,
      loadingCost: existing.loading_cost,
      otherCost: existing.other_cost,
      withholdingTax: existing.withholding_tax,
      advanceAmount,
    });

    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: STATUS.ADVANCE_PAID,
      advance_amount: advanceAmount,
      remaining_balance: totals.remainingBalance,
      payment_reference_1: payment_reference || existing.payment_reference_1 || null,
      proforma_invoice_number: proforma_invoice_number || existing.proforma_invoice_number || null,
      proforma_invoice_date: proforma_invoice_date || existing.proforma_invoice_date || null,
      notes: note ? `${existing.notes || ''}\n${note}` : existing.notes,
      updated_at: db.fn.now(),
    });
await createAuditLog('purchase_request', id, 'advance_paid', userId, { status: previousStatus }, { status: STATUS.ADVANCE_PAID, advance_amount: advanceAmount }, req);
    await createStatusHistory(id, previousStatus, STATUS.ADVANCE_PAID, userId, note || 'Advance payment recorded');
    
    // System message - audit only
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Advance payment recorded: ${advanceAmount} ETB, Remaining balance ${totals.remainingBalance} ETB`,
      message_type: 'system',
      stage: 'advance_paid',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'Advance payment recorded', data: { advance_amount: advanceAmount, remaining_balance: totals.remainingBalance } });
  } catch (error) {
    console.error('Record advance payment error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const setDeliverySchedule = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.PROCUREMENT, ROLE.ADMIN, ROLE.MANAGER], 'Set delivery schedule')) return;
    const { id } = req.params;
    const { delivery_date, delivery_note, supplier_message } = req.body;
    const userId = req.user?.users_id || 1;
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    if (!enforceTransition(res, existing.status, STATUS.AWAITING_DELIVERY)) return;

    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: STATUS.AWAITING_DELIVERY,
      delivery_date: delivery_date || existing.delivery_date || null,
      delivery_note: delivery_note || existing.delivery_note || null,
      supplier_delivery_message: supplier_message || existing.supplier_delivery_message || null,
      updated_at: db.fn.now(),
    });
    await createAuditLog('purchase_request', id, 'set_delivery_schedule', userId, { status: previousStatus }, { status: STATUS.AWAITING_DELIVERY, delivery_date }, req);
    await createStatusHistory(id, previousStatus, STATUS.AWAITING_DELIVERY, userId, delivery_note || 'Delivery schedule confirmed');
    
    // System message - audit only
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Delivery scheduled: ${delivery_date || 'Date set'}`,
      message_type: 'system',
      stage: 'awaiting_delivery',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'Delivery schedule set' });
  } catch (error) {
    console.error('Set delivery schedule error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const markDelivered = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.PROCUREMENT, ROLE.INVENTORY, ROLE.ADMIN, ROLE.MANAGER], 'Mark delivered')) return;
    const { id } = req.params;
    const { note, inspection_notes } = req.body;
    const userId = req.user?.users_id || 1;
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    if (!enforceTransition(res, existing.status, STATUS.DELIVERED)) return;

    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: STATUS.DELIVERED,
      inspection_notes: inspection_notes || existing.inspection_notes || null,
      updated_at: db.fn.now(),
    });
    await createAuditLog('purchase_request', id, 'mark_delivered', userId, { status: previousStatus }, { status: STATUS.DELIVERED }, req);
    await createStatusHistory(id, previousStatus, STATUS.DELIVERED, userId, note || 'Marked delivered');
    
    // System message - audit only
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Goods marked as delivered`,
      message_type: 'system',
      stage: 'delivered',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
return res.json({ success: true, message: 'Marked as delivered' });
  } catch (error) {
    console.error('Mark delivered error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Start inspection - moves from delivered to inspected status
const startInspection = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.INVENTORY, ROLE.ADMIN, ROLE.MANAGER], 'Start inspection')) return;
    const { id } = req.params;
    const { note } = req.body;
    const userId = req.user?.users_id || 1;
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    if (!enforceTransition(res, existing.status, STATUS.INSPECTED)) return;

    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: STATUS.INSPECTED,
      inspection_started_at: db.fn.now(),
      inspection_started_by: userId,
      updated_at: db.fn.now(),
    });
    await createAuditLog('purchase_request', id, 'inspection_started', userId, { status: previousStatus }, { status: STATUS.INSPECTED }, req);
    await createStatusHistory(id, previousStatus, STATUS.INSPECTED, userId, note || 'Inspection started');

    // System message - audit only
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Inspection started - awaiting inventory staff to complete inspection report`,
      message_type: 'system',
      stage: 'inspected',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    return res.json({ success: true, message: 'Inspection started' });
  } catch (error) {
    console.error('Start inspection error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Damage Resolution Stage - handles inspection damage decisions
// Step 1: Procurement proposes damage resolution (stays in damage_resolution)
const proposeDamageResolution = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      damage_fault, // 'supplier' or 'internal'
      is_returnable,
      resolution_type, // 'replacement' or 'deduction'
      deduction_amount,
      replacement_qty,
      resolution_notes,
    } = req.body;
    const userId = req.user?.users_id || 1;
    const userRole = req.user?.role;
    
    if (!['procurement', 'accountant', 'manager', 'admin'].includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    if (!enforceTransition(res, existing.status, STATUS.DAMAGE_RESOLUTION)) return;

    // Get inspection data for damage summary
    const receipt = await db('stock_receipts')
      .where('purchase_request_id', id)
      .orderBy('created_at', 'desc')
      .first();
    
    const receiptItems = receipt ? await db('stock_receipt_items')
      .where('receipt_id', receipt.receipt_id)
      .select('*') : [];
    
    const totalDamaged = receiptItems.reduce((sum, item) => sum + (item.damaged_quantity || 0), 0);
    const totalMissing = receiptItems.reduce((sum, item) => sum + (item.missing_quantity || 0), 0);
    
    // Store proposed resolution (not yet finalized)
    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      damage_fault: damage_fault || null,
      is_returnable: is_returnable || false,
      resolution_type: resolution_type || null,
      damage_deduction_amount: round2(deduction_amount || 0),
      replacement_quantity: replacement_qty || null,
      resolution_notes: resolution_notes || null,
      proposed_resolution_at: db.fn.now(),
      proposed_resolution_by: userId,
      damage_resolution_status: 'proposed', // proposed, approved, rejected
      updated_at: db.fn.now(),
    });
    
    await createAuditLog('purchase_request', id, 'damage_proposal', userId, 
      { status: previousStatus }, 
      { damage_fault, is_returnable, resolution_type, deduction_amount, proposed_by: userId }, req);
    await createStatusHistory(id, previousStatus, STATUS.DAMAGE_RESOLUTION, userId, 
      resolution_notes || `Damage resolution proposed: ${damage_fault} fault, ${resolution_type || 'pending'}`);

    // Build resolution description for chat
    let resolutionDesc = '';
    if (damage_fault === 'supplier') {
      resolutionDesc = `Supplier fault - ${is_returnable ? 'Returnable' : 'Not returnable'} - ${resolution_type === 'replacement' ? `Replacement (${replacement_qty} units)` : `Deduction (${deduction_amount} ETB)`}`;
    } else {
      resolutionDesc = `Internal fault - Full payment to supplier`;
    }

    // System message - audit only
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Damage resolution PROPOSED: ${resolutionDesc} - Waiting for accountant/manager approval`,
      message_type: 'system',
      stage: 'damage_resolution',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    return res.json({ 
      success: true, 
      message: 'Damage resolution proposed - awaiting approval',
      data: {
        damage_fault,
        is_returnable,
        resolution_type,
        deduction_amount: round2(deduction_amount || 0),
        replacement_qty,
        status: 'proposed'
      }
    });
  } catch (error) {
    console.error('Propose damage resolution error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Step 2: Accountant/Manager approves damage resolution - moves to reconciled
const approveDamageResolution = async (req, res) => {
  try {
    const { id } = req.params;
    const { approval_notes, approved } = req.body;
    const userId = req.user?.users_id || 1;
    const userRole = req.user?.role;
    
    // Only accountant or manager can approve
    if (!['accountant', 'manager', 'admin'].includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Only accountant or manager can approve damage resolution' });
    }
    
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    
    // Must have a proposed resolution first
    if (existing.damage_resolution_status !== 'proposed') {
      return res.status(400).json({ success: false, message: 'No pending damage resolution proposal to approve' });
    }

    if (!approved) {
      // Rejection - send back to damage_resolution for revision
      await db('purchase_requests').where('purchase_request_id', id).update({
        damage_resolution_status: 'rejected',
        resolution_notes: approval_notes || 'Rejected - please revise',
        updated_at: db.fn.now(),
      });
      
      await createAuditLog('purchase_request', id, 'damage_rejected', userId, 
        { damage_resolution_status: 'proposed' }, 
        { damage_resolution_status: 'rejected', rejection_reason: approval_notes }, req);
      await createStatusHistory(id, STATUS.DAMAGE_RESOLUTION, STATUS.DAMAGE_RESOLUTION, userId, 
        `Damage resolution rejected: ${approval_notes || 'Please revise and resubmit'}`);
      
      await db('purchase_request_messages').insert({
        purchase_request_id: id,
        user_id: userId,
        message: `Damage resolution REJECTED by ${userRole}: ${approval_notes || 'Please revise and resubmit'}`,
        message_type: 'system',
        stage: 'damage_resolution',
        is_system_message: true,
        created_at: db.fn.now(),
        updated_at: db.fn.now(),
      });
      
      return res.json({ success: true, message: 'Damage resolution rejected', status: 'rejected' });
    }

    // Approval - now move to reconciled
    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: STATUS.RECONCILED,
      damage_resolution_status: 'approved',
      resolved_at: db.fn.now(),
      resolved_by: userId,
      approval_notes: approval_notes || null,
      updated_at: db.fn.now(),
    });
    
    await createAuditLog('purchase_request', id, 'damage_approved', userId, 
      { status: previousStatus, damage_resolution_status: 'proposed' }, 
      { status: STATUS.RECONCILED, damage_resolution_status: 'approved', approved_by: userId }, req);
    await createStatusHistory(id, previousStatus, STATUS.RECONCILED, userId, 
      `Damage resolution approved: ${approval_notes || 'Ready for financial reconciliation'}`);

    // System message
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Damage resolution APPROVED by ${userRole}: ${existing.damage_fault} fault, ${existing.resolution_type === 'deduction' ? `Deduction ${existing.damage_deduction_amount} ETB` : `Replacement ${existing.replacement_quantity} units`}`,
      message_type: 'system',
      stage: 'reconciled',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    return res.json({ 
      success: true, 
      message: 'Damage resolution approved - moved to reconciliation',
      data: { status: 'approved' }
    });
  } catch (error) {
    console.error('Approve damage resolution error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const reconcileRequest = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.PROCUREMENT, ROLE.ADMIN, ROLE.MANAGER], 'Reconcile request')) return;
    const { id } = req.params;
    const { note } = req.body;
    const userId = req.user?.users_id || 1;
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    if (!enforceTransition(res, existing.status, STATUS.RECONCILED)) return;

    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: STATUS.RECONCILED,
      notes: note ? `${existing.notes || ''}\n${note}` : existing.notes,
      updated_at: db.fn.now(),
    });
await createAuditLog('purchase_request', id, 'reconciled', userId, { status: previousStatus }, { status: STATUS.RECONCILED }, req);
    await createStatusHistory(id, previousStatus, STATUS.RECONCILED, userId, note || 'Supplier reconciliation completed');
    
    // System message - audit only
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Financial reconciliation completed`,
      message_type: 'system',
      stage: 'reconciled',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'Request reconciled' });
  } catch (error) {
    console.error('Reconcile request error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const postFinalPayment = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.ACCOUNTANT, ROLE.ADMIN, ROLE.MANAGER], 'Post final payment')) return;
    const { id } = req.params;
    const {
      final_invoice_number,
      final_invoice_date,
      payment_reference,
      tax_type,
      tax_rate,
      withholding_tax,
      transport_cost,
      loading_cost,
      other_cost,
      note,
      invoice_total_quantity,
    } = req.body;
    const userId = req.user?.users_id || 1;
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    if (!enforceTransition(res, existing.status, STATUS.FINAL_PAYMENT)) return;

    const poSummary = await db('purchase_request_items')
      .where('purchase_request_id', id)
      .sum({ total_po_quantity: 'requested_quantity' })
      .first();
    const poQuantity = Number(poSummary?.total_po_quantity || 0);

    const latestReceipt = await db('stock_receipts')
      .where('purchase_request_id', id)
      .orderBy('created_at', 'desc')
      .first();

    if (!latestReceipt) {
      return res.status(400).json({
        success: false,
        message: '3-way matching failed: no receipt/inspection found for this request.',
      });
    }

    const receiptItems = await db('stock_receipt_items')
      .where('stock_receipt_id', latestReceipt.stock_receipt_id)
      .select('received_quantity', 'damaged_quantity');
    const receivedGoodQuantity = receiptItems.reduce((sum, item) => (
      sum + Math.max(Number(item.received_quantity || 0) - Number(item.damaged_quantity || 0), 0)
    ), 0);
    const invoiceQuantity = Number(invoice_total_quantity || 0);

    if (!Number.isFinite(invoiceQuantity) || invoiceQuantity <= 0) {
      return res.status(400).json({
        success: false,
        message: '3-way matching failed: invoice_total_quantity is required for final payment.',
      });
    }
    if (invoiceQuantity > poQuantity || invoiceQuantity !== receivedGoodQuantity) {
      return res.status(409).json({
        success: false,
        message: '3-way matching mismatch. Final payment blocked until quantities match.',
        data: {
          po_quantity: poQuantity,
          received_good_quantity: receivedGoodQuantity,
          invoice_quantity: invoiceQuantity,
        },
      });
    }

    const totals = computeTotals({
      itemsTotal: existing.total_amount,
      taxType: tax_type || existing.tax_type,
      taxRate: tax_rate !== undefined ? tax_rate : existing.tax_rate,
      transportCost: transport_cost !== undefined ? transport_cost : existing.transport_cost,
      loadingCost: loading_cost !== undefined ? loading_cost : existing.loading_cost,
      otherCost: other_cost !== undefined ? other_cost : existing.other_cost,
      withholdingTax: withholding_tax !== undefined ? withholding_tax : existing.withholding_tax,
      advanceAmount: existing.advance_amount,
    });

const payNumber = existing.pay_number || await generateDocumentNumber('PAY');
    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: STATUS.SELLING_PRICE_PENDING, // Move to selling price decision first
      tax_type: totals.taxType,
      tax_rate: totals.taxRate,
      tax_amount: totals.taxAmount,
      withholding_tax: round2(withholding_tax !== undefined ? withholding_tax : existing.withholding_tax),
      transport_cost: round2(transport_cost !== undefined ? transport_cost : existing.transport_cost),
      loading_cost: round2(loading_cost !== undefined ? loading_cost : existing.loading_cost),
      other_cost: round2(other_cost !== undefined ? other_cost : existing.other_cost),
      grand_total: totals.grandTotal,
      remaining_balance: 0,
      final_invoice_number: final_invoice_number || existing.final_invoice_number || null,
      final_invoice_date: final_invoice_date || existing.final_invoice_date || null,
      payment_reference_2: payment_reference || existing.payment_reference_2 || null,
      pay_number: payNumber,
      notes: note ? `${existing.notes || ''}\n${note}` : existing.notes,
      updated_at: db.fn.now(),
    });
await createAuditLog('purchase_request', id, 'final_payment', userId, { status: previousStatus }, { status: STATUS.SELLING_PRICE_PENDING, pay_number: payNumber }, req);
    await createStatusHistory(id, previousStatus, STATUS.SELLING_PRICE_PENDING, userId, note || `Final payment posted (${payNumber}) - awaiting selling price decision`);
    
    // System message - audit only
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Final payment posted: ${payNumber}, Grand total ${totals.grandTotal} ETB - Awaiting selling price decision`,
      message_type: 'system',
      stage: 'selling_price_pending',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'Final payment posted - selling price decision required', data: { pay_number: payNumber, grand_total: totals.grandTotal } });
  } catch (error) {
    console.error('Post final payment error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const closePurchaseRequest = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.INVENTORY, ROLE.ACCOUNTANT, ROLE.ADMIN, ROLE.MANAGER], 'Close purchase request')) return;
    const { id } = req.params;
    const { note } = req.body;
    const userId = req.user?.users_id || 1;
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    if (!enforceTransition(res, existing.status, STATUS.CLOSED)) return;

    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: STATUS.CLOSED,
      closed_at: db.fn.now(),
      closed_by: userId,
      updated_at: db.fn.now(),
      notes: note ? `${existing.notes || ''}\n${note}` : existing.notes,
    });
await createAuditLog('purchase_request', id, 'closed', userId, { status: previousStatus }, { status: STATUS.CLOSED }, req);
    await createStatusHistory(id, previousStatus, STATUS.CLOSED, userId, note || 'Request closed');
    
    // System message - audit only
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Purchase request closed`,
      message_type: 'system',
      stage: 'completed',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
return res.json({ success: true, message: 'Purchase request closed' });
  } catch (error) {
    console.error('Close purchase request error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Selling Price Decision - Step 1: Propose selling price (for selling_price_pending stage)
const proposeSellingPrice = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      wholesale_price,
      retail_price,
      margin_percent,
      price_notes,
    } = req.body;
    const userId = req.user?.users_id || 1;
    const userRole = req.user?.role;
    
    if (!['procurement', 'accountant', 'manager', 'admin'].includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    
    // Allow proposing if in selling_price_pending or if previously rejected
    const validStatuses = [STATUS.SELLING_PRICE_PENDING, STATUS.READY_TO_RECEIVE];
    const canPropose = existing.selling_price_status === 'proposed' || 
                       existing.selling_price_status === 'rejected' ||
                       validStatuses.includes(existing.status);
    
    if (!canPropose && existing.selling_price_status === 'approved') {
      return res.status(400).json({ success: false, message: 'Price already approved - cannot change' });
    }
    
    // Calculate margin if not provided
    const purchasePrice = round2(existing.grand_total || existing.total_amount);
    const suggestedRetail = retail_price || round2(purchasePrice * (1 + (margin_percent || 20) / 100));
    const calculatedMargin = margin_percent || round2(((suggestedRetail - purchasePrice) / purchasePrice) * 100);
    
    const previousStatus = existing.status;
    const oldValues = {
      wholesale_price: existing.wholesale_price,
      retail_price: existing.retail_price,
      margin_percent: existing.margin_percent
    };
    
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: STATUS.READY_TO_RECEIVE,
      wholesale_price: round2(wholesale_price || suggestedRetail * 0.9),
      retail_price: round2(retail_price || suggestedRetail),
      margin_percent: round2(margin_percent || calculatedMargin),
      price_notes: price_notes || null,
      selling_price_proposed_at: db.fn.now(),
      selling_price_proposed_by: userId,
      selling_price_status: 'proposed',
      is_price_locked: false, // Not locked until manager approval
      updated_at: db.fn.now(),
    });
    
    await createAuditLog('purchase_request', id, 'selling_price_proposed', userId, 
      { status: previousStatus, ...oldValues }, 
      { wholesale_price: round2(wholesale_price || suggestedRetail * 0.9), retail_price: round2(retail_price || suggestedRetail), margin_percent: round2(margin_percent || calculatedMargin), proposed_by: userId }, req);
    await createStatusHistory(id, previousStatus, STATUS.READY_TO_RECEIVE, userId, 
      price_notes || `Selling price proposed: Retail ${round2(retail_price || suggestedRetail)} ETB (${round2(margin_percent || calculatedMargin)}% margin)`);

    // System message
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Selling price PROPOSED: Wholesale ${round2(wholesale_price || suggestedRetail * 0.9)} ETB, Retail ${round2(retail_price || suggestedRetail)} ETB, Margin ${round2(margin_percent || calculatedMargin)}% - Awaiting manager approval`,
      message_type: 'system',
      stage: 'ready_to_receive',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    return res.json({ 
      success: true, 
      message: 'Selling price proposed - awaiting manager approval',
      data: {
        wholesale_price: round2(wholesale_price || suggestedRetail * 0.9),
        retail_price: round2(retail_price || suggestedRetail),
        margin_percent: round2(margin_percent || calculatedMargin),
        status: 'proposed'
      }
    });
  } catch (error) {
    console.error('Propose selling price error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Selling Price Decision - Step 2: Manager approves selling price - FINAL locks price
const approveSellingPrice = async (req, res) => {
  try {
    const { id } = req.params;
    const { approved, approval_notes } = req.body;
    const userId = req.user?.users_id || 1;
    const userRole = req.user?.role;
    
    // Only manager can approve final selling price
    if (!['manager', 'admin'].includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Only manager can approve final selling price' });
    }
    
    const existing = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!existing) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    
    // Must have proposed price first
    if (existing.selling_price_status !== 'proposed') {
      return res.status(400).json({ success: false, message: 'No pending selling price proposal to approve' });
    }

    if (!approved) {
      // Rejection - send back for revision
      const oldValues = {
        wholesale_price: existing.wholesale_price,
        retail_price: existing.retail_price,
        margin_percent: existing.margin_percent
      };
      
      await db('purchase_requests').where('purchase_request_id', id).update({
        selling_price_status: 'rejected',
        price_notes: approval_notes || 'Rejected - please revise',
        updated_at: db.fn.now(),
      });
      
      await createAuditLog('purchase_request', id, 'selling_price_rejected', userId, 
        { selling_price_status: 'proposed', ...oldValues }, 
        { selling_price_status: 'rejected', rejection_reason: approval_notes }, req);
      await createStatusHistory(id, STATUS.READY_TO_RECEIVE, STATUS.READY_TO_RECEIVE, userId, 
        `Selling price rejected: ${approval_notes || 'Please revise and resubmit'}`);
      
      await db('purchase_request_messages').insert({
        purchase_request_id: id,
        user_id: userId,
        message: `Selling price REJECTED by manager: ${approval_notes || 'Please revise and resubmit'}`,
        message_type: 'system',
        stage: 'ready_to_receive',
        is_system_message: true,
        created_at: db.fn.now(),
        updated_at: db.fn.now(),
      });
      
      return res.json({ success: true, message: 'Selling price rejected', status: 'rejected' });
    }

    // Approval - LOCK PRICE
    const previousStatus = existing.status;
    await db('purchase_requests').where('purchase_request_id', id).update({
      selling_price_status: 'approved',
      is_price_locked: true,
      selling_price_approved_at: db.fn.now(),
      selling_price_approved_by: userId,
      price_approval_notes: approval_notes || null,
      updated_at: db.fn.now(),
    });
    
    await createAuditLog('purchase_request', id, 'selling_price_approved', userId, 
      { status: previousStatus, is_price_locked: false }, 
      { status: STATUS.RECEIVED, is_price_locked: true, approved_by: userId }, req);
    await createStatusHistory(id, previousStatus, STATUS.RECEIVED, userId, 
      `Selling price approved and LOCKED: Retail ${existing.retail_price} ETB - Stock can now be received`);

    // System message
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `SELLING PRICE APPROVED AND LOCKED: Retail ${existing.retail_price} ETB, Margin ${existing.margin_percent}% - Stock entry now permitted`,
      message_type: 'system',
      stage: 'received',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    return res.json({ 
      success: true, 
      message: 'Selling price approved and locked - stock can now be received',
      data: { 
        status: 'approved',
        is_price_locked: true,
        retail_price: existing.retail_price,
        wholesale_price: existing.wholesale_price,
        margin_percent: existing.margin_percent
      }
    });
  } catch (error) {
    console.error('Approve selling price error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Update purchase request item
 */
const updatePurchaseRequestItem = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.ACCOUNTANT, ROLE.PROCUREMENT, ROLE.ADMIN, ROLE.MANAGER], 'Update purchase request item')) return;

    const { requestId, itemId } = req.params;
    const { unit_cost, total_cost, notes } = req.body;
    const userId = req.user?.users_id || 1;

    const existing = await db('purchase_request_items')
      .where('purchase_request_item_id', itemId)
      .andWhere('purchase_request_id', requestId)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    const previousValues = {
      unit_cost: existing.unit_cost,
      total_cost: existing.total_cost,
    };

    // Update item
    await db('purchase_request_items')
      .where('purchase_request_item_id', itemId)
      .update({
        unit_cost: unit_cost !== undefined ? unit_cost : existing.unit_cost,
        total_cost: total_cost !== undefined ? total_cost : existing.total_cost,
        notes: notes !== undefined ? notes : existing.notes,
      });

    // Create audit log
    await createAuditLog('purchase_request_item', itemId, 'updated', userId,
      previousValues,
      { unit_cost, total_cost, notes },
      req
    );

    // Recalculate request total
    const requestItems = await db('purchase_request_items')
      .where('purchase_request_id', requestId);
    
    const newTotal = requestItems.reduce((sum, item) => sum + (item.total_cost || 0), 0);
    
    await db('purchase_requests')
      .where('purchase_request_id', requestId)
      .update({
        total_amount: newTotal,
        updated_at: db.fn.now(),
      });

    const item = await db('purchase_request_items')
      .where('purchase_request_item_id', itemId)
      .first();

    res.json({
      success: true,
      message: 'Item updated successfully',
      data: item,
    });
  } catch (error) {
    console.error('Update item error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Cancel purchase request
 */
const cancelPurchaseRequest = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.INVENTORY, ROLE.ACCOUNTANT, ROLE.PROCUREMENT, ROLE.ADMIN, ROLE.MANAGER], 'Cancel purchase request')) return;

    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user?.users_id || 1;

    const existing = await db('purchase_requests')
      .where('purchase_request_id', id)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    if (!enforceTransition(res, existing.status, STATUS.CANCELLED)) return;

    const previousStatus = existing.status;

    await db('purchase_requests')
      .where('purchase_request_id', id)
      .update({
        status: STATUS.CANCELLED,
        notes: `${existing.notes || ''}\n\nCancellation reason: ${reason || 'No reason provided'}`,
        updated_at: db.fn.now(),
      });

    // Create audit log
    await createAuditLog('purchase_request', id, 'cancelled', userId,
      { status: previousStatus },
      { status: STATUS.CANCELLED },
      req
    );
    await createStatusHistory(id, previousStatus, STATUS.CANCELLED, userId, reason || 'Cancelled');

    res.json({
      success: true,
      message: 'Purchase request cancelled',
    });
  } catch (error) {
    console.error('Cancel purchase request error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Upload payment evidence (screenshot) for a purchase request
 */
const uploadPaymentEvidence = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.ACCOUNTANT, ROLE.ADMIN, ROLE.MANAGER], 'Upload payment evidence')) return;

    const { id } = req.params;
    const { payment_type, description } = req.body;
    const userId = req.user?.users_id || 1;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    if (!payment_type || !['advance', 'final'].includes(payment_type)) {
      return res.status(400).json({ success: false, message: 'payment_type must be "advance" or "final"' });
    }

    const existing = await db('purchase_requests')
      .where('purchase_request_id', id)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    const evidencePath = `/uploads/${req.file.filename}`;

    // Store in payment_evidence table
    const hasTable = await db.schema.hasTable('payment_evidence');
    if (!hasTable) {
      await db.schema.createTable('payment_evidence', (t) => {
        t.increments('payment_evidence_id').primary();
        t.integer('purchase_request_id').unsigned().notNullable();
        t.enum('payment_type', ['advance', 'final']).notNullable();
        t.string('evidence_url', 500).notNullable();
        t.string('description', 500).nullable();
        t.integer('uploaded_by').unsigned().nullable();
        t.timestamp('uploaded_at').defaultTo(db.fn.now());
      });
    }

    const [evidenceId] = await db('payment_evidence').insert({
      purchase_request_id: id,
      payment_type,
      evidence_url: evidencePath,
      description: description || `${payment_type === 'advance' ? 'Advance' : 'Final'} payment evidence`,
      uploaded_by: userId,
      uploaded_at: db.fn.now(),
    });

    await createAuditLog('payment_evidence', evidenceId, 'uploaded', userId, null, {
      purchase_request_id: id,
      payment_type,
      evidence_url: evidencePath,
    }, req);

    res.status(201).json({
      success: true,
      message: 'Payment evidence uploaded successfully',
      data: {
        payment_evidence_id: evidenceId,
        evidence_url: evidencePath,
        payment_type,
      },
    });
  } catch (error) {
    console.error('Upload payment evidence error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Get inspection data (stock receipt) for a purchase request
 */
const getInspectionData = async (req, res) => {
  try {
    const { id } = req.params;

    const receipt = await db('stock_receipts as sr')
      .select(
        'sr.*',
        'u.username as received_by_name'
      )
      .leftJoin('users as u', 'sr.received_by', 'u.users_id')
      .where('sr.purchase_request_id', id)
      .orderBy('sr.created_at', 'desc')
      .first();

    if (!receipt) {
      return res.json({ success: true, data: null, message: 'No inspection data found' });
    }

    // Get receipt items with expected vs received quantities
    const items = await db('stock_receipt_items as sri')
      .select(
        'sri.*',
        'pri.requested_quantity as expected_quantity',
        'pri.product_name',
        'pri.unit_cost',
        'pv.sku as variant_sku'
      )
      .leftJoin('purchase_request_items as pri', 'sri.purchase_request_item_id', 'pri.purchase_request_item_id')
      .leftJoin('product_variants as pv', 'sri.variant_id', 'pv.variant_id')
      .where('sri.stock_receipt_id', receipt.stock_receipt_id);

    // Calculate inspection summary
    const summary = {
      totalExpected: items.reduce((sum, item) => sum + Number(item.expected_quantity || 0), 0),
      totalReceived: items.reduce((sum, item) => sum + Number(item.received_quantity || 0), 0),
      totalDamaged: items.reduce((sum, item) => sum + Number(item.damaged_quantity || 0), 0),
      totalMissing: items.reduce((sum, item) => sum + Number(item.missing_quantity || 0), 0),
      totalGoodQuantity: items.reduce((sum, item) => sum + Number(item.received_quantity || 0) - Number(item.damaged_quantity || 0), 0),
      inspectedAmount: items.reduce((sum, item) => {
        const goodQty = Number(item.received_quantity || 0) - Number(item.damaged_quantity || 0);
        return sum + (goodQty * Number(item.unit_cost || 0));
      }, 0),
      hasDiscrepancies: items.some(item =>
        Number(item.damaged_quantity || 0) > 0 || Number(item.missing_quantity || 0) > 0
      ),
    };

    // Get payment evidence
    const hasEvidenceTable = await db.schema.hasTable('payment_evidence');
    let evidence = [];
    if (hasEvidenceTable) {
      evidence = await db('payment_evidence')
        .where('purchase_request_id', id)
        .orderBy('uploaded_at', 'desc');
    }

    res.json({
      success: true,
      data: {
        receipt: {
          ...receipt,
          items,
          summary,
        },
        payment_evidence: evidence,
      },
    });
  } catch (error) {
    console.error('Get inspection data error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getPurchaseRequestHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const request = await db('purchase_requests')
      .where('purchase_request_id', id)
      .first();
    if (!request) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    let statusHistory = [];
    if (await db.schema.hasTable('purchase_request_status_history')) {
      statusHistory = await db('purchase_request_status_history as h')
        .select(
          'h.history_id',
          'h.from_status',
          'h.to_status',
          'h.note',
          'h.changed_at',
          'u.username as changed_by_name'
        )
        .leftJoin('users as u', 'h.changed_by', 'u.users_id')
        .where('h.purchase_request_id', id)
        .orderBy('h.changed_at', 'asc');
    }

    let auditLogs = [];
    if (await db.schema.hasTable('audit_logs')) {
      auditLogs = await db('audit_logs as a')
        .select(
          'a.audit_log_id',
          'a.action',
          'a.previous_value',
          'a.new_value',
          'a.created_at',
          'u.username as performed_by_name'
        )
        .leftJoin('users as u', 'a.performed_by', 'u.users_id')
        .where('a.entity_type', 'purchase_request')
        .andWhere('a.entity_id', id)
        .orderBy('a.created_at', 'asc');
    }

    return res.json({
      success: true,
      data: {
        purchase_request_id: Number(id),
        request_number: request.request_number,
        status_history: statusHistory,
        audit_logs: auditLogs,
      },
    });
  } catch (error) {
    console.error('Get purchase request history error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const sendPurchaseRequestCommunication = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.ADMIN, ROLE.MANAGER, ROLE.PROCUREMENT], 'Contacting supplier')) return;
    const { id } = req.params;
    const { channel, message, subject, supplier_contact, status, metadata } = req.body || {};
    const normalizedChannel = String(channel || '').toLowerCase();
    const senderId = req.user?.users_id || req.user?.id || null;

    if (!SUPPLIER_COMM_CHANNELS.includes(normalizedChannel)) {
      return res.status(400).json({
        success: false,
        message: `Invalid channel. Allowed: ${SUPPLIER_COMM_CHANNELS.join(', ')}`,
      });
    }

    if (!String(message || '').trim()) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }

    const request = await db('purchase_requests')
      .where('purchase_request_id', id)
      .first();
    if (!request) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    const insertResult = await db('purchase_request_communications')
      .insert({
        purchase_request_id: Number(id),
        channel: normalizedChannel,
        subject: subject ? String(subject).trim() : null,
        message: String(message).trim(),
        supplier_contact: supplier_contact ? String(supplier_contact).trim() : null,
        sent_by: senderId,
        sent_at: db.fn.now(),
        status: status ? String(status).trim().toLowerCase() : 'sent',
        metadata: metadata ? JSON.stringify(metadata) : null,
      });

    const insertedId = Array.isArray(insertResult) ? insertResult[0] : insertResult;
    const communication = await db('purchase_request_communications')
      .where('communication_id', insertedId)
      .first();
    await createAuditLog(
      'purchase_request',
      Number(id),
      'supplier_communication_sent',
      senderId,
      null,
      {
        channel: normalizedChannel,
        subject: subject || null,
        supplier_contact: supplier_contact || null,
      },
      req
    );

    return res.status(201).json({
      success: true,
      message: 'Supplier communication logged.',
      data: communication,
    });
  } catch (error) {
    console.error('Send supplier communication error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getPurchaseRequestCommunications = async (req, res) => {
  try {
    const { id } = req.params;
    const request = await db('purchase_requests')
      .where('purchase_request_id', id)
      .first();
    if (!request) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    const rows = await db('purchase_request_communications as c')
      .leftJoin('users as u', 'c.sent_by', 'u.users_id')
      .select(
        'c.communication_id',
        'c.purchase_request_id',
        'c.channel',
        'c.subject',
        'c.message',
        'c.supplier_contact',
        'c.sent_by',
        'u.username as sent_by_name',
        'c.sent_at',
        'c.status',
        'c.supplier_reply',
        'c.reply_at',
        'c.metadata',
        'c.created_at',
        'c.updated_at'
      )
      .where('c.purchase_request_id', Number(id))
      .orderBy('c.sent_at', 'desc')
      .orderBy('c.communication_id', 'desc');

    return res.json({
      success: true,
      data: rows.map((row) => ({
        ...row,
        metadata: row?.metadata ? (() => {
          try { return JSON.parse(row.metadata); } catch (error) { return null; }
        })() : null,
      })),
    });
  } catch (error) {
    console.error('Get supplier communications error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const recordSupplierCommunicationReply = async (req, res) => {
  try {
    if (!enforceRole(req, res, [ROLE.ADMIN, ROLE.MANAGER, ROLE.PROCUREMENT], 'Recording supplier reply')) return;
    const { id, communicationId } = req.params;
    const { supplier_reply, status } = req.body || {};
    const actorId = req.user?.users_id || req.user?.id || null;

    if (!String(supplier_reply || '').trim()) {
      return res.status(400).json({ success: false, message: 'supplier_reply is required.' });
    }

    const existing = await db('purchase_request_communications')
      .where({
        communication_id: Number(communicationId),
        purchase_request_id: Number(id),
      })
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Communication entry not found.' });
    }

    await db('purchase_request_communications')
      .where({
        communication_id: Number(communicationId),
        purchase_request_id: Number(id),
      })
      .update({
        supplier_reply: String(supplier_reply).trim(),
        reply_at: db.fn.now(),
        status: status ? String(status).trim().toLowerCase() : 'responded',
        updated_at: db.fn.now(),
      });

    await createAuditLog(
      'purchase_request',
      Number(id),
      'supplier_communication_reply_recorded',
      actorId,
      null,
      {
        communication_id: Number(communicationId),
      },
      req
    );

    const updated = await db('purchase_request_communications')
      .where({
        communication_id: Number(communicationId),
        purchase_request_id: Number(id),
      })
      .first();

    return res.json({
      success: true,
      message: 'Supplier reply recorded.',
      data: updated,
    });
  } catch (error) {
    console.error('Record supplier communication reply error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
 
// Message handler functions - defined before exports
const getPurchaseRequestMessages = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const messages = await db('purchase_request_messages as m')
      .select('m.message_id', 'm.purchase_request_id', 'm.user_id', 'm.message', 'm.attachment_url', 'm.is_system_message', 'm.parent_message_id', 'm.message_type', 'm.stage', 'm.created_at', 'u.username', 'u.role', 'u.email')
      .leftJoin('users as u', 'm.user_id', 'u.users_id')
      .where('m.purchase_request_id', id)
      .orderBy('m.created_at', 'asc')
      .limit(parseInt(limit))
      .offset((parseInt(page) - 1) * parseInt(limit));
    const count = await db('purchase_request_messages').where('purchase_request_id', id).count('* as total').first();
    return res.json({ success: true, data: messages, pagination: { page: parseInt(page), limit: parseInt(limit), total: count?.total || 0 } });
  } catch (error) {
    console.error('Get purchase request messages error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const addPurchaseRequestMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { message, attachment_url, parent_message_id, message_type = 'comment', stage, is_system_message = false } = req.body;
    const userId = req.user?.users_id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!message || !message.trim()) return res.status(400).json({ success: false, message: 'Message is required' });
    const purchaseRequest = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!purchaseRequest) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    const [messageId] = await db('purchase_request_messages').insert({ 
      purchase_request_id: id, 
      user_id: userId, 
      message: message.trim(), 
      attachment_url: attachment_url || null, 
      parent_message_id: parent_message_id || null, 
      message_type, 
      stage: stage || purchaseRequest.status || 'negotiation',
      is_system_message, 
      created_at: db.fn.now(), 
      updated_at: db.fn.now() 
    });
    const createdMessage = await db('purchase_request_messages as m')
      .select('m.message_id', 'm.purchase_request_id', 'm.user_id', 'm.message', 'm.attachment_url', 'm.is_system_message', 'm.parent_message_id', 'm.message_type', 'm.stage', 'm.created_at', 'u.username', 'u.role', 'u.email')
      .leftJoin('users as u', 'm.user_id', 'u.users_id')
      .where('m.message_id', messageId)
      .first();
    return res.status(201).json({ success: true, message: 'Message added successfully', data: createdMessage });
  } catch (error) {
    console.error('Add purchase request message error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const deletePurchaseRequestMessage = async (req, res) => {
  try {
    const { id, messageId } = req.params;
    const userId = req.user?.users_id;
    const userRole = req.user?.role;
    const message = await db('purchase_request_messages').where({ message_id: messageId, purchase_request_id: id }).first();
    if (!message) return res.status(404).json({ success: false, message: 'Message not found' });
    if (message.user_id !== userId && !['admin', 'manager'].includes(userRole)) return res.status(403).json({ success: false, message: 'You can only delete your own messages' });
    await db('purchase_request_messages').where('message_id', messageId).del();
    return res.json({ success: true, message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Delete purchase request message error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
  
const getPriceDecision = async (req, res) => {
  try {
    const { id } = req.params;
    const decision = await db('purchase_request_price_decisions')
      .where('purchase_request_id', id)
      .orderBy('created_at', 'desc')
      .first();
    if (!decision) {
      return res.json({ success: true, data: null });
    }
    const decidedByUser = decision.decided_by 
      ? await db('users').where('users_id', decision.decided_by).first() 
      : null;
    return res.json({ 
      success: true, 
      data: { ...decision, decided_by_name: decidedByUser?.username || null } 
    });
  } catch (error) {
    console.error('Get price decision error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const suggestPriceDecision = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      old_cost, new_cost, old_retail, suggested_retail, margin_percent, notes 
    } = req.body;
    const userId = req.user?.users_id;
    const userRole = req.user?.role;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    
    const request = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!request) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    
    if (!['reconciled', 'final_payment', 'ready_to_receive'].includes(request.status)) {
      return res.status(400).json({ success: false, message: 'Price decision is only available after reconciliation' });
    }
    
    const existingDecision = await db('purchase_request_price_decisions')
      .where('purchase_request_id', id)
      .whereIn('decision_status', ['pending', 'suggested'])
      .first();
    
    if (existingDecision) {
      await db('purchase_request_price_decisions')
        .where('price_decision_id', existingDecision.price_decision_id)
        .update({
          old_cost,
          new_cost,
          old_retail,
          suggested_retail,
          margin_percent,
          decision_status: 'suggested',
          decision_notes: notes,
          updated_at: db.fn.now(),
        });
      
      await db('purchase_request_messages').insert({
        purchase_request_id: id,
        user_id: userId,
        message: `Price decision recorded: Cost ${new_cost}, Retail ${suggested_retail}, Margin ${margin_percent}%`,
        message_type: 'system',
        stage: 'reconciled',
        is_system_message: true,
        created_at: db.fn.now(),
        updated_at: db.fn.now(),
      });
      
      return res.json({ success: true, message: 'Price suggestion updated' });
    }
    
    const [decisionId] = await db('purchase_request_price_decisions').insert({
      purchase_request_id: id,
      old_cost,
      new_cost,
      old_retail,
      suggested_retail,
      margin_percent,
      decision_status: 'suggested',
      decision_notes: notes,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Price decision recorded: Cost ${new_cost}, Retail ${suggested_retail}, Margin ${margin_percent}%`,
      message_type: 'system',
      stage: 'reconciled',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.status(201).json({ success: true, message: 'Price suggestion created' });
  } catch (error) {
    console.error('Suggest price decision error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const approvePriceDecision = async (req, res) => {
  try {
    const { id } = req.params;
    const { final_retail, notes } = req.body;
    const userId = req.user?.users_id;
    const userRole = req.user?.role;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!['manager', 'admin'].includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Only managers can approve price decisions' });
    }
    
    const decision = await db('purchase_request_price_decisions')
      .where('purchase_request_id', id)
      .where('decision_status', 'suggested')
      .orderBy('created_at', 'desc')
      .first();
      
    if (!decision) return res.status(404).json({ success: false, message: 'No pending price decision to approve' });
    
    await db('purchase_request_price_decisions')
      .where('price_decision_id', decision.price_decision_id)
      .update({
        final_retail,
        decision_status: 'approved',
        decided_by: userId,
        decision_notes: notes,
        decided_at: db.fn.now(),
        updated_at: db.fn.now(),
      });
    
const approver = await db('users').where('users_id', userId).first();
    
    const priceSummary = `Pricing decision approved by ${approver?.username || 'Manager'}: Cost ${decision.new_cost}, Retail ${final_retail}, Margin ${decision.margin_percent}%`;
    
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: priceSummary,
      message_type: 'system',
      stage: 'reconciled',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'Price decision approved' });
  } catch (error) {
    console.error('Approve price decision error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const rejectPriceDecision = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    const userId = req.user?.users_id;
    const userRole = req.user?.role;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!['manager', 'admin'].includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Only managers can reject price decisions' });
    }
    
    const decision = await db('purchase_request_price_decisions')
      .where('purchase_request_id', id)
      .where('decision_status', 'suggested')
      .orderBy('created_at', 'desc')
      .first();
      
    if (!decision) return res.status(404).json({ success: false, message: 'No pending price decision to reject' });
    
    await db('purchase_request_price_decisions')
      .where('price_decision_id', decision.price_decision_id)
      .update({
        decision_status: 'rejected',
        decided_by: userId,
        decision_notes: notes,
        decided_at: db.fn.now(),
        updated_at: db.fn.now(),
      });
    
    const rejecter = await db('users').where('users_id', userId).first();
    
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Price decision rejected by ${rejecter?.username || 'Manager'}: ${notes || 'Review required'}`,
      message_type: 'system',
      stage: 'reconciled',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'Price decision rejected' });
  } catch (error) {
    console.error('Reject price decision error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const reopenPriceDecision = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    const userId = req.user?.users_id;
    const userRole = req.user?.role;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!['manager', 'admin'].includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Only managers can reopen price decisions' });
    }
    
    const decision = await db('purchase_request_price_decisions')
      .where('purchase_request_id', id)
      .where('decision_status', 'approved')
      .orderBy('created_at', 'desc')
      .first();
      
    if (!decision) return res.status(404).json({ success: false, message: 'No approved price decision to reopen' });
    
    await db('purchase_request_price_decisions')
      .where('price_decision_id', decision.price_decision_id)
      .update({
        decision_status: 'suggested',
        decided_by: null,
        decision_notes: notes || 'Reopened by manager for revision',
        decided_at: null,
        updated_at: db.fn.now(),
      });
    
    const reopenUser = await db('users').where('users_id', userId).first();
    
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `🔄 Price decision reopened by ${reopenUser?.username || 'Manager'}: ${notes || 'Please review and resubmit'}`,      message_type: 'system',
      stage: 'reconciled',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'Price decision reopened' });
  } catch (error) {
    console.error('Reopen price decision error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Get all supplier offers for a purchase request
const getSupplierOffers = async (req, res) => {
  try {
    const { id } = req.params;
    const offers = await db('supplier_offers as so')
      .select(
        'so.*',
        's.name as supplier_name',
        's.email as supplier_email',
        's.phone as supplier_phone',
        'u.username as accepted_by_name'
      )
      .leftJoin('suppliers as s', 'so.supplier_id', 's.supplier_id')
      .leftJoin('users as u', 'so.accepted_by', 'u.users_id')
      .where('so.purchase_request_id', id)
      .orderBy('so.created_at', 'desc');
    
    // Parse tiered_pricing and add has_bulk_pricing flag
    const parsedOffers = offers.map(offer => {
      if (offer.tiered_pricing) {
        offer.tiered_pricing = typeof offer.tiered_pricing === 'string' 
          ? JSON.parse(offer.tiered_pricing) 
          : offer.tiered_pricing;
        offer.has_bulk_pricing = true;
      } else {
        offer.has_bulk_pricing = false;
        offer.tiered_pricing = [];
      }
      return offer;
    });
    
    return res.json({ success: true, data: parsedOffers });
  } catch (error) {
    console.error('Get supplier offers error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Create a new supplier offer
const createSupplierOffer = async (req, res) => {
  try {
    const { id } = req.params;
    const { supplier_id, offered_price, delivery_days, payment_terms, notes, has_bulk_pricing, tiered_pricing } = req.body;
    const userId = req.user?.users_id;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!supplier_id || !offered_price) {
      return res.status(400).json({ success: false, message: 'Supplier and price are required' });
    }
    
    const request = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!request) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    
    const [offerId] = await db('supplier_offers').insert({
      purchase_request_id: id,
      supplier_id,
      offered_price,
      delivery_days: delivery_days || null,
      payment_terms: payment_terms || null,
      notes: notes || null,
      tiered_pricing: has_bulk_pricing ? JSON.stringify(tiered_pricing) : null,
      status: 'pending',
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    // Post system message to chat
    const supplier = await db('suppliers').where('supplier_id', supplier_id).first();
    const bulkMsg = has_bulk_pricing ? ` with ${tiered_pricing?.length || 0} bulk tiers` : '';
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Supplier offer recorded: ${supplier?.name || 'Supplier'}, Price ${offered_price} ETB, Delivery ${delivery_days || 'N/A'} days${bulkMsg}`,
      message_type: 'system',
      stage: request.status,
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    const created = await db('supplier_offers as so')
      .select('so.*', 's.name as supplier_name')
      .leftJoin('suppliers as s', 'so.supplier_id', 's.supplier_id')
      .where('so.id', offerId)
      .first();
    
    // Parse tiered_pricing for response
    if (created?.tiered_pricing) {
      created.tiered_pricing = JSON.parse(created.tiered_pricing);
      created.has_bulk_pricing = true;
    }
    
    return res.status(201).json({ success: true, message: 'Offer recorded', data: created });
  } catch (error) {
    console.error('Create supplier offer error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Accept a supplier offer
const acceptSupplierOffer = async (req, res) => {
  try {
    const { id, offerId } = req.params;
    const { delivery_location, transport } = req.body;
    const userId = req.user?.users_id;
    const userRole = req.user?.role || 'procurement';
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    
    const offer = await db('supplier_offers').where({ id: offerId, purchase_request_id: id }).first();
    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });
    
    if (offer.status === 'accepted') {
      return res.status(400).json({ success: false, message: 'Offer already accepted' });
    }
    
    // Check if price exceeds budget - require approval
    const request = await db('purchase_requests').where('purchase_request_id', id).first();
    const budgetMax = request.budget_max_price || 0;
    const requiresApproval = budgetMax > 0 && offer.offered_price > budgetMax;
    
    // If requires approval (price over budget), only notify - don't create PO yet
    if (requiresApproval) {
      // Mark offer as pending_approval
      await db('supplier_offers').where('id', offerId).update({
        status: 'pending_approval',
        updated_at: db.fn.now(),
      });
      
      const supplier = await db('suppliers').where('supplier_id', offer.supplier_id).first();
      
      // Post system message to chat
      await db('purchase_request_messages').insert({
        purchase_request_id: id,
        user_id: userId,
        message: `⚠️ Price exceeds budget! Offer from ${supplier?.name}: ${offer.offered_price} ETB (Budget: ${budgetMax} ETB). Approval required from Accountant/Manager.`,
        message_type: 'system',
        stage: 'negotiating',
        is_system_message: true,
        created_at: db.fn.now(),
        updated_at: db.fn.now(),
      });
      
      // Create notification for accountant and manager
      const notificationMsg = `Price approval required: ${request.request_number} from ${supplier?.name} - ${offer.offered_price} ETB exceeds budget of ${budgetMax} ETB`;
      
      const usersToNotify = await db('users').whereIn('role', ['accountant', 'admin', 'manager']).select('users_id');
      for (const u of usersToNotify) {
        await db('notifications').insert({
          user_id: u.users_id,
          title: 'Price Approval Required',
          message: notificationMsg,
          type: 'price_approval',
          reference_type: 'purchase_request',
          reference_id: id,
          created_at: db.fn.now(),
        });
      }
      
      return res.json({ 
        success: true, 
        message: 'Price exceeds budget - sent for approval',
        data: { requires_approval: true, offer_id: offerId }
      });
    }
    
    // Within budget - proceed to create PO
    // Accept this offer and reject others
    await db('supplier_offers').where('purchase_request_id', id).update({ status: 'rejected', updated_at: db.fn.now() });
    await db('supplier_offers').where('id', offerId).update({
      status: 'accepted',
      accepted_by: userId,
      accepted_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    const supplier = await db('suppliers').where('supplier_id', offer.supplier_id).first();
    const user = await db('users').where('users_id', userId).first();
    
    // Post system message to chat
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `✅ Supplier offer accepted: ${supplier?.name || 'Supplier'}, Price ${offer.offered_price} ETB, Delivery ${offer.delivery_days || 'N/A'} days, Payment ${offer.payment_terms || 'Negotiated'}`,
      message_type: 'system',
      stage: 'negotiating',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    // Create PO for accepted offer (update status)
    await db('purchase_requests').where('purchase_request_id', id).update({
      status: 'po_created',
      negotiated_price: offer.offered_price,
      updated_at: db.fn.now(),
    });

    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `RFQ notification sent to supplier via email`,
      message_type: 'system',
      stage: 'negotiating',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    return res.json({ success: true, message: 'Offer accepted, supplier notified' });
  } catch (error) {
    console.error('Accept supplier offer error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Reject a supplier offer
const rejectSupplierOffer = async (req, res) => {
  try {
    const { id, offerId } = req.params;
    const { reason } = req.body;
    const userId = req.user?.users_id;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    
    const offer = await db('supplier_offers').where({ id: offerId, purchase_request_id: id }).first();
    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });
    
    await db('supplier_offers').where('id', offerId).update({
      status: 'rejected',
      notes: reason ? `${offer.notes || ''}\nRejection reason: ${reason}` : offer.notes,
      updated_at: db.fn.now(),
    });
    
    const supplier = await db('suppliers').where('supplier_id', offer.supplier_id).first();
    
    // Post system message
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Supplier offer rejected: ${supplier?.name || 'Supplier'}, Reason: ${reason || 'Does not meet requirements'}`,
      message_type: 'system',
      stage: 'negotiating',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'Offer rejected' });
  } catch (error) {
    console.error('Reject supplier offer error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// ==================== RFQ (Request for Quote) ====================

const getRFQ = async (req, res) => {
  try {
    const { id } = req.params;
    const rfq = await db('request_for_quotes')
      .where('purchase_request_id', id)
      .orderBy('created_at', 'desc')
      .first();
    return res.json({ success: true, data: rfq });
  } catch (error) {
    console.error('Get RFQ error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const createRFQ = async (req, res) => {
  try {
    const { id } = req.params;
    const { delivery_location, required_date, payment_terms, additional_notes } = req.body;
    const userId = req.user?.users_id;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    
    const request = await db('purchase_requests').where('purchase_request_id', id).first();
    if (!request) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    
    // Generate RFQ number
    const rfqCount = await db('request_for_quotes').count('* as count').first();
    const rfqNumber = `RFQ-${Date.now()}-${(rfqCount?.count || 0) + 1}`;
    
    // Build product list from request items
    const items = await db('purchase_request_items').where('purchase_request_id', id).first();
    const allItems = await db('purchase_request_items').where('purchase_request_id', id).select('product_name', 'requested_quantity');
    const productList = allItems.map(item => `${item.product_name} - Qty: ${item.requested_quantity}`).join('\n');
    
    const [rfqId] = await db('request_for_quotes').insert({
      purchase_request_id: id,
      rfq_number: rfqNumber,
      product_list: productList,
      delivery_location: delivery_location || request.branch_name,
      required_date: required_date || null,
      payment_terms: payment_terms || null,
      additional_notes: additional_notes || null,
      status: 'draft',
      created_by: userId,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    // System message
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `RFQ document created: ${rfqNumber}`,
      message_type: 'system',
      stage: 'negotiating',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    const rfq = await db('request_for_quotes').where('id', rfqId).first();
    return res.status(201).json({ success: true, message: 'RFQ created', data: rfq });
  } catch (error) {
    console.error('Create RFQ error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const sendRFQ = async (req, res) => {
  try {
    const { id } = req.params;
    const { sent_via } = req.body; // email, whatsapp, sms, manual
    const userId = req.user?.users_id;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    
    const rfq = await db('request_for_quotes').where('purchase_request_id', id).orderBy('created_at', 'desc').first();
    if (!rfq) return res.status(404).json({ success: false, message: 'No RFQ found' });
    
    await db('request_for_quotes').where('id', rfq.id).update({
      status: 'sent',
      sent_via: sent_via || 'manual',
      sent_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    // System message
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `📨 RFQ ${rfq.rfq_number} sent via ${sent_via || 'manual'}`,
      message_type: 'system',
      stage: 'negotiating',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'RFQ sent' });
  } catch (error) {
    console.error('Send RFQ error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// ==================== Price Review Request ====================

const getPriceReviewRequests = async (req, res) => {
  try {
    const { id } = req.params;
    const requests = await db('price_review_requests as prr')
      .select(
        'prr.*',
        'u1.username as requested_by_name',
        'u2.username as reviewed_by_name',
        'u3.username as approved_by_name'
      )
      .leftJoin('users as u1', 'prr.requested_by', 'u1.users_id')
      .leftJoin('users as u2', 'prr.reviewed_by', 'u2.users_id')
      .leftJoin('users as u3', 'prr.approved_by', 'u3.users_id')
      .where('prr.purchase_request_id', id)
      .orderBy('prr.created_at', 'desc');
    return res.json({ success: true, data: requests });
  } catch (error) {
    console.error('Get price review requests error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const createPriceReviewRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { proposed_price, proposed_quantity, procurement_notes } = req.body;
    const userId = req.user?.users_id;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    
    const [reviewId] = await db('price_review_requests').insert({
      purchase_request_id: id,
      requested_by: userId,
      proposed_price: proposed_price || null,
      proposed_quantity: proposed_quantity || null,
      procurement_notes: procurement_notes || null,
      status: 'pending',
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    // System message
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Price review submitted for approval: Proposed price ${proposed_price} ETB, Quantity ${proposed_quantity}`,
      message_type: 'system',
      stage: 'negotiating',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    const review = await db('price_review_requests as prr')
      .select('prr.*', 'u.username as requested_by_name')
      .leftJoin('users as u', 'prr.requested_by', 'u.users_id')
      .where('prr.id', reviewId)
      .first();
    
    return res.status(201).json({ success: true, message: 'Price review requested', data: review });
  } catch (error) {
    console.error('Create price review request error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const accountantReviewPrice = async (req, res) => {
  try {
    const { id, reviewId } = req.params;
    const { accountant_notes, approved_price, approved_quantity } = req.body;
    const userId = req.user?.users_id;
    const userRole = req.user?.role;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!['accountant', 'manager', 'admin'].includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Only accountant or manager can review' });
    }
    
    const review = await db('price_review_requests').where({ id: reviewId, purchase_request_id: id }).first();
    if (!review) return res.status(404).json({ success: false, message: 'Review request not found' });
    
    await db('price_review_requests').where('id', reviewId).update({
      reviewed_by: userId,
      accountant_notes: accountant_notes || null,
      approved_price: approved_price || review.proposed_price,
      approved_quantity: approved_quantity || review.proposed_quantity,
      status: 'accountant_review',
      accountant_reviewed_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    // System message
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Price review completed by accountant: Reviewed price ${approved_price || review.proposed_price} ETB`,
      message_type: 'system',
      stage: 'negotiating',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'Price reviewed by accountant' });
  } catch (error) {
    console.error('Accountant review price error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const managerApprovePrice = async (req, res) => {
  try {
    const { id, reviewId } = req.params;
    const { manager_notes, final_price, final_quantity } = req.body;
    const userId = req.user?.users_id;
    const userRole = req.user?.role;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!['manager', 'admin'].includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Only manager can approve' });
    }
    
    const review = await db('price_review_requests').where({ id: reviewId, purchase_request_id: id }).first();
    if (!review) return res.status(404).json({ success: false, message: 'Review request not found' });
    
    const approvedPrice = final_price || review.approved_price || review.proposed_price;
    const approvedQty = final_quantity || review.approved_quantity || review.proposed_quantity;
    
    await db('price_review_requests').where('id', reviewId).update({
      approved_by: userId,
      approved_price: approvedPrice,
      approved_quantity: approvedQty,
      manager_notes: manager_notes || null,
      status: 'manager_approved',
      is_price_locked: true,
      manager_approved_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    // Lock price on purchase request
    await db('purchase_requests').where('purchase_request_id', id).update({
      is_price_locked: true,
      locked_price: approvedPrice,
      locked_quantity: approvedQty,
      price_locked_by: userId,
      price_locked_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    const approver = await db('users').where('users_id', userId).first();
    
    // System message - Price Locked
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Price approved and locked by ${approver?.username || 'Manager'}: Final price ${approvedPrice} ETB, Quantity ${approvedQty}`,
      message_type: 'system',
      stage: 'negotiating',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'Price approved and locked' });
  } catch (error) {
    console.error('Manager approve price error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const rejectPriceReview = async (req, res) => {
  try {
    const { id, reviewId } = req.params;
    const { reason } = req.body;
    const userId = req.user?.users_id;
    const userRole = req.user?.role;
    
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!['accountant', 'manager', 'admin'].includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Only accountant or manager can reject' });
    }
    
    await db('price_review_requests').where('id', reviewId).update({
      status: 'rejected',
      manager_notes: reason || 'Rejected',
      updated_at: db.fn.now(),
    });
    
    await db('purchase_request_messages').insert({
      purchase_request_id: id,
      user_id: userId,
      message: `Price review rejected: ${reason || 'Does not meet requirements'}`,
      message_type: 'system',
      stage: 'negotiating',
      is_system_message: true,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });
    
    return res.json({ success: true, message: 'Price review rejected' });
  } catch (error) {
    console.error('Reject price review error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Get ALL pending price reviews for Accountant dashboard
const getAllPendingPriceReviews = async (req, res) => {
  try {
    const userRole = req.user?.role;
    
    if (!['accountant', 'manager', 'admin'].includes(userRole)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    
    const requests = await db('price_review_requests as prr')
      .select(
        'prr.*',
        'pr.request_number',
        'pr.status as pr_status',
        'pr.branch_id',
        'u1.username as requested_by_name',
        'u2.username as reviewed_by_name',
        'u3.username as approved_by_name'
      )
      .leftJoin('purchase_requests as pr', 'prr.purchase_request_id', 'pr.purchase_request_id')
      .leftJoin('users as u1', 'prr.requested_by', 'u1.users_id')
      .leftJoin('users as u2', 'prr.reviewed_by', 'u2.users_id')
      .leftJoin('users as u3', 'prr.approved_by', 'u3.users_id')
      .whereIn('prr.status', ['pending', 'accountant_review'])
      .orderBy('prr.created_at', 'asc');
    
    return res.json({ success: true, data: requests });
  } catch (error) {
    console.error('Get all pending price reviews error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getAllPurchaseRequests,
  getPurchaseRequestById,
  createPurchaseRequest,
  updatePurchaseRequest,
  verifyPurchaseRequest,
  approvePurchaseRequest,
  denyPurchaseRequest,
  requestDiscussion,
  startNegotiation,
  createPO,
  recordAdvancePayment,
  setDeliverySchedule,
  markDelivered,
  startInspection,
  proposeDamageResolution,
  approveDamageResolution,
  reconcileRequest,
  postFinalPayment,
  purchaseComplete,
  readyToReceive,
  closePurchaseRequest,
  cancelPurchaseRequest,
  updatePurchaseRequestItem,
  uploadPaymentEvidence,
  getInspectionData,
  getPurchaseRequestHistory,
  sendPurchaseRequestCommunication,
  getPurchaseRequestCommunications,
  recordSupplierCommunicationReply,
  getPurchaseRequestMessages,
  addPurchaseRequestMessage,
  deletePurchaseRequestMessage,
  getPriceDecision,
  suggestPriceDecision,
  approvePriceDecision,
  rejectPriceDecision,
  reopenPriceDecision,
  getSupplierOffers,
  createSupplierOffer,
  acceptSupplierOffer,
  rejectSupplierOffer,
  getRFQ,
  createRFQ,
  sendRFQ,
  getPriceReviewRequests,
  createPriceReviewRequest,
  accountantReviewPrice,
  managerApprovePrice,
  rejectPriceReview,
  getAllPendingPriceReviews,
  proposeDamageResolution,
  approveDamageResolution,
  proposeSellingPrice,
  approveSellingPrice,
};
