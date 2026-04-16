const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { getAuditLogs, getAuditSummary, getUserActions } = require('../controllers/auditController');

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

router.get('/', simpleAuth, getAuditLogs);
router.get('/summary', simpleAuth, getAuditSummary);
router.get('/user-actions', simpleAuth, getUserActions);

module.exports = router;