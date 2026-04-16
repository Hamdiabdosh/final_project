const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { logLoginEvent, getLoginHistory, getLoginStats, ensureLoginHistoryTable } = require('../controllers/authController');
const audit = require('../services/auditService');

// Simple auth middleware inline
const simpleAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (ex) {
    res.status(400).json({ message: 'Invalid token.' });
  }
};

// Get login function from controller
const { login } = require('../controllers/authController');

// @route   POST api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', login);

// @route   POST api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', simpleAuth, async (req, res) => {
  try {
    const userId = req.user?.users_id || req.user?.id;
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    
    if (userId) {
      await logLoginEvent(userId, 'logout', ipAddress, userAgent, 'success');
      await audit.logAction(audit.ENTITY_TYPES.LOGOUT, userId, audit.ACTIONS.LOGOUT, userId, { ip: ipAddress }, req);
    }
    
    res.json({ message: 'Logout successful' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// @route   GET api/auth/login-history
// @desc    Get login history
// @access  Private (Admin/Manager)
router.get('/login-history', simpleAuth, getLoginHistory);

// @route   GET api/auth/login-stats
// @desc    Get login statistics
// @access  Private (Admin/Manager)
router.get('/login-stats', simpleAuth, getLoginStats);

module.exports = router;