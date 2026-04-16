const express = require('express');
const router = express.Router();
const { 
  getAllVariants, 
  getVariantById, 
  getVariantsByProductId,
  createVariant, 
  updateVariant, 
  deleteVariant,
  updateVariantStock,
  getLowStockVariants
} = require('../controllers/variantController');
const { verifyToken } = require('../middleware/authMiddleware');
const { uploadVariantSingle } = require('../middleware/uploadMiddleware');

// Variant routes
// GET /api/variants - Get all variants
router.get('/', verifyToken, getAllVariants);

// GET /api/variants/low-stock - Get variants with low stock
router.get('/low-stock', verifyToken, getLowStockVariants);

// GET /api/variants/product/:productId - Get variants by product ID
router.get('/product/:productId', verifyToken, getVariantsByProductId);

// GET /api/variants/:id - Get single variant
router.get('/:id', verifyToken, getVariantById);

// POST /api/variants - Create variant
router.post('/', verifyToken, createVariant);

// PUT /api/variants/:id - Update variant
router.put('/:id', verifyToken, uploadVariantSingle, updateVariant);

// PUT /api/variants/:id/stock - Update variant stock only
router.put('/:id/stock', verifyToken, updateVariantStock);

// DELETE /api/variants/:id - Delete variant
router.delete('/:id', verifyToken, deleteVariant);

module.exports = router;
