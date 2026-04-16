const express = require('express');
const router = express.Router();
const {
  getInventoryMovements,
  getInventoryMovement,
  createInventoryMovement,
  getMovementStats
} = require('../controllers/inventoryController');
const {
  getAllTransfers,
  getTransferById,
  createTransfer,
  sendTransfer,
  receiveTransfer,
  cancelTransfer,
  requestTransferApproval,
  processTransferApproval,
} = require('../controllers/transferController');

// Get all inventory movements with filters
router.get('/movements', getInventoryMovements);

// Get movement statistics
router.get('/movements/stats', getMovementStats);

// Get single movement
router.get('/movements/:id', getInventoryMovement);

// Create inventory movement
router.post('/movements', createInventoryMovement);

// Inventory Transfers (Multi-Warehouse)
router.get('/transfers', getAllTransfers);
router.get('/transfers/:id', getTransferById);
router.post('/transfers', createTransfer);
router.post('/transfers/:id/send', sendTransfer);
router.post('/transfers/:id/receive', receiveTransfer);
router.post('/transfers/:id/cancel', cancelTransfer);
router.post('/transfers/:id/request-approval', requestTransferApproval);
router.post('/transfers/:id/process-approval', processTransferApproval);

module.exports = router;
