/**
 * Audit Controller - Tracks all system activities for admin/manager
 */
const db = require('../config/database');
const audit = require('../services/auditService');

const getAuditLogs = async (req, res) => {
  try {
    await ensureAuditTable();
    const { page = 1, limit = 50, entity_type, action, date_from, date_to } = req.query;
    
    let query = db('audit_logs as al')
      .select('al.*', 'u.username as performed_by_name')
      .leftJoin('users as u', 'al.performed_by', 'u.users_id')
      .orderBy('al.created_at', 'desc');

    if (entity_type) query = query.where('al.entity_type', entity_type);
    if (action) query = query.where('al.action', action);
    if (date_from) query = query.where('al.created_at', '>=', date_from);
    if (date_to) query = query.where('al.created_at', '<=', date_to + ' 23:59:59');

    const offset = (page - 1) * limit;
    const logs = await query.limit(parseInt(limit)).offset(offset);
    
    const countQuery = db('audit_logs');
    if (entity_type) countQuery.where('entity_type', entity_type);
    if (action) countQuery.where('action', action);
    const total = await countQuery.count('* as total').first();

    res.json({
      success: true,
      data: logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: total?.total || 0,
        pages: Math.ceil((total?.total || 0) / limit)
      }
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getAuditSummary = async (req, res) => {
  try {
    await ensureAuditTable();
    const today = new Date().toISOString().slice(0, 10);
    
    const totalLogs = await db('audit_logs').count('* as total').first();
    const todayLogs = await db('audit_logs').where('created_at', '>=', today).count('* as total').first();
    
    const byEntity = await db('audit_logs')
      .select('entity_type')
      .count('* as count')
      .groupBy('entity_type')
      .orderByRaw('COUNT(*) DESC')
      .limit(5);

    res.json({
      success: true,
      data: {
        total_logs: totalLogs?.total || 0,
        today_logs: todayLogs?.total || 0,
        by_entity: byEntity
      }
    });
  } catch (error) {
    console.error('Get audit summary error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getUserActions = async (req, res) => {
  try {
    await ensureAuditTable();
    const { user_id, login_time, limit = 50 } = req.query;
    
    if (!user_id || !login_time) {
      return res.status(400).json({ success: false, message: 'user_id and login_time are required' });
    }

    const actions = await db('audit_logs')
      .select('audit_log_id', 'entity_type', 'entity_id', 'action', 'details', 'created_at')
      .where('performed_by', user_id)
      .where('created_at', '>=', login_time)
      .orderBy('created_at', 'desc')
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: actions
    });
  } catch (error) {
    console.error('Get user actions error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  ensureAuditTable: audit.ensureAuditTable,
  logAction: audit.logAction,
  getAuditLogs,
  getAuditSummary,
  getUserActions
};