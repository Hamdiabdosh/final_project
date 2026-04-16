const express = require('express');
const router = express.Router();
const { createSale, getAllSales, getUserSales, getSaleById, approveDiscount } = require('../controllers/salesController');
const { verifyToken } = require('../middleware/authMiddleware');

router.use((req, res, next) => {
  console.log(`[sales-route] ${req.method} ${req.originalUrl}`);
  next();
});

router.get('/__marker', (req, res) => {
  res.json({ marker: 'sales-route-patched', at: new Date().toISOString() });
});

// @route   POST api/sales
// @desc    Create a new sale
// @access  Private
router.post('/', verifyToken, createSale);

// @route   GET api/sales
// @desc    Get all sales
// @access  Private
router.get('/', verifyToken, getAllSales);

// @route   GET api/sales/user
// @desc    Get sales for current user
// @access  Private
router.get('/user', verifyToken, getUserSales);

// @route   GET api/sales/:id
// @desc    Get a specific sale by ID
// @access  Private
router.get('/:id', verifyToken, getSaleById);

// @route   PUT api/sales/:saleId/approve-discount
// @desc    Approve or reject a discount request
// @access  Private (Manager)
router.put('/:saleId/approve-discount', verifyToken, approveDiscount);

module.exports = router;
