/**
 * Stock Receipt Controller
 * Handles stock receipt operations including inspection, acceptance, and inventory updates
 */

const db = require('../config/database');

// Generate unique receipt number
const generateReceiptNumber = async () => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const count = await db('stock_receipts')
    .where('created_at', '>=', today.toISOString().slice(0, 10))
    .count('* as count');
  const countNum = count[0]?.count || 0;
  return `RC-${dateStr}-${String(countNum + 1).padStart(4, '0')}`;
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

const fetchStockReceiptDetails = async (receiptId) => {
  const receipt = await db('stock_receipts as sr')
    .select(
      'sr.*',
      'pr.request_number as purchase_request_number',
      'pr.supplier_id',
      's.name as supplier_name',
      'b.name as branch_name',
      'u.username as received_by_name'
    )
    .leftJoin('purchase_requests as pr', 'sr.purchase_request_id', 'pr.purchase_request_id')
    .leftJoin('suppliers as s', 'pr.supplier_id', 's.supplier_id')
    .leftJoin('branches as b', 'sr.branch_id', 'b.branch_id')
    .leftJoin('users as u', 'sr.received_by', 'u.users_id')
    .where('sr.stock_receipt_id', receiptId)
    .first();

  if (!receipt) return null;

  receipt.items = await db('stock_receipt_items as sri')
    .select(
      'sri.*',
      'pri.requested_quantity as expected_quantity',
      'product_variants.sku as variant_name'
    )
    .leftJoin('purchase_request_items as pri', 'sri.purchase_request_item_id', 'pri.purchase_request_item_id')
    .leftJoin('product_variants', 'sri.variant_id', 'product_variants.variant_id')
    .where('sri.stock_receipt_id', receiptId);

  receipt.summary = {
    totalExpected: receipt.items.reduce((sum, item) => sum + item.expected_quantity, 0),
    totalReceived: receipt.items.reduce((sum, item) => sum + item.received_quantity, 0),
    totalDamaged: receipt.items.reduce((sum, item) => sum + item.damaged_quantity, 0),
    totalMissing: receipt.items.reduce((sum, item) => sum + item.missing_quantity, 0),
    goodItems: receipt.items.filter(item => item.condition_status === 'good').length,
    damagedItems: receipt.items.filter(item => item.condition_status === 'damaged').length,
    partialItems: receipt.items.filter(item => item.condition_status === 'partial').length,
  };

  return receipt;
};

/**
 * Get all stock receipts with filters
 */
const getAllStockReceipts = async (req, res) => {
  try {
    const { status, branch_id, from_date, to_date, page = 1, limit = 20 } = req.query;
    
    let query = db('stock_receipts as sr')
      .select(
        'sr.*',
        'pr.request_number as purchase_request_number',
        'b.name as branch_name',
        's.name as supplier_name',
        'u.username as received_by_name'
      )
      .leftJoin('purchase_requests as pr', 'sr.purchase_request_id', 'pr.purchase_request_id')
      .leftJoin('branches as b', 'sr.branch_id', 'b.branch_id')
      .leftJoin('suppliers as s', 'pr.supplier_id', 's.supplier_id')
      .leftJoin('users as u', 'sr.received_by', 'u.users_id');

    // Apply filters
    if (status) query.where('sr.status', status);
    if (branch_id) query.where('sr.branch_id', branch_id);
    if (from_date) query.where('sr.created_at', '>=', from_date);
    if (to_date) query.where('sr.created_at', '<=', to_date);

    // Get total count
    const countQuery = query.clone();
    const total = await countQuery.count('* as total').first();
    
    // Apply pagination
    const offset = (page - 1) * limit;
    const receipts = await query
      .orderBy('sr.created_at', 'desc')
      .limit(parseInt(limit))
      .offset(offset);

    // Get items for each receipt
    for (const receipt of receipts) {
      receipt.items = await db('stock_receipt_items')
        .where('stock_receipt_id', receipt.stock_receipt_id);
    }

    res.json({
      success: true,
      data: receipts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: total?.total || 0,
        pages: Math.ceil((total?.total || 0) / limit),
      },
    });
  } catch (error) {
    console.error('Get all stock receipts error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Get stock receipt by ID
 */
const getStockReceiptById = async (req, res) => {
  try {
    const { id } = req.params;
    const receipt = await fetchStockReceiptDetails(id);

    if (!receipt) {
      return res.status(404).json({ success: false, message: 'Stock receipt not found' });
    }

    res.json({ success: true, data: receipt });
  } catch (error) {
    console.error('Get stock receipt error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Create stock receipt (from ready_to_receive request)
 */
const createStockReceipt = async (req, res) => {
  try {
    const { purchase_request_id, branch_id, notes } = req.body;
    const userId = req.user?.users_id || 1;

    if (!purchase_request_id || !branch_id) {
      return res.status(400).json({ 
        success: false, 
        message: 'Purchase request ID and branch ID are required' 
      });
    }

    // Get purchase request with items
    const request = await db('purchase_requests as pr')
      .select('pr.*')
      .where('pr.purchase_request_id', purchase_request_id)
      .first();

    if (!request) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }

    if (!['delivered', 'inspected', 'reconciled', 'final_payment', 'ready_to_receive'].includes(request.status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Purchase request must be delivered (or later) to open receipt inspection' 
      });
    }

    const receiptNumber = await generateReceiptNumber();

    // Get request items
    const requestItems = await db('purchase_request_items')
      .where('purchase_request_id', purchase_request_id);

    // Create receipt
    const [receiptId] = await db('stock_receipts').insert({
      receipt_number: receiptNumber,
      purchase_request_id,
      branch_id,
      status: 'pending_inspection',
      received_by: userId,
      notes,
      received_at: db.fn.now(),
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    // Create receipt items
    const receiptItems = [];
    for (const item of requestItems) {
      const [itemId] = await db('stock_receipt_items').insert({
        stock_receipt_id: receiptId,
        purchase_request_item_id: item.purchase_request_item_id,
        product_id: item.product_id,
        variant_id: item.variant_id || null,
        product_name: item.product_name,
        expected_quantity: item.requested_quantity,
        received_quantity: 0, // To be filled during inspection
        damaged_quantity: 0,
        missing_quantity: 0,
        unit_cost: item.unit_cost,
        total_cost: item.total_cost,
        condition_status: 'good',
        created_at: db.fn.now(),
      });
      receiptItems.push({ ...item, stock_receipt_item_id: itemId });
    }

    // Create audit log
    await createAuditLog('stock_receipt', receiptId, 'created', userId, null, {
      receipt_number: receiptNumber,
      purchase_request_id,
      branch_id,
    }, req);

    res.status(201).json({
      success: true,
      message: 'Stock receipt created successfully',
      data: await fetchStockReceiptDetails(receiptId),
    });
  } catch (error) {
    console.error('Create stock receipt error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Update receipt items during inspection
 */
const inspectReceipt = async (req, res) => {
  try {
    const { id } = req.params;
    const { items, notes } = req.body;
    const userId = req.user?.users_id || 1;

    const existing = await db('stock_receipts')
      .where('stock_receipt_id', id)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Stock receipt not found' });
    }

    if (!['pending_inspection', 'inspected'].includes(existing.status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Receipt must be in inspection status' 
      });
    }

    // Update items
    let totalReceived = 0;
    let totalDamaged = 0;
    let totalMissing = 0;

    for (const item of items) {
      const received = item.received_quantity || 0;
      const damaged = item.damaged_quantity || 0;
      const missing = item.missing_quantity || 0;
      const expected = item.expected_quantity || 0;

      // Calculate condition status
      let conditionStatus = 'good';
      if (damaged > 0 && missing > 0) conditionStatus = 'partial';
      else if (damaged > 0) conditionStatus = 'damaged';
      else if (missing > 0) conditionStatus = 'partial';

      await db('stock_receipt_items')
        .where('stock_receipt_item_id', item.stock_receipt_item_id)
        .update({
          received_quantity: received,
          damaged_quantity: damaged,
          missing_quantity: missing,
          condition_status: conditionStatus,
          notes: item.notes || null,
        });

      totalReceived += received;
      totalDamaged += damaged;
      totalMissing += missing;
    }

    // Calculate total amount
    const receiptItems = await db('stock_receipt_items')
      .where('stock_receipt_id', id);
    
    const totalAmount = receiptItems.reduce((sum, item) => {
      return sum + (item.unit_cost || 0) * (item.received_quantity - item.damaged_quantity);
    }, 0);

    // Update receipt status
    const newStatus = totalMissing > 0 || totalDamaged > 0 ? 'inspected' : 'inspected';
    
    await db('stock_receipts')
      .where('stock_receipt_id', id)
      .update({
        status: newStatus,
        notes: notes || existing.notes,
        inspected_at: db.fn.now(),
        total_amount: totalAmount,
        updated_at: db.fn.now(),
      });

    // Create audit log
    await createAuditLog('stock_receipt', id, 'inspected', userId,
      { status: existing.status },
      { status: newStatus, total_received: totalReceived, total_damaged: totalDamaged, total_missing: totalMissing },
      req
    );

    const request = await db('purchase_requests')
      .where('purchase_request_id', existing.purchase_request_id)
      .first();
    if (request && ['delivered', 'inspected'].includes(request.status)) {
      await db('purchase_requests')
        .where('purchase_request_id', existing.purchase_request_id)
        .update({
          status: 'inspected',
          updated_at: db.fn.now(),
        });
    }

    res.json({
      success: true,
      message: 'Inspection updated successfully',
      data: await fetchStockReceiptDetails(id),
    });
  } catch (error) {
    console.error('Inspect receipt error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Accept receipt and update inventory
 */
const acceptReceipt = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes, adjust_quantities } = req.body;
    const userId = req.user?.users_id || 1;

    const existing = await db('stock_receipts')
      .where('stock_receipt_id', id)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Stock receipt not found' });
    }

    if (!['pending_inspection', 'inspected'].includes(existing.status)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Receipt must be in inspection status to accept' 
      });
    }

    // Get linked purchase request and enforce gate before posting to inventory
    const request = await db('purchase_requests')
      .where('purchase_request_id', existing.purchase_request_id)
      .first();
    if (!request) {
      return res.status(404).json({ success: false, message: 'Purchase request not found' });
    }
    if (request.status !== 'ready_to_receive') {
      return res.status(400).json({
        success: false,
        message: 'Cannot post to inventory yet. Request must be in ready_to_receive.',
      });
    }

    // Get receipt items
    const receiptItems = await db('stock_receipt_items')
      .where('stock_receipt_id', id);

    // Update inventory for each item
    for (const item of receiptItems) {
      const goodQuantity = item.received_quantity - item.damaged_quantity;
      
      if (goodQuantity > 0) {
        if (item.variant_id) {
          // Update variant stock
          const variant = await db('product_variants')
            .where('variant_id', item.variant_id)
            .first();
          if (variant) {
            await db('product_variants')
              .where('variant_id', item.variant_id)
              .update({
                stock_quantity: Number(variant.stock_quantity || 0) + goodQuantity,
                updated_at: db.fn.now(),
              });
          }
        } else if (item.product_id) {
          // Check if product stock exists
          const existingStock = await db('product_stock')
            .where('product_id', item.product_id)
            .andWhere('branch_id', existing.branch_id)
            .first();

          if (existingStock) {
            // Update existing stock
            const previousQty = existingStock.stock_quantity;
            await db('product_stock')
              .where('product_stock_id', existingStock.product_stock_id)
              .update({
                stock_quantity: previousQty + goodQuantity,
                updated_at: db.fn.now(),
              });

            // Create audit log for inventory update
            await createAuditLog('product_stock', existingStock.product_stock_id, 'stock_received', userId,
              { quantity: previousQty },
              { quantity: previousQty + goodQuantity },
              req
            );
          } else {
            // Create new stock record
            const [newStockId] = await db('product_stock').insert({
              product_id: item.product_id,
              branch_id: existing.branch_id,
              stock_quantity: goodQuantity,
              low_threshold: 10, // Default low threshold
              updated_at: db.fn.now(),
            });

            await createAuditLog('product_stock', newStockId, 'stock_created', userId,
              null,
              { quantity: goodQuantity },
              req
            );
          }
        }
      }

      // Create inventory transaction (legacy)
      if (item.product_id) {
        await db('inventory_transactions').insert({
          product_id: item.product_id,
          branch_id: existing.branch_id,
          type: 'Purchase',
          quantity: goodQuantity,
          transaction_date: db.fn.now(),
          performed_by: userId,
        });
      }

      // Create inventory movement ledger entry
      if (goodQuantity > 0) {
        await db('inventory_movements').insert({
          product_id: item.product_id || null,
          variant_id: item.variant_id || null,
          branch_id: existing.branch_id,
          movement_type: 'purchase',
          quantity: Math.abs(goodQuantity),
          reference_type: 'stock_receipt',
          reference_id: id,
          notes: null,
          created_by: userId,
          created_at: db.fn.now(),
          unit_cost: item.unit_cost || null
        });
      }
    }

    // Update receipt status
    const hasIssues = receiptItems.some(item => item.damaged_quantity > 0 || item.missing_quantity > 0);
    const newStatus = hasIssues ? 'partially_accepted' : 'accepted';

    await db('stock_receipts')
      .where('stock_receipt_id', id)
      .update({
        status: newStatus,
        notes: notes || existing.notes,
        completed_at: db.fn.now(),
        updated_at: db.fn.now(),
      });

    // Update purchase request status
    await db('purchase_requests')
      .where('purchase_request_id', existing.purchase_request_id)
      .update({
        status: 'received',
        grn_number: existing.receipt_number,
        updated_at: db.fn.now(),
      });

    // Create audit logs
    await createAuditLog('stock_receipt', id, 'accepted', userId,
      { status: existing.status },
      { status: newStatus },
      req
    );

    await createAuditLog('purchase_request', existing.purchase_request_id, 'received', userId,
      { status: 'ready_to_receive' },
      { status: 'received' },
      req
    );

    // Notify accountant about damaged/missing items
    if (hasIssues) {
      const request = await db('purchase_requests')
        .where('purchase_request_id', existing.purchase_request_id)
        .first();

      if (request?.verified_by) {
        await createNotification(
          request.verified_by,
          'receipt_issues',
          'Stock Received with Issues',
          `Stock receipt ${existing.receipt_number} was accepted but has damaged or missing items.`,
          'stock_receipt',
          id
        );
      }
    }

    res.json({
      success: true,
      message: 'Receipt accepted and inventory updated',
      data: await fetchStockReceiptDetails(id),
    });
  } catch (error) {
    console.error('Accept receipt error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Reject receipt and return to accountant
 */
const rejectReceipt = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, items } = req.body;
    const userId = req.user?.users_id || 1;

    if (!reason) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required' });
    }

    const existing = await db('stock_receipts')
      .where('stock_receipt_id', id)
      .first();

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Stock receipt not found' });
    }

    // Update receipt status
    await db('stock_receipts')
      .where('stock_receipt_id', id)
      .update({
        status: 'rejected',
        notes: `${existing.notes || ''}\n\nRejection reason: ${reason}`,
        updated_at: db.fn.now(),
      });

    // Update purchase request back to purchasing
    await db('purchase_requests')
      .where('purchase_request_id', existing.purchase_request_id)
      .update({
        status: 'delivered',
        notes: `Receipt rejected. Reason: ${reason}\n${await db('purchase_requests').where('purchase_request_id', existing.purchase_request_id).select('notes').first()?.notes || ''}`,
        updated_at: db.fn.now(),
      });

    // Create audit logs
    await createAuditLog('stock_receipt', id, 'rejected', userId,
      { status: existing.status },
      { status: 'rejected', reason },
      req
    );

    await createAuditLog('purchase_request', existing.purchase_request_id, 'returned_to_purchasing', userId,
      { status: 'ready_to_receive' },
      { status: 'delivered', reason },
      req
    );

    // Get purchase request to notify verifier/accountant
    const request = await db('purchase_requests')
      .where('purchase_request_id', existing.purchase_request_id)
      .first();

    if (request?.verified_by) {
      await createNotification(
        request.verified_by,
        'receipt_rejected',
        'Stock Receipt Rejected',
        `Stock receipt ${existing.receipt_number} has been rejected. Reason: ${reason}. Please review and re-submit.`,
        'stock_receipt',
        id
      );
    }

    res.json({
      success: true,
      message: 'Receipt rejected and request returned to purchasing',
    });
  } catch (error) {
    console.error('Reject receipt error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Get ready-to-receive requests (for creating receipts)
 */
const getReadyToReceiveRequests = async (req, res) => {
  try {
    const requests = await db('purchase_requests as pr')
      .select(
        'pr.*',
        's.name as supplier_name',
        'b.name as branch_name',
        'u.username as requested_by_name'
      )
      .leftJoin('suppliers as s', 'pr.supplier_id', 's.supplier_id')
      .leftJoin('branches as b', 'pr.branch_id', 'b.branch_id')
      .leftJoin('users as u', 'pr.requested_by', 'u.users_id')
      .whereIn('pr.status', ['delivered', 'inspected', 'reconciled', 'final_payment', 'ready_to_receive'])
      .orderBy('pr.created_at', 'asc');

    // Get items for each request
    for (const request of requests) {
      request.items = await db('purchase_request_items')
        .select('purchase_request_items.*', 'product_variants.sku as variant_name')
        .leftJoin('product_variants', 'purchase_request_items.variant_id', 'product_variants.variant_id')
        .where('purchase_request_id', request.purchase_request_id);
    }

    res.json({ success: true, data: requests });
  } catch (error) {
    console.error('Get ready to receive requests error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Get received history
 */
const getReceivedHistory = async (req, res) => {
  try {
    const { branch_id, from_date, to_date, page = 1, limit = 20 } = req.query;
    
    let query = db('purchase_requests as pr')
      .select(
        'pr.*',
        's.name as supplier_name',
        'b.name as branch_name',
        'u.username as received_by_name'
      )
      .leftJoin('suppliers as s', 'pr.supplier_id', 's.supplier_id')
      .leftJoin('branches as b', 'pr.branch_id', 'b.branch_id')
      .leftJoin('users as u', 'pr.received_by', 'u.users_id')
      .where('pr.status', 'received');

    if (branch_id) query.where('pr.branch_id', branch_id);
    if (from_date) query.where('pr.created_at', '>=', from_date);
    if (to_date) query.where('pr.created_at', '<=', to_date);

    const total = await query.clone().count('* as total').first();
    const offset = (page - 1) * limit;
    const requests = await query
      .orderBy('pr.updated_at', 'desc')
      .limit(parseInt(limit))
      .offset(offset);

    // Get items and receipt info for each request
    for (const request of requests) {
      request.items = await db('purchase_request_items')
        .select('purchase_request_items.*', 'product_variants.sku as variant_name')
        .leftJoin('product_variants', 'purchase_request_items.variant_id', 'product_variants.variant_id')
        .where('purchase_request_id', request.purchase_request_id);
      
      const receipt = await db('stock_receipts')
        .where('purchase_request_id', request.purchase_request_id)
        .first();
      
      if (receipt) {
        request.receipt = {
          receipt_number: receipt.receipt_number,
          status: receipt.status,
          completed_at: receipt.completed_at,
        };
      }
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
    console.error('Get received history error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getAllStockReceipts,
  getStockReceiptById,
  createStockReceipt,
  inspectReceipt,
  acceptReceipt,
  rejectReceipt,
  getReadyToReceiveRequests,
  getReceivedHistory,
};
