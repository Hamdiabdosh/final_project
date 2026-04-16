/**
 * Settings Controller
 * Handles security and application settings
 */

const db = require('../config/database');

const ROLE_TIMEOUTS_DEFAULT = {
  admin: 60,
  manager: 240,
  procurement: 90,
  accountant: 120,
  inventory_staff: 30,
  cashier: 15,
};

const RATE_LIMIT_DEFAULT = {
  enabled: true,
  maxAttempts: 5,
  lockoutMinutes: 15,
};

// Save security settings
const saveSecuritySettings = async (req, res) => {
  try {
    const userId = req.user?.users_id || 1;
    const {
      role_timeouts,
      rate_limiting,
      branch_id,
    } = req.body;

    // Save to settings table (create if not exists)
    const hasSettings = await db.schema.hasTable('system_settings');
    if (!hasSettings) {
      await db.schema.createTable('system_settings', (t) => {
        t.increments('setting_id').primary();
        t.string('setting_key', 100).notNullable().unique();
        t.text('setting_value');
        t.integer('branch_id').unsigned().nullable();
        t.integer('updated_by').unsigned().nullable();
        t.timestamp('updated_at').defaultTo(db.fn.now());
      });
    }

    // Save role timeouts
    if (role_timeouts) {
      for (const [role, minutes] of Object.entries(role_timeouts)) {
        const existing = await db('system_settings')
          .where('setting_key', `role_timeout_${role}`)
          .first();

        if (existing) {
          await db('system_settings')
            .where('setting_id', existing.setting_id)
            .update({
              setting_value: JSON.stringify({ minutes }),
              updated_by: userId,
              updated_at: db.fn.now(),
            });
        } else {
          await db('system_settings').insert({
            setting_key: `role_timeout_${role}`,
            setting_value: JSON.stringify({ minutes }),
            updated_by: userId,
            updated_at: db.fn.now(),
          });
        }
      }
    }

    // Save rate limiting settings
    if (rate_limiting) {
      const existing = await db('system_settings')
        .where('setting_key', 'rate_limiting')
        .first();

      if (existing) {
        await db('system_settings')
          .where('setting_id', existing.setting_id)
          .update({
            setting_value: JSON.stringify(rate_limiting),
            updated_by: userId,
            updated_at: db.fn.now(),
          });
      } else {
        await db('system_settings').insert({
          setting_key: 'rate_limiting',
          setting_value: JSON.stringify(rate_limiting),
          updated_by: userId,
          updated_at: db.fn.now(),
        });
      }
    }

    res.json({
      success: true,
      message: 'Security settings saved successfully',
    });
  } catch (error) {
    console.error('Save security settings error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Get security settings
const getSecuritySettings = async (req, res) => {
  try {
    const hasSettings = await db.schema.hasTable('system_settings');
    
    let roleTimeouts = { ...ROLE_TIMEOUTS_DEFAULT };
    let rateLimiting = { ...RATE_LIMIT_DEFAULT };

    if (hasSettings) {
      // Get role timeouts
      const timeoutSettings = await db('system_settings')
        .where('setting_key', 'like', 'role_timeout_%')
        .select('setting_key', 'setting_value');

      for (const setting of timeoutSettings) {
        const role = setting.setting_key.replace('role_timeout_', '');
        try {
          const value = JSON.parse(setting.setting_value);
          roleTimeouts[role] = value.minutes;
        } catch (e) {
          // Use default
        }
      }

      // Get rate limiting
      const rateLimitSetting = await db('system_settings')
        .where('setting_key', 'rate_limiting')
        .first();

      if (rateLimitSetting) {
        try {
          rateLimiting = JSON.parse(rateLimitSetting.setting_value);
        } catch (e) {
          // Use default
        }
      }
    }

    res.json({
      success: true,
      data: {
        role_timeouts: roleTimeouts,
        rate_limiting: rateLimiting,
      },
    });
  } catch (error) {
    console.error('Get security settings error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const BUSINESS_DEFAULTS = {
  businessName: "My Business",
  businessTIN: "",
  currency: "ETB",
  taxRate: 15,
  email: "owner@example.com",
  phone: "",
  address: "",
  logo: null,
};

// Save business settings
const saveBusinessSettings = async (req, res) => {
  try {
    const userId = req.user?.users_id || 1;
    const {
      businessName,
      businessTIN,
      currency,
      taxRate,
      email,
      phone,
      address,
      logo,
    } = req.body;

    const hasSettings = await db.schema.hasTable('system_settings');
    if (!hasSettings) {
      await db.schema.createTable('system_settings', (t) => {
        t.increments('setting_id').primary();
        t.string('setting_key', 100).notNullable().unique();
        t.text('setting_value');
        t.integer('branch_id').unsigned().nullable();
        t.integer('updated_by').unsigned().nullable();
        t.timestamp('updated_at').defaultTo(db.fn.now());
      });
    }

    const businessSettings = {
      businessName,
      businessTIN,
      currency,
      taxRate,
      email,
      phone,
      address,
      logo,
    };

    const existing = await db('system_settings')
      .where('setting_key', 'business_settings')
      .first();

    if (existing) {
      await db('system_settings')
        .where('setting_id', existing.setting_id)
        .update({
          setting_value: JSON.stringify(businessSettings),
          updated_by: userId,
          updated_at: db.fn.now(),
        });
    } else {
      await db('system_settings').insert({
        setting_key: 'business_settings',
        setting_value: JSON.stringify(businessSettings),
        updated_by: userId,
        updated_at: db.fn.now(),
      });
    }

    res.json({
      success: true,
      message: 'Business settings saved successfully',
    });
  } catch (error) {
    console.error('Save business settings error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Get business settings
const getBusinessSettings = async (req, res) => {
  try {
    const hasSettings = await db.schema.hasTable('system_settings');
    let businessSettings = { ...BUSINESS_DEFAULTS };

    if (hasSettings) {
      const setting = await db('system_settings')
        .where('setting_key', 'business_settings')
        .first();

      if (setting && setting.setting_value) {
        try {
          businessSettings = { ...BUSINESS_DEFAULTS, ...JSON.parse(setting.setting_value) };
        } catch (e) {
          // Use defaults
        }
      }
    }

    res.json({
      success: true,
      data: businessSettings,
    });
  } catch (error) {
    console.error('Get business settings error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Get dashboard widget settings
const getDashboardWidgetSettings = async (req, res) => {
  try {
    const { role } = req.query;
    
    let query = db('dashboard_widget_settings').orderBy('position');
    if (role) {
      query = query.where('role', role);
    }
    
    const settings = await query;
    
    const formattedSettings = {};
    const roles = [...new Set(settings.map(s => s.role))];
    
    for (const r of roles) {
      formattedSettings[r] = {};
      const roleSettings = settings.filter(s => s.role === r);
      for (const s of roleSettings) {
        formattedSettings[r][s.widget_key] = s.enabled;
      }
    }
    
    res.json({
      success: true,
      data: formattedSettings,
    });
  } catch (error) {
    console.error('Get widget settings error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Save dashboard widget settings
const saveDashboardWidgetSettings = async (req, res) => {
  try {
    const userId = req.user?.users_id || 1;
    const { role_widgets } = req.body;
    
    if (!role_widgets || typeof role_widgets !== 'object') {
      return res.status(400).json({ success: false, message: 'Invalid widget settings' });
    }
    
    for (const [role, widgets] of Object.entries(role_widgets)) {
      if (!widgets || typeof widgets !== 'object') continue;
      
      for (const [widgetKey, enabled] of Object.entries(widgets)) {
        const existing = await db('dashboard_widget_settings')
          .where('role', role)
          .where('widget_key', widgetKey)
          .first();
        
        if (existing) {
          await db('dashboard_widget_settings')
            .where('setting_id', existing.setting_id)
            .update({ 
              enabled: Boolean(enabled),
              updated_at: db.fn.now(),
            });
        } else {
          await db('dashboard_widget_settings').insert({
            role,
            widget_key: widgetKey,
            enabled: Boolean(enabled),
            position: 0,
            created_at: db.fn.now(),
            updated_at: db.fn.now(),
          });
        }
      }
    }
    
    res.json({
      success: true,
      message: 'Dashboard widget settings saved successfully',
    });
  } catch (error) {
    console.error('Save widget settings error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  saveSecuritySettings,
  getSecuritySettings,
  saveBusinessSettings,
  getBusinessSettings,
  getDashboardWidgetSettings,
  saveDashboardWidgetSettings,
};
