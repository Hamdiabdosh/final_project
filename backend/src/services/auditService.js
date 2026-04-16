/**
 * Audit Service - Shared audit logging for all controllers
 */
const db = require('../config/database');

const ensureAuditTable = async () => {
  const hasTable = await db.schema.hasTable('audit_logs');
  if (!hasTable) {
    await db.schema.createTable('audit_logs', (t) => {
      t.increments('audit_log_id').primary();
      t.string('entity_type', 100).notNullable();
      t.integer('entity_id').unsigned().notNullable();
      t.string('action', 100).notNullable();
      t.integer('performed_by').unsigned().nullable();
      t.text('details').nullable();
      t.string('ip_address', 45).nullable();
      t.text('user_agent').nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
    await db.raw('CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id)');
    await db.raw('CREATE INDEX idx_audit_created ON audit_logs(created_at)');
    await db.raw('CREATE INDEX idx_audit_performed ON audit_logs(performed_by)');
  }
};

const logAction = async (entityType, entityId, action, performedBy, details = null, req = null) => {
  try {
    await ensureAuditTable();
    await db('audit_logs').insert({
      entity_type: entityType,
      entity_id: entityId,
      action: action,
      performed_by: performedBy,
      details: details ? (typeof details === 'string' ? details : JSON.stringify(details)) : null,
      ip_address: req?.ip || req?.connection?.remoteAddress || null,
      user_agent: req?.headers?.['user-agent'] || null,
      created_at: db.fn.now()
    });
  } catch (error) {
    console.error('Audit log error:', error);
  }
};

const ENTITY_TYPES = {
  LOGIN: 'login',
  LOGOUT: 'logout',
  USER: 'user',
  BRANCH: 'branch',
  PRODUCT: 'product',
  SUPPLIER: 'supplier',
  PURCHASE_REQUEST: 'purchase_request',
  SALE: 'sale',
  INVENTORY: 'inventory',
  INVENTORY_TRANSFER: 'inventory_transfer',
  EXPENSE: 'expense',
  STOCK_RECEIPT: 'stock_receipt',
  NOTIFICATION: 'notification',
  PERMISSION: 'permission',
  CUSTOMER: 'customer',
  IDEA: 'idea',
  ISSUE_REPORT: 'issue_report',
};

const ACTIONS = {
  CREATE: 'created',
  UPDATE: 'updated',
  DELETE: 'deleted',
  VIEW: 'viewed',
  LOGIN: 'login',
  LOGOUT: 'logout',
  FAILED: 'failed',
  APPROVE: 'approved',
  REJECT: 'rejected',
  VERIFY: 'verified',
  SEND: 'sent',
  RECEIVE: 'received',
  CANCEL: 'cancelled',
  CLOSE: 'closed',
  ARCHIVE: 'archived',
  UPLOAD: 'uploaded',
  DOWNLOAD: 'downloaded',
  CREATE_PR: 'created_pr',
  UPDATE_PR: 'updated_pr',
  APPROVE_PR: 'approved_pr',
  REJECT_PR: 'rejected_pr',
  VERIFY_PR: 'verified_pr',
  CREATE_SALE: 'created_sale',
  UPDATE_SALE: 'updated_sale',
  DELETE_SALE: 'deleted_sale',
  CREATE_PRODUCT: 'created_product',
  UPDATE_PRODUCT: 'updated_product',
  DELETE_PRODUCT: 'deleted_product',
  CREATE_SUPPLIER: 'created_supplier',
  UPDATE_SUPPLIER: 'updated_supplier',
  DELETE_SUPPLIER: 'deleted_supplier',
  CREATE_EXPENSE: 'created_expense',
  UPDATE_EXPENSE: 'updated_expense',
  DELETE_EXPENSE: 'deleted_expense',
  CREATE_USER: 'created_user',
  UPDATE_USER: 'updated_user',
  DELETE_USER: 'deleted_user',
  CREATE_BRANCH: 'created_branch',
  UPDATE_BRANCH: 'updated_branch',
  DELETE_BRANCH: 'deleted_branch',
  CREATE_TRANSFER: 'created_transfer',
  SEND_TRANSFER: 'sent_transfer',
  RECEIVE_TRANSFER: 'received_transfer',
  CREATE_NOTIFICATION: 'created_notification',
  SEND_NOTIFICATION: 'sent_notification',
};

module.exports = {
  ensureAuditTable,
  logAction,
  ENTITY_TYPES,
  ACTIONS,
};