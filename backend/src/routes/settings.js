const express = require('express');
const router = express.Router();
const {
  saveSecuritySettings,
  getSecuritySettings,
  saveBusinessSettings,
  getBusinessSettings,
  getDashboardWidgetSettings,
  saveDashboardWidgetSettings,
} = require('../controllers/settingsController');
const { requireAuth } = require('../middleware/authMiddleware');

// @route   GET api/settings/security
// @desc    Get security settings
// @access  Private
router.get('/security', requireAuth, getSecuritySettings);

// @route   POST api/settings/security
// @desc    Save security settings
// @access  Private
router.post('/security', requireAuth, saveSecuritySettings);

// @route   GET api/settings/business
// @desc    Get business settings
// @access  Private
router.get('/business', requireAuth, getBusinessSettings);

// @route   POST api/settings/business
// @desc    Save business settings
// @access  Private
router.post('/business', requireAuth, saveBusinessSettings);

// @route   GET api/settings/dashboard-widgets
// @desc    Get dashboard widget settings
// @access  Private
router.get('/dashboard-widgets', requireAuth, getDashboardWidgetSettings);

// @route   POST api/settings/dashboard-widgets
// @desc    Save dashboard widget settings
// @access  Private (admin only)
router.post('/dashboard-widgets', requireAuth, saveDashboardWidgetSettings);

module.exports = router;
