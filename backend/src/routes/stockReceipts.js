/**
 * Stock Receipts Routes
 */

const express = require('express');
const router = express.Router();
const stockReceiptController = require('../controllers/stockReceiptController');
const { verifyToken } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(verifyToken);

// Helper endpoints
router.get('/requests/ready', stockReceiptController.getReadyToReceiveRequests);
router.get('/history', stockReceiptController.getReceivedHistory);

// Stock Receipt CRUD
router.get('/', stockReceiptController.getAllStockReceipts);
router.get('/:id', stockReceiptController.getStockReceiptById);
router.post('/', stockReceiptController.createStockReceipt);

// Inspection and acceptance
router.put('/:id/inspect', stockReceiptController.inspectReceipt);
router.put('/:id/accept', stockReceiptController.acceptReceipt);
router.put('/:id/reject', stockReceiptController.rejectReceipt);

module.exports = router;
