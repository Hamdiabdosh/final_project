const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const { verifyToken } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(verifyToken);

// Customer CRUD operations
router.get('/', customerController.getAllCustomers);
router.get('/dropdown', customerController.getCustomerDropdown);
router.get('/vip', customerController.getVIPCustomers);
router.get('/government', customerController.getGovernmentCustomers);
router.get('/top-buyers', customerController.getTopBuyers);
router.get('/statistics', customerController.getCustomerStatistics);
router.get('/:id', customerController.getCustomerById);
router.post('/', customerController.createCustomer);
router.put('/:id', customerController.updateCustomer);
router.delete('/:id', customerController.deleteCustomer);

module.exports = router;
