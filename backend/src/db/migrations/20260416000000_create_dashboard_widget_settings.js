/**
 * Migration: Create Dashboard Widget Settings Table
 * Purpose: Store dashboard widget visibility settings per role
 */

exports.up = async function(knex) {
  const hasTable = await knex.schema.hasTable('dashboard_widget_settings');
  if (hasTable) return;

  await knex.schema.createTable('dashboard_widget_settings', (table) => {
    table.increments('setting_id').primary();
    table.string('role', 50).notNullable();
    table.string('widget_key', 50).notNullable();
    table.boolean('enabled').defaultTo(true);
    table.integer('position').defaultTo(0);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    table.unique(['role', 'widget_key']);
  });

  // Insert default settings for all roles
  const defaultSettings = [
    // Admin - all enabled
    { role: 'admin', widget_key: 'recentSales', enabled: true, position: 1 },
    { role: 'admin', widget_key: 'topProducts', enabled: true, position: 2 },
    { role: 'admin', widget_key: 'lowStock', enabled: true, position: 3 },
    { role: 'admin', widget_key: 'activityFeed', enabled: true, position: 4 },
    { role: 'admin', widget_key: 'revenueChart', enabled: true, position: 5 },
    { role: 'admin', widget_key: 'inventorySummary', enabled: true, position: 6 },
    { role: 'admin', widget_key: 'purchaseRequests', enabled: true, position: 7 },
    { role: 'admin', widget_key: 'quickActions', enabled: true, position: 8 },
    
    // Manager
    { role: 'manager', widget_key: 'recentSales', enabled: true, position: 1 },
    { role: 'manager', widget_key: 'topProducts', enabled: true, position: 2 },
    { role: 'manager', widget_key: 'lowStock', enabled: true, position: 3 },
    { role: 'manager', widget_key: 'activityFeed', enabled: true, position: 4 },
    { role: 'manager', widget_key: 'revenueChart', enabled: true, position: 5 },
    { role: 'manager', widget_key: 'inventorySummary', enabled: true, position: 6 },
    { role: 'manager', widget_key: 'purchaseRequests', enabled: true, position: 7 },
    { role: 'manager', widget_key: 'quickActions', enabled: true, position: 8 },
    
    // Accountant
    { role: 'accountant', widget_key: 'recentSales', enabled: true, position: 1 },
    { role: 'accountant', widget_key: 'topProducts', enabled: false, position: 2 },
    { role: 'accountant', widget_key: 'lowStock', enabled: true, position: 3 },
    { role: 'accountant', widget_key: 'activityFeed', enabled: true, position: 4 },
    { role: 'accountant', widget_key: 'revenueChart', enabled: true, position: 5 },
    { role: 'accountant', widget_key: 'inventorySummary', enabled: false, position: 6 },
    { role: 'accountant', widget_key: 'purchaseRequests', enabled: true, position: 7 },
    { role: 'accountant', widget_key: 'quickActions', enabled: true, position: 8 },
    
    // Procurement
    { role: 'procurement', widget_key: 'recentSales', enabled: false, position: 1 },
    { role: 'procurement', widget_key: 'topProducts', enabled: true, position: 2 },
    { role: 'procurement', widget_key: 'lowStock', enabled: true, position: 3 },
    { role: 'procurement', widget_key: 'activityFeed', enabled: true, position: 4 },
    { role: 'procurement', widget_key: 'revenueChart', enabled: false, position: 5 },
    { role: 'procurement', widget_key: 'inventorySummary', enabled: true, position: 6 },
    { role: 'procurement', widget_key: 'purchaseRequests', enabled: true, position: 7 },
    { role: 'procurement', widget_key: 'quickActions', enabled: true, position: 8 },
    
    // Inventory Staff
    { role: 'inventory_staff', widget_key: 'recentSales', enabled: false, position: 1 },
    { role: 'inventory_staff', widget_key: 'topProducts', enabled: false, position: 2 },
    { role: 'inventory_staff', widget_key: 'lowStock', enabled: true, position: 3 },
    { role: 'inventory_staff', widget_key: 'activityFeed', enabled: true, position: 4 },
    { role: 'inventory_staff', widget_key: 'revenueChart', enabled: false, position: 5 },
    { role: 'inventory_staff', widget_key: 'inventorySummary', enabled: true, position: 6 },
    { role: 'inventory_staff', widget_key: 'purchaseRequests', enabled: true, position: 7 },
    { role: 'inventory_staff', widget_key: 'quickActions', enabled: true, position: 8 },
    
    // Cashier
    { role: 'cashier', widget_key: 'recentSales', enabled: true, position: 1 },
    { role: 'cashier', widget_key: 'topProducts', enabled: false, position: 2 },
    { role: 'cashier', widget_key: 'lowStock', enabled: false, position: 3 },
    { role: 'cashier', widget_key: 'activityFeed', enabled: true, position: 4 },
    { role: 'cashier', widget_key: 'revenueChart', enabled: false, position: 5 },
    { role: 'cashier', widget_key: 'inventorySummary', enabled: false, position: 6 },
    { role: 'cashier', widget_key: 'purchaseRequests', enabled: false, position: 7 },
    { role: 'cashier', widget_key: 'quickActions', enabled: true, position: 8 },
  ];

  await knex('dashboard_widget_settings').insert(defaultSettings);
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('dashboard_widget_settings');
};