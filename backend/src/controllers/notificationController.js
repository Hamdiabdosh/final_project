/**
 * Notification Controller
 * Handles user notifications
 */

const db = require('../config/database');

const ensureNotificationsSchema = async () => {
  const hasTable = await db.schema.hasTable('notifications');
  if (!hasTable) {
    await db.schema.createTable('notifications', (t) => {
      t.increments('notification_id').primary();
      t.integer('user_id').unsigned().notNullable();
      t.string('type', 120).notNullable();
      t.string('title', 255).notNullable();
      t.text('message').nullable();
      t.string('entity_type', 100).nullable();
      t.integer('entity_id').unsigned().nullable();
      t.boolean('is_read').notNullable().defaultTo(false);
      t.timestamp('read_at').nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
    return;
  }

  const hasIsRead = await db.schema.hasColumn('notifications', 'is_read');
  const hasReadAt = await db.schema.hasColumn('notifications', 'read_at');
  const hasNotificationId = await db.schema.hasColumn('notifications', 'notification_id');
  if (!hasNotificationId || !hasIsRead || !hasReadAt) {
    await db.schema.alterTable('notifications', (t) => {
      if (!hasIsRead) t.boolean('is_read').notNullable().defaultTo(false);
      if (!hasReadAt) t.timestamp('read_at').nullable();
    });
  }
};

const createNotificationIfAbsent = async (
  userId,
  { type, title, message, entityType = null, entityId = null },
  dedupeHours = 12
) => {
  const existing = await db('notifications')
    .where('user_id', userId)
    .andWhere('type', type)
    .andWhere('entity_type', entityType)
    .andWhere('entity_id', entityId)
    .andWhere('created_at', '>=', db.raw(`DATE_SUB(NOW(), INTERVAL ${dedupeHours} HOUR)`))
    .first();

  if (existing) return false;

  await db('notifications').insert({
    user_id: userId,
    type,
    title,
    message,
    entity_type: entityType,
    entity_id: entityId,
    is_read: false,
    created_at: db.fn.now(),
  });
  return true;
};

const generateSmartNotificationsForUser = async (reqUser) => {
  const userId = reqUser?.users_id || 1;
  const role = String(reqUser?.role || '').toLowerCase();

  // 1) Approval needed (manager/admin)
  if (['manager', 'admin'].includes(role)) {
    const pendingApprovals = await db('purchase_requests')
      .select('purchase_request_id', 'request_number')
      .where('status', 'verified')
      .orderBy('updated_at', 'asc')
      .limit(10);

    for (const pr of pendingApprovals) {
      await createNotificationIfAbsent(
        userId,
        {
          type: 'approval_needed',
          title: 'Approval Needed',
          message: `PR ${pr.request_number} is waiting for your approval.`,
          entityType: 'purchase_request',
          entityId: pr.purchase_request_id,
        },
        6
      );
    }
  }

  // 2) Delivery overdue (procurement/manager/admin/accountant)
  if (['procurement', 'manager', 'admin', 'accountant'].includes(role)) {
    const overdueDeliveries = await db('purchase_requests')
      .select('purchase_request_id', 'request_number', 'delivery_date')
      .where('status', 'awaiting_delivery')
      .whereNotNull('delivery_date')
      .andWhere('delivery_date', '<', db.fn.now())
      .orderBy('delivery_date', 'asc')
      .limit(10);

    for (const pr of overdueDeliveries) {
      await createNotificationIfAbsent(
        userId,
        {
          type: 'delivery_overdue',
          title: 'Delivery Overdue',
          message: `Delivery is overdue for PR ${pr.request_number}.`,
          entityType: 'purchase_request',
          entityId: pr.purchase_request_id,
        },
        8
      );
    }
  }

  // 3) Payment pending (accountant/admin)
  if (['accountant', 'admin'].includes(role)) {
    const advancePending = await db('purchase_requests')
      .select('purchase_request_id', 'request_number')
      .where('status', 'po_created')
      .orderBy('updated_at', 'asc')
      .limit(10);

    for (const pr of advancePending) {
      await createNotificationIfAbsent(
        userId,
        {
          type: 'advance_payment_pending',
          title: 'Advance Payment Pending',
          message: `PR ${pr.request_number} is waiting for advance payment.`,
          entityType: 'purchase_request',
          entityId: pr.purchase_request_id,
        },
        8
      );
    }

    const finalPending = await db('purchase_requests')
      .select('purchase_request_id', 'request_number')
      .where('status', 'reconciled')
      .orderBy('updated_at', 'asc')
      .limit(10);

    for (const pr of finalPending) {
      await createNotificationIfAbsent(
        userId,
        {
          type: 'final_payment_pending',
          title: 'Final Payment Pending',
          message: `PR ${pr.request_number} is ready for final payment.`,
          entityType: 'purchase_request',
          entityId: pr.purchase_request_id,
        },
        8
      );
    }
  }

// 4) Stock low (inventory/procurement/manager/admin)
  if (['inventory_staff', 'procurement', 'manager', 'admin'].includes(role)) {
    const lowStockItems = await db('product_stock as ps')
      .select('ps.stock_id', 'ps.stock_quantity', 'ps.low_threshold', 'p.name as product_name', 'b.name as branch_name')
      .leftJoin('products as p', 'ps.product_id', 'p.product_id')
      .leftJoin('branches as b', 'ps.branch_id', 'b.branch_id')
      .whereRaw('COALESCE(ps.low_threshold, 0) > 0')
      .andWhereRaw('COALESCE(ps.stock_quantity, 0) <= COALESCE(ps.low_threshold, 0)')
      .orderBy('ps.stock_quantity', 'asc')
      .limit(10);

    for (const item of lowStockItems) {
      await createNotificationIfAbsent(
        userId,
        {
          type: 'stock_low',
          title: 'Stock Low',
          message: `${item.product_name || 'Item'} is low at ${item.branch_name || 'branch'} (${item.stock_quantity}/${item.low_threshold}).`,
          entityType: 'product_stock',
          entityId: item.stock_id,
        },
        24
      );
    }
  }

  // 5) Damage resolution pending (accountant/manager)
  if (['accountant', 'manager', 'admin'].includes(role)) {
    const damagePending = await db('purchase_requests')
      .select('purchase_request_id', 'request_number')
      .where('status', 'damage_resolution')
      .where('damage_resolution_status', 'proposed')
      .orderBy('updated_at', 'asc')
      .limit(10);

    for (const pr of damagePending) {
      await createNotificationIfAbsent(
        userId,
        {
          type: 'damage_resolution_pending',
          title: 'Damage Resolution Pending',
          message: `PR ${pr.request_number} requires damage resolution approval.`,
          entityType: 'purchase_request',
          entityId: pr.purchase_request_id,
        },
        6
      );
    }
  }

  // 6) Selling price decision needed (manager)
  if (['manager', 'admin'].includes(role)) {
    const pricePending = await db('purchase_requests')
      .select('purchase_request_id', 'request_number')
      .where('status', 'selling_price_pending')
      .orWhere(function() {
        this.where('status', 'ready_to_receive').andWhere('selling_price_status', 'proposed');
      })
      .orderBy('updated_at', 'asc')
      .limit(10);

    for (const pr of pricePending) {
      await createNotificationIfAbsent(
        userId,
        {
          type: 'selling_price_pending',
          title: 'Selling Price Decision Needed',
          message: `PR ${pr.request_number} requires selling price approval before stock can be received.`,
          entityType: 'purchase_request',
          entityId: pr.purchase_request_id,
        },
        4
      );
    }
  }

  // 7) Price review requests (accountant/manager)
  if (['accountant', 'manager', 'admin'].includes(role)) {
    const priceReviews = await db('price_review_requests')
      .select('price_review_request_id', 'purchase_request_id')
      .whereIn('status', ['pending', 'accountant_review'])
      .orderBy('created_at', 'asc')
      .limit(10);

    for (const review of priceReviews) {
      const pr = await db('purchase_requests').where('purchase_request_id', review.purchase_request_id).first();
      if (pr) {
        const isAccountantReview = review.status === 'pending';
        await createNotificationIfAbsent(
          userId,
          {
            type: isAccountantReview ? 'price_review_accountant' : 'price_review_manager',
            title: isAccountantReview ? 'Price Review for Accountant' : 'Price Review for Manager',
            message: `PR ${pr.request_number} has a price review waiting for ${isAccountantReview ? 'your review' : 'manager approval'}.`,
            entityType: 'price_review',
            entityId: review.price_review_request_id,
          },
          6
        );
      }
    }
  }

  // 8) Ready to receive stock (inventory)
  if (['inventory_staff', 'manager', 'admin'].includes(role)) {
    const readyToReceive = await db('purchase_requests')
      .select('purchase_request_id', 'request_number')
      .where('status', 'ready_to_receive')
      .where('is_price_locked', true)
      .orderBy('updated_at', 'asc')
      .limit(10);

    for (const pr of readyToReceive) {
      await createNotificationIfAbsent(
        userId,
        {
          type: 'ready_to_receive_stock',
          title: 'Ready to Receive Stock',
          message: `PR ${pr.request_number} is ready for stock entry. Price is locked.`,
          entityType: 'purchase_request',
          entityId: pr.purchase_request_id,
        },
        2
      );
    }
  }

  // 9) Negotiation in progress (procurement)
  if (['procurement', 'manager', 'admin'].includes(role)) {
    const inNegotiation = await db('purchase_requests')
      .select('purchase_request_id', 'request_number')
      .where('status', 'negotiating')
      .orderBy('updated_at', 'asc')
      .limit(10);

    for (const pr of inNegotiation) {
      await createNotificationIfAbsent(
        userId,
        {
          type: 'negotiation_in_progress',
          title: 'Negotiation In Progress',
          message: `PR ${pr.request_number} is in negotiation stage. Follow up with suppliers.`,
          entityType: 'purchase_request',
          entityId: pr.purchase_request_id,
        },
        24
      );
    }
  }
};

/**
 * Get user notifications
 */
const getNotifications = async (req, res) => {
  try {
    await ensureNotificationsSchema();
    await generateSmartNotificationsForUser(req.user);

    const userId = req.user?.users_id || 1; // Get from auth middleware
    const { unread_only, page = 1, limit = 20 } = req.query;

    let query = db('notifications')
      .where('user_id', userId);

    if (unread_only === 'true') {
      query.where('is_read', false);
    }

    const total = await query.clone().count('* as total').first();
    const offset = (page - 1) * limit;
    const notifications = await query
      .orderBy('created_at', 'desc')
      .limit(parseInt(limit))
      .offset(offset);

    res.json({
      success: true,
      data: notifications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: total?.total || 0,
        unread: notifications.filter(n => !n.is_read).length,
      },
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Get unread notification count
 */
const getUnreadCount = async (req, res) => {
  try {
    await ensureNotificationsSchema();
    await generateSmartNotificationsForUser(req.user);

    const userId = req.user?.users_id || 1;

    const result = await db('notifications')
      .where('user_id', userId)
      .andWhere('is_read', false)
      .count('* as count')
      .first();

    res.json({
      success: true,
      count: result?.count || 0,
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Mark notification as read
 */
const markAsRead = async (req, res) => {
  try {
    await ensureNotificationsSchema();

    const { id } = req.params;
    const userId = req.user?.users_id || 1;

    await db('notifications')
      .where('notification_id', id)
      .andWhere('user_id', userId)
      .update({
        is_read: true,
        read_at: db.fn.now(),
      });

    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Mark all notifications as read
 */
const markAllAsRead = async (req, res) => {
  try {
    await ensureNotificationsSchema();

    const userId = req.user?.users_id || 1;

    await db('notifications')
      .where('user_id', userId)
      .andWhere('is_read', false)
      .update({
        is_read: true,
        read_at: db.fn.now(),
      });

    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Delete notification
 */
const deleteNotification = async (req, res) => {
  try {
    await ensureNotificationsSchema();

    const { id } = req.params;
    const userId = req.user?.users_id || 1;

    await db('notifications')
      .where('notification_id', id)
      .andWhere('user_id', userId)
      .del();

    res.json({ success: true, message: 'Notification deleted' });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
