const db = require('../config/database');
const jwt = require('jsonwebtoken');
const { comparePassword } = require('../services/passwordService');
const audit = require('../services/auditService');

// Ensure login_history table exists
const ensureLoginHistoryTable = async () => {
  const hasTable = await db.schema.hasTable('login_history');
  if (!hasTable) {
    await db.schema.createTable('login_history', (t) => {
      t.increments('login_id').primary();
      t.integer('user_id').unsigned().notNullable();
      t.string('action', 50).notNullable(); // 'login', 'logout', 'failed'
      t.string('ip_address', 45).nullable();
      t.string('user_agent', 500).nullable();
      t.string('status', 20).defaultTo('success'); // 'success', 'failed'
      t.text('failure_reason').nullable();
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
    await db.raw('CREATE INDEX idx_login_user ON login_history(user_id)');
    await db.raw('CREATE INDEX idx_login_created ON login_history(created_at)');
  }
};

const logLoginEvent = async (userId, action, ipAddress, userAgent, status, failureReason = null) => {
  try {
    await ensureLoginHistoryTable();
    await db('login_history').insert({
      user_id: userId,
      action: action,
      ip_address: ipAddress,
      user_agent: userAgent,
      status: status,
      failure_reason: failureReason,
      created_at: db.fn.now()
    });
  } catch (error) {
    console.error('Login history log error:', error);
  }
};

const login = async (req, res) => {
  console.log('Login attempt:', { email: req.body.email });
  const { email, password } = req.body;
  const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
  const userAgent = req.headers['user-agent'] || 'unknown';

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const user = await db('users').where({ email }).first();
    console.log('User found:', !!user);

    if (!user) {
      // Log failed login attempt
      await logLoginEvent(null, 'failed', ipAddress, userAgent, 'failed', 'User not found');
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const storedPasswordHash = user.password_hash || user.password;
    if (!storedPasswordHash) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const isMatch = await comparePassword(password, storedPasswordHash);
    console.log('Password match:', isMatch);

    if (!isMatch) {
      // Log failed login attempt
      await logLoginEvent(user.users_id || user.user_id, 'failed', ipAddress, userAgent, 'failed', 'Invalid password');
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const isActive = user.status ? user.status === 'active' : Boolean(user.is_active);
    if (!isActive) {
      await logLoginEvent(user.users_id || user.user_id, 'failed', ipAddress, userAgent, 'failed', 'Account inactive');
      return res.status(401).json({ message: 'Account is inactive.' });
    }

    const resolvedUserId = user.users_id || user.user_id;

    // Log successful login
    await logLoginEvent(resolvedUserId, 'login', ipAddress, userAgent, 'success');
    try {
      await audit.logAction(audit.ENTITY_TYPES.LOGIN, resolvedUserId, audit.ACTIONS.LOGIN, resolvedUserId, { email: user.email, ip: ipAddress }, req);
    } catch (e) {
      console.error('Audit log error:', e);
    }

    const payload = {
      id: resolvedUserId,
      users_id: resolvedUserId,
      role: user.role,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });

    res.json({
      message: 'Login successful!',
      token,
      user: {
        id: resolvedUserId,
        name: user.username || user.full_name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Log logout
const logout = async (req, res) => {
  try {
    const userId = req.user?.users_id || req.user?.id;
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    
    if (userId) {
      await logLoginEvent(userId, 'logout', ipAddress, userAgent, 'success');
      try {
        await audit.logAction(audit.ENTITY_TYPES.LOGOUT, userId, audit.ACTIONS.LOGOUT, userId, { ip: ipAddress }, req);
      } catch (e) {
        console.error('Audit log error:', e);
      }
    }
    
    res.json({ message: 'Logout successful' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Get login history
const getLoginHistory = async (req, res) => {
  try {
    await ensureLoginHistoryTable();
    const { page = 1, limit = 50, user_id, action, date_from, date_to } = req.query;
    
    let query = db('login_history as lh')
      .select('lh.*', 'u.username', 'u.email', 'u.role')
      .leftJoin('users as u', 'lh.user_id', 'u.users_id')
      .orderBy('lh.created_at', 'desc');

    if (user_id) query = query.where('lh.user_id', user_id);
    if (action) query = query.where('lh.action', action);
    if (date_from) query = query.where('lh.created_at', '>=', date_from);
    if (date_to) query = query.where('lh.created_at', '<=', date_to + ' 23:59:59');

    const offset = (page - 1) * limit;
    let logs = await query.limit(parseInt(limit) * 2).offset(offset);
    
    // Get logout times for each login
    const loginIds = logs.filter(l => l.action === 'login').map(l => l.login_id);
    let logoutMap = {};
    if (loginIds.length > 0) {
      const logouts = await db('login_history')
        .select('user_id', 'created_at')
        .where('action', 'logout')
        .whereIn('user_id', logs.map(l => l.user_id))
        .orderBy('created_at', 'asc');
      
      // Map logout times to logins (next logout after each login)
      logouts.forEach(logout => {
        logs.forEach(log => {
          if (log.action === 'login' && log.user_id === logout.user_id && 
              new Date(logout.created_at) > new Date(log.created_at) && 
              (!log.logout_time || new Date(logout.created_at) < new Date(log.logout_time))) {
            log.logout_time = logout.created_at;
          }
        });
      });
    }
    
    // Re-sort by created_at desc after mapping
    logs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    logs = logs.slice(0, parseInt(limit));
    
    const countQuery = db('login_history');
    if (user_id) countQuery.where('user_id', user_id);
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
    console.error('Get login history error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Get login statistics
const getLoginStats = async (req, res) => {
  try {
    await ensureLoginHistoryTable();
    const today = new Date().toISOString().slice(0, 10);
    
    const totalLogins = await db('login_history').where('action', 'login').count('* as total').first();
    const todayLogins = await db('login_history').where('action', 'login').where('created_at', '>=', today).count('* as total').first();
    const failedLogins = await db('login_history').where('action', 'failed').count('* as total').first();
    
    // Count active sessions (logins without logout)
    const activeSessions = await db('login_history as lh')
      .select('lh.user_id')
      .leftJoin('login_history as lh2', function() {
        this.on('lh.user_id', '=', 'lh2.user_id')
          .andOn('lh2.action', '=', db.raw('?', ['logout']))
          .andOn('lh2.created_at', '>', db.raw('lh.created_at'))
      })
      .where('lh.action', 'login')
      .whereNull('lh2.login_id')
      .count('* as total')
      .first();
    
    const topUsers = await db('login_history as lh')
      .select('u.username', 'u.role', db.raw('COUNT(*) as login_count'))
      .leftJoin('users as u', 'lh.user_id', 'u.users_id')
      .where('lh.action', 'login')
      .groupBy('u.username', 'u.role')
      .orderByRaw('COUNT(*) DESC')
      .limit(5);

    const recentFailed = await db('login_history as lh')
      .select('lh.*', 'u.username', 'u.email')
      .leftJoin('users as u', 'lh.user_id', 'u.users_id')
      .where('lh.action', 'failed')
      .orderBy('lh.created_at', 'desc')
      .limit(5);

    res.json({
      success: true,
      data: {
        total_logins: totalLogins?.total || 0,
        today_logins: todayLogins?.total || 0,
        failed_logins: failedLogins?.total || 0,
        active_sessions: activeSessions?.total || 0,
        top_users: topUsers,
        recent_failed: recentFailed
      }
    });
  } catch (error) {
    console.error('Get login stats error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  login,
  logout,
  logLoginEvent,
  getLoginHistory,
  getLoginStats,
  ensureLoginHistoryTable
};