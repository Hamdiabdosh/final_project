const express = require('express');
const router = express.Router();
const issueReportController = require('../controllers/issueReportController');

// All routes require authentication
const authMiddleware = require('../middleware/authMiddleware');

// Create issue report
router.post('/', authMiddleware, issueReportController.createIssueReport);

// Get all issue reports
router.get('/', authMiddleware, issueReportController.getAllIssueReports);

// Get single issue report
router.get('/:id', authMiddleware, issueReportController.getIssueReport);

// Update issue report
router.put('/:id', authMiddleware, issueReportController.updateIssueReport);

// Send issue report to accountant
router.post('/send-to-accountant', authMiddleware, issueReportController.sendToAccountant);

// Mark report as resolved
router.post('/:id/resolve', authMiddleware, issueReportController.resolveReport);

module.exports = router;
