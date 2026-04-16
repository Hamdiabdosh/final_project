exports.up = async function (knex) {
  const exists = await knex.schema.hasTable('permissions');
  if (!exists) {
    await knex.schema.createTable('permissions', function (table) {
      table.increments('permission_id').primary();
      table.string('permission_key', 120).notNullable().unique();
      table.string('name', 180).notNullable();
      table.string('module', 80).notNullable();
      table.string('action', 80).notNullable();
      table.string('route', 255).nullable();
      table.timestamp('created_at').defaultTo(knex.fn.now());
    });
  }

  const defaultPermissions = [
    { permission_key: 'page_dashboard', name: 'Open Dashboard', module: 'dashboard', action: 'view', route: '/dashboard' },
    { permission_key: 'page_reports', name: 'Open Reports Page', module: 'reports', action: 'view', route: '/dashboard/reports' },
    { permission_key: 'page_procurement', name: 'Open Purchase Workflow Page', module: 'procurement', action: 'view', route: '/dashboard/purchase-requests' },
    { permission_key: 'procurement_create', name: 'Create Purchase Workflow Records', module: 'procurement', action: 'create', route: '/api/purchase-requests' },
    { permission_key: 'procurement_edit', name: 'Edit Purchase Workflow Records', module: 'procurement', action: 'edit', route: '/api/purchase-requests/:id' },
    { permission_key: 'page_expenses', name: 'Open Expenses Page', module: 'expenses', action: 'view', route: '/dashboard/expenses' },
    { permission_key: 'expenses_create', name: 'Create Expense', module: 'expenses', action: 'create', route: '/api/expenses' },
    { permission_key: 'expenses_edit', name: 'Edit Expense', module: 'expenses', action: 'edit', route: '/api/expenses/:id' },
    { permission_key: 'expenses_delete', name: 'Delete Expense', module: 'expenses', action: 'delete', route: '/api/expenses/:id' },
    { permission_key: 'page_employees', name: 'Open Employees Page', module: 'employees', action: 'view', route: '/dashboard/employees' },
    { permission_key: 'page_branches', name: 'Open Branches Page', module: 'branches', action: 'view', route: '/dashboard/branches' },
    { permission_key: 'page_permissions', name: 'Open Permissions Page', module: 'permissions', action: 'view', route: '/dashboard/permissions' },
    { permission_key: 'page_notifications', name: 'Open Notifications Page', module: 'notifications', action: 'view', route: '/dashboard/notifications' },
    { permission_key: 'page_settings', name: 'Open Settings Page', module: 'settings', action: 'view', route: '/dashboard/settings' },
  ];

  for (const permission of defaultPermissions) {
    const existsPermission = await knex('permissions')
      .where({ permission_key: permission.permission_key })
      .first();
    if (!existsPermission) {
      await knex('permissions').insert(permission);
    }
  }
};

exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('permissions');
};
