const db = require('../config/database');

const MODULE_DEFINITIONS = [
  { module: 'dashboard', pageName: 'Dashboard', route: '/dashboard' },
  { module: 'reports', pageName: 'Reports', route: '/dashboard/reports' },
  { module: 'accountant', pageName: 'Purchase Requests', route: '/dashboard/accountant' },
  { module: 'procurement', pageName: 'Purchase Workflow', route: '/dashboard/purchase-requests' },
  { module: 'sales', pageName: 'Sales', route: '/dashboard/sales' },
  { module: 'products', pageName: 'Products', route: '/dashboard/products' },
  { module: 'suppliers', pageName: 'Suppliers', route: '/dashboard/suppliers' },
  { module: 'inventory', pageName: 'Inventory', route: '/dashboard/inventory' },
  { module: 'expenses', pageName: 'Expenses', route: '/dashboard/expenses' },
  { module: 'employees', pageName: 'Employees', route: '/dashboard/employees' },
  { module: 'branches', pageName: 'Branches', route: '/dashboard/branches' },
  { module: 'permissions', pageName: 'Permissions', route: '/dashboard/permissions' },
  { module: 'notifications', pageName: 'Notifications', route: '/dashboard/notifications' },
  { module: 'ideas', pageName: 'Ideas & Plans', route: '/dashboard/ideas' },
  { module: 'settings', pageName: 'Settings', route: '/dashboard/settings' },
  { module: 'audit_logs', pageName: 'Audit Logs', route: '/dashboard/audit-logs' },
  { module: 'login_history', pageName: 'Login History', route: '/dashboard/login-history' },
];

const buildDefaultPermissions = () => {
  const items = [];
  for (const item of MODULE_DEFINITIONS) {
    items.push({
      permission_key: `page_${item.module}`,
      name: `Open ${item.pageName} Page`,
      module: item.module,
      action: 'view',
      route: item.route,
    });
    items.push({
      permission_key: `${item.module}_create`,
      name: `Create ${item.pageName}`,
      module: item.module,
      action: 'create',
      route: item.route,
    });
    items.push({
      permission_key: `${item.module}_edit`,
      name: `Edit ${item.pageName}`,
      module: item.module,
      action: 'edit',
      route: item.route,
    });
    items.push({
      permission_key: `${item.module}_delete`,
      name: `Delete ${item.pageName}`,
      module: item.module,
      action: 'delete',
      route: item.route,
    });
  }
  return items;
};

const DEFAULT_PERMISSIONS = buildDefaultPermissions();

const ensurePermissionTables = async () => {
  const hasPermissionsTable = await db.schema.hasTable('permissions');
  if (!hasPermissionsTable) {
    await db.schema.createTable('permissions', function (table) {
      table.increments('permission_id').primary();
      table.string('permission_key', 120).notNullable().unique();
      table.string('name', 180).notNullable();
      table.string('module', 80).notNullable();
      table.string('action', 80).notNullable();
      table.string('route', 255).nullable();
      table.timestamp('created_at').defaultTo(db.fn.now());
    });
  }

  for (const permission of DEFAULT_PERMISSIONS) {
    const exists = await db('permissions').where({ permission_key: permission.permission_key }).first();
    if (!exists) {
      await db('permissions').insert(permission);
    }
  }

  const hasUserPermissionsTable = await db.schema.hasTable('user_permissions');
  if (!hasUserPermissionsTable) {
    await db.schema.createTable('user_permissions', function (table) {
      table.increments('user_permission_id').primary();
      table.integer('users_id').notNullable();
      table.integer('permission_id').notNullable();
      table.timestamp('created_at').defaultTo(db.fn.now());
      table.unique(['users_id', 'permission_id']);
    });
  }
};

const getPermissionsCatalog = async (req, res) => {
  try {
    await ensurePermissionTables();
    const permissions = await db('permissions')
      .select('permission_id', 'permission_key', 'name', 'module', 'action', 'route')
      .orderBy('module', 'asc')
      .orderBy('permission_id', 'asc');

    res.json({ success: true, data: permissions });
  } catch (error) {
    console.error('Get permissions catalog error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getMyPermissions = async (req, res) => {
  try {
    await ensurePermissionTables();
    const userId = req.user?.users_id || req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const rows = await db('user_permissions as up')
      .join('permissions as p', 'up.permission_id', 'p.permission_id')
      .where('up.users_id', userId)
      .select('p.permission_key');

    const permissionKeys = rows.map((row) => row.permission_key);
    if (String(req.user?.role || '').toLowerCase() === 'admin' && !permissionKeys.includes('page_permissions')) {
      permissionKeys.push('page_permissions');
    }

    res.json({
      success: true,
      data: {
        userId,
        permissionKeys,
        isAdmin: req.user?.role === 'admin',
      },
    });
  } catch (error) {
    console.error('Get my permissions error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getUserPermissions = async (req, res) => {
  try {
    await ensurePermissionTables();
    const { userId } = req.params;
    const user = await db('users').where({ users_id: userId }).first();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const rows = await db('user_permissions as up')
      .join('permissions as p', 'up.permission_id', 'p.permission_id')
      .where('up.users_id', userId)
      .select('up.permission_id', 'p.permission_key');

    const permissionIds = rows.map((row) => row.permission_id);
    const permissionKeys = rows.map((row) => row.permission_key);
    res.json({ success: true, data: { userId: Number(userId), permissionIds, permissionKeys } });
  } catch (error) {
    console.error('Get user permissions error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const updateUserPermissions = async (req, res) => {
  try {
    await ensurePermissionTables();
    const { userId } = req.params;
    const { permissionIds } = req.body;

    if (!Array.isArray(permissionIds)) {
      return res.status(400).json({ success: false, message: 'permissionIds must be an array of numbers' });
    }

    const user = await db('users').where({ users_id: userId }).first();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const normalized = [...new Set(permissionIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0))];
    const validPermissions = await db('permissions')
      .whereIn('permission_id', normalized)
      .select('permission_id');
    const validIds = validPermissions.map((row) => row.permission_id);

    // Keep admins able to manage access by always preserving permissions page visibility.
    if (String(user.role || '').toLowerCase() === 'admin') {
      const permissionsPage = await db('permissions')
        .where({ permission_key: 'page_permissions' })
        .first('permission_id');
      if (permissionsPage && !validIds.includes(permissionsPage.permission_id)) {
        validIds.push(permissionsPage.permission_id);
      }
    }

    await db.transaction(async (trx) => {
      await trx('user_permissions').where({ users_id: userId }).del();
      if (validIds.length > 0) {
        await trx('user_permissions').insert(
          validIds.map((permissionId) => ({
            users_id: Number(userId),
            permission_id: permissionId,
            created_at: db.fn.now(),
          }))
        );
      }
    });

    res.json({
      success: true,
      message: 'Permissions updated successfully',
      data: { userId: Number(userId), permissionIds: validIds },
    });
  } catch (error) {
    console.error('Update user permissions error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getPermissionsCatalog,
  getMyPermissions,
  getUserPermissions,
  updateUserPermissions,
};
