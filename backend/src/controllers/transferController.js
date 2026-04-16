/**
 * Inventory Transfer Controller
 * Handles stock transfers between branches (Multi-Warehouse)
 */

const db = require('../config/database');

const ROLE = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  INVENTORY: 'inventory_staff',
  PROCUREMENT: 'procurement',
};

const STATUS = {
  PENDING: 'pending',
  IN_TRANSIT: 'in_transit',
  RECEIVED: 'received',
  CANCELLED: 'cancelled',
};

const generateTransferNumber = async () => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const count = await db('inventory_transfers')
    .where('created_at', '>=', today.toISOString().slice(0, 10))
    .count('* as count');
  const countNum = count[0]?.count || 0;
  return `TRF-${dateStr}-${String(countNum + 1).padStart(4, '0')}`;
};

const hasAllowedRole = (req, allowedRoles = []) => {
  const userRole = String(req.user?.role || '').toLowerCase();
  return allowedRoles.includes(userRole);
};

const enforceRole = (res, req, allowedRoles, actionLabel) => {
  if (hasAllowedRole(req, allowedRoles)) return true;
  res.status(403).json({
    success: false,
    message: `Access denied. ${actionLabel} requires role: ${allowedRoles.join(', ')}`,
  });
  return false;
};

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
      ip_address: req?.ip || req?.connection?.remoteAddress,
      user_agent: req?.headers?.['user-agent'],
      created_at: db.fn.now(),
    });
  } catch (error) {
    console.error('Error creating audit log:', error);
  }
};

const getTransferItemsDetailed = async (transferId) => {
  const items = await db('inventory_transfer_items as iti')
    .select(
      'iti.*',
      'pv.sku as variant_sku',
      'pv.description as variant_description'
    )
    .leftJoin('product_variants as pv', 'iti.variant_id', 'pv.variant_id')
    .where('iti.transfer_id', transferId);
  return items;
};

const getAllTransfers = async (req, res) => {
  try {
    if (!enforceRole(res, req, [ROLE.ADMIN, ROLE.MANAGER, ROLE.INVENTORY], 'View transfers')) return;

    const { status, source_branch_id, destination_branch_id, page = 1, limit = 20 } = req.query;
    const userId = req.user?.users_id || 1;

    let query = db('inventory_transfers as tr')
      .select(
        'tr.*',
        'sb.name as source_branch_name',
        'db.name as destination_branch_name',
        'req.username as requested_by_name',
        'app.username as approved_by_name'
      )
      .leftJoin('branches as sb', 'tr.source_branch_id', 'sb.branch_id')
      .leftJoin('branches as db', 'tr.destination_branch_id', 'db.branch_id')
      .leftJoin('users as req', 'tr.requested_by', 'req.users_id')
      .leftJoin('users as app', 'tr.approved_by', 'app.users_id');

    if (status) query = query.where('tr.status', status);
    if (source_branch_id) query = query.where('tr.source_branch_id', source_branch_id);
    if (destination_branch_id) query = query.where('tr.destination_branch_id', destination_branch_id);

    const countQuery = db('inventory_transfers');
    if (status) countQuery.where('status', status);
    if (source_branch_id) countQuery.where('source_branch_id', source_branch_id);
    if (destination_branch_id) countQuery.where('destination_branch_id', destination_branch_id);
    const total = await countQuery.count('* as total').first();

    const offset = (page - 1) * limit;
    const transfers = await query
      .orderBy('tr.created_at', 'desc')
      .limit(parseInt(limit))
      .offset(offset);

    for (const transfer of transfers) {
      transfer.items = await getTransferItemsDetailed(transfer.transfer_id);
    }

    res.json({
      success: true,
      data: transfers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: total?.total || 0,
        pages: Math.ceil((total?.total || 0) / limit),
      },
    });
  } catch (error) {
    console.error('Get all transfers error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getTransferById = async (req, res) => {
  try {
    if (!enforceRole(res, req, [ROLE.ADMIN, ROLE.MANAGER, ROLE.INVENTORY], 'View transfer')) return;

    const { id } = req.params;

    const transfer = await db('inventory_transfers as tr')
      .select(
        'tr.*',
        'sb.name as source_branch_name',
        'db.name as destination_branch_name',
        'req.username as requested_by_name',
        'app.username as approved_by_name'
      )
      .leftJoin('branches as sb', 'tr.source_branch_id', 'sb.branch_id')
      .leftJoin('branches as db', 'tr.destination_branch_id', 'db.branch_id')
      .leftJoin('users as req', 'tr.requested_by', 'req.users_id')
      .leftJoin('users as app', 'tr.approved_by', 'app.users_id')
      .where('tr.transfer_id', id)
      .first();

    if (!transfer) {
      return res.status(404).json({ success: false, message: 'Transfer not found' });
    }

    transfer.items = await getTransferItemsDetailed(id);

    res.json({ success: true, data: transfer });
  } catch (error) {
    console.error('Get transfer error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const createTransfer = async (req, res) => {
  try {
    if (!enforceRole(res, req, [ROLE.ADMIN, ROLE.MANAGER, ROLE.INVENTORY], 'Create transfer')) return;

    const { source_branch_id, destination_branch_id, notes, items } = req.body;
    const userId = req.user?.users_id || 1;

    if (!source_branch_id || !destination_branch_id || !items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Source branch, destination branch, and items are required',
      });
    }

    if (source_branch_id === destination_branch_id) {
      return res.status(400).json({
        success: false,
        message: 'Source and destination branches must be different',
      });
    }

    const transferNumber = await generateTransferNumber();

    const [transferId] = await db('inventory_transfers').insert({
      transfer_number: transferNumber,
      source_branch_id,
      destination_branch_id,
      status: STATUS.PENDING,
      notes,
      requested_by: userId,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    for (const item of items) {
      if (!item.product_id || !item.product_name || !item.quantity || item.quantity <= 0) continue;

      const sourceStock = await db('product_stock')
        .where('branch_id', source_branch_id)
        .where('product_id', item.product_id)
        .first();

      if (!sourceStock || (sourceStock.stock_quantity || 0) < item.quantity) {
        console.warn(`Insufficient stock for product ${item.product_id} at source branch`);
      }

      await db('inventory_transfer_items').insert({
        transfer_id: transferId,
        product_id: item.product_id || null,
        variant_id: item.variant_id || null,
        product_name: item.product_name,
        quantity: item.quantity,
        sent_quantity: 0,
        received_quantity: 0,
        notes: item.notes || null,
        created_at: db.fn.now(),
        updated_at: db.fn.now(),
      });
    }

    await createAuditLog('inventory_transfer', transferId, 'created', userId, null, {
      transfer_number: transferNumber,
      source_branch_id,
      destination_branch_id,
      items_count: items.length,
    }, req);

    const transfer = await db('inventory_transfers').where('transfer_id', transferId).first();
    transfer.items = await getTransferItemsDetailed(transferId);

    res.status(201).json({
      success: true,
      message: 'Transfer created successfully',
      data: transfer,
    });
  } catch (error) {
    console.error('Create transfer error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const sendTransfer = async (req, res) => {
  try {
    if (!enforceRole(res, req, [ROLE.ADMIN, ROLE.MANAGER, ROLE.INVENTORY], 'Send transfer')) return;

    const { id } = req.params;
    const userId = req.user?.users_id || 1;

    const transfer = await db('inventory_transfers').where('transfer_id', id).first();
    if (!transfer) {
      return res.status(404).json({ success: false, message: 'Transfer not found' });
    }

    if (transfer.status !== STATUS.PENDING) {
      return res.status(400).json({ success: false, message: 'Only pending transfers can be sent' });
    }

    const transferItems = await db('inventory_transfer_items').where('transfer_id', id);
    
    for (const item of transferItems) {
      const sourceStock = await db('product_stock')
        .where('branch_id', transfer.source_branch_id)
        .where('product_id', item.product_id)
        .first();

      if (!sourceStock || (sourceStock.stock_quantity || 0) < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${item.product_name}. Available: ${sourceStock?.stock_quantity || 0}`,
        });
      }

      await db('product_stock')
        .where('branch_id', transfer.source_branch_id)
        .where('product_id', item.product_id)
        .decrement('stock_quantity', item.quantity);

      await db('inventory_movements').insert({
        product_id: item.product_id,
        variant_id: item.variant_id,
        branch_id: transfer.source_branch_id,
        movement_type: 'transfer_out',
        quantity: -item.quantity,
        reference_type: 'inventory_transfer',
        reference_id: id,
        notes: `Transfer out to branch ${transfer.destination_branch_id}`,
        created_by: userId,
        created_at: db.fn.now(),
        unit_cost: item.unit_cost || null,
      });

      await db('inventory_transfer_items')
        .where('transfer_item_id', item.transfer_item_id)
        .update({ sent_quantity: item.quantity, updated_at: db.fn.now() });
    }

    await db('inventory_transfers').where('transfer_id', id).update({
      status: STATUS.IN_TRANSIT,
      sent_at: db.fn.now(),
      approved_by: userId,
      updated_at: db.fn.now(),
    });

    await createAuditLog('inventory_transfer', id, 'sent', userId, { status: STATUS.PENDING }, { status: STATUS.IN_TRANSIT }, req);

    const updatedTransfer = await db('inventory_transfers').where('transfer_id', id).first();
    updatedTransfer.items = await getTransferItemsDetailed(id);

    res.json({ success: true, message: 'Transfer sent successfully', data: updatedTransfer });
  } catch (error) {
    console.error('Send transfer error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Cancel a transfer
const cancelTransfer = async (req, res) => {
  try {
    if (!enforceRole(res, req, [ROLE.ADMIN, ROLE.MANAGER], 'Cancel transfer')) return;

    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user?.users_id || 1;

    const transfer = await db('inventory_transfers').where('transfer_id', id).first();
    if (!transfer) {
      return res.status(404).json({ success: false, message: 'Transfer not found' });
    }

    if (transfer.status === STATUS.RECEIVED) {
      return res.status(400).json({ success: false, message: 'Cannot cancel a received transfer' });
    }

    if (transfer.status === STATUS.IN_TRANSIT) {
      const transferItems = await db('inventory_transfer_items').where('transfer_id', id);
      for (const item of transferItems) {
        await db('product_stock')
          .where('branch_id', transfer.source_branch_id)
          .where('product_id', item.product_id)
          .increment('stock_quantity', item.sent_quantity);
      }
    }

    await db('inventory_transfers').where('transfer_id', id).update({
      status: STATUS.CANCELLED,
      notes: transfer.notes ? `${transfer.notes}\nCancelled: ${reason}` : `Cancelled: ${reason}`,
      updated_at: db.fn.now(),
    });

    await createAuditLog('inventory_transfer', id, 'cancelled', userId, null, { reason }, req);

    const updatedTransfer = await db('inventory_transfers').where('transfer_id', id).first();
    updatedTransfer.items = await getTransferItemsDetailed(id);

    res.json({ success: true, message: 'Transfer cancelled successfully', data: updatedTransfer });
  } catch (error) {
    console.error('Cancel transfer error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Request approval for a transfer
const requestTransferApproval = async (req, res) => {
  try {
    if (!enforceRole(res, req, [ROLE.ADMIN, ROLE.MANAGER, ROLE.INVENTORY], 'Request approval')) return;

    const { id } = req.params;
    const userId = req.user?.users_id || 1;

    const transfer = await db('inventory_transfers').where('transfer_id', id).first();
    if (!transfer) {
      return res.status(404).json({ success: false, message: 'Transfer not found' });
    }

    if (transfer.status !== STATUS.PENDING) {
      return res.status(400).json({ success: false, message: 'Only pending transfers can request approval' });
    }

    if (transfer.approval_status && transfer.approval_status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Approval already requested' });
    }

    await db('inventory_transfers').where('transfer_id', id).update({
      approval_status: 'pending',
      approval_requested_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    await createAuditLog('inventory_transfer', id, 'approval_requested', userId, null, { status: 'pending_approval' }, req);

    const updatedTransfer = await db('inventory_transfers').where('transfer_id', id).first();
    updatedTransfer.items = await getTransferItemsDetailed(id);

    res.json({ success: true, message: 'Approval requested successfully', data: updatedTransfer });
  } catch (error) {
    console.error('Request approval error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Approve or reject a transfer
const processTransferApproval = async (req, res) => {
  try {
    if (!enforceRole(res, req, [ROLE.ADMIN, ROLE.MANAGER], 'Approve transfer')) return;

    const { id } = req.params;
    const { action, reason } = req.body; // action: 'approved' or 'rejected'
    const userId = req.user?.users_id || 1;

    if (!action || !['approved', 'rejected'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Invalid action. Use "approved" or "rejected"' });
    }

    const transfer = await db('inventory_transfers').where('transfer_id', id).first();
    if (!transfer) {
      return res.status(404).json({ success: false, message: 'Transfer not found' });
    }

    if (transfer.approval_status !== 'pending') {
      return res.status(400).json({ success: false, message: 'No pending approval to process' });
    }

    await db('inventory_transfers').where('transfer_id', id).update({
      approval_status: action,
      approval_reason: reason || null,
      approved_by: userId,
      approved_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    await createAuditLog('inventory_transfer', id, `approval_${action}`, userId, { approval_status: 'pending' }, { approval_status: action, reason }, req);

    const updatedTransfer = await db('inventory_transfers').where('transfer_id', id).first();
    updatedTransfer.items = await getTransferItemsDetailed(id);

    res.json({ success: true, message: `Transfer ${action} successfully`, data: updatedTransfer });
  } catch (error) {
    console.error('Process approval error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Receive transfer with partial receive support
const receiveTransfer = async (req, res) => {
  try {
    if (!enforceRole(res, req, [ROLE.ADMIN, ROLE.MANAGER, ROLE.INVENTORY], 'Receive transfer')) return;

    const { id } = req.params;
    const { received_items, notes } = req.body;
    const userId = req.user?.users_id || 1;

    const transfer = await db('inventory_transfers').where('transfer_id', id).first();
    if (!transfer) {
      return res.status(404).json({ success: false, message: 'Transfer not found' });
    }

    if (transfer.status !== STATUS.IN_TRANSIT) {
      return res.status(400).json({ success: false, message: 'Only in_transit transfers can be received' });
    }

    const transferItems = await db('inventory_transfer_items').where('transfer_id', id);
    const itemsMap = {};
    if (received_items && Array.isArray(received_items)) {
      for (const item of received_items) {
        itemsMap[item.transfer_item_id] = {
          received_quantity: item.received_quantity,
          discrepancy_reason: item.discrepancy_reason || null
        };
      }
    }

    let hasDiscrepancy = false;

    for (const item of transferItems) {
      const itemData = itemsMap[item.transfer_item_id];
      const receivedQty = itemData ? itemData.received_quantity : item.sent_quantity;
      const discrepancyReason = itemData?.discrepancy_reason;

      if (receivedQty !== item.sent_quantity) {
        hasDiscrepancy = true;
      }

      const destStock = await db('product_stock')
        .where('branch_id', transfer.destination_branch_id)
        .where('product_id', item.product_id)
        .first();

      if (destStock) {
        await db('product_stock')
          .where('branch_id', transfer.destination_branch_id)
          .where('product_id', item.product_id)
          .increment('stock_quantity', receivedQty);
      } else {
        await db('product_stock').insert({
          product_id: item.product_id,
          variant_id: item.variant_id,
          branch_id: transfer.destination_branch_id,
          stock_quantity: receivedQty,
          created_at: db.fn.now(),
          updated_at: db.fn.now(),
        });
      }

      await db('inventory_movements').insert({
        product_id: item.product_id,
        variant_id: item.variant_id,
        branch_id: transfer.destination_branch_id,
        movement_type: 'transfer_in',
        quantity: receivedQty,
        reference_type: 'inventory_transfer',
        reference_id: id,
        notes: discrepancyReason ? `Transfer in (partial): ${discrepancyReason}` : `Transfer in from branch ${transfer.source_branch_id}`,
        created_by: userId,
        created_at: db.fn.now(),
        unit_cost: item.unit_cost || null,
      });

      await db('inventory_transfer_items')
        .where('transfer_item_id', item.transfer_item_id)
        .update({ 
          received_quantity: receivedQty,
          discrepancy_reason: discrepancyReason,
          updated_at: db.fn.now() 
        });
    }

    const finalStatus = hasDiscrepancy ? 'partially_received' : STATUS.RECEIVED;

    await db('inventory_transfers').where('transfer_id', id).update({
      status: finalStatus,
      notes: notes ? `${transfer.notes}\nReceive Notes: ${notes}` : transfer.notes,
      received_at: db.fn.now(),
      updated_at: db.fn.now(),
    });

    await createAuditLog('inventory_transfer', id, 'received', userId, 
      { status: STATUS.IN_TRANSIT }, 
      { status: finalStatus, hasDiscrepancy }, req);

    const updatedTransfer = await db('inventory_transfers').where('transfer_id', id).first();
    updatedTransfer.items = await getTransferItemsDetailed(id);

    res.json({ 
      success: true, 
      message: hasDiscrepancy ? 'Transfer received with discrepancies' : 'Transfer received successfully', 
      data: updatedTransfer,
      hasDiscrepancy 
    });
  } catch (error) {
    console.error('Receive transfer error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getAllTransfers: getAllTransfers,
  getTransferById: getTransferById,
  createTransfer: createTransfer,
  sendTransfer: sendTransfer,
  receiveTransfer: receiveTransfer,
  cancelTransfer: cancelTransfer,
  requestTransferApproval: requestTransferApproval,
  processTransferApproval: processTransferApproval
};