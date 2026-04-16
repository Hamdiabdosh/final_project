const express = require('express');
const router = express.Router();
const { 
  createProduct, createProductWithVariants, getAllProducts, getProductById, updateProduct, 
  deleteProduct, searchProducts, getCategories, createCategory, updateProductWithVariants, archiveProduct
} = require('../controllers/productController');
const { verifyToken } = require('../middleware/authMiddleware');
const { uploadSingle, upload } = require('../middleware/uploadMiddleware');

// Product routes
router.get('/', verifyToken, getAllProducts);
router.get('/search', verifyToken, searchProducts);
router.get('/:id', verifyToken, getProductById);

// Create with image upload
router.post('/', verifyToken, uploadSingle, createProduct);

// Create product with multiple variants at once
router.post(
  '/with-variants',
  verifyToken,
  upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'variant_images', maxCount: 50 },
    { name: 'variant_images[]', maxCount: 50 },
  ]),
  createProductWithVariants
);

// Update product with multiple variants at once
router.put(
  '/with-variants/:id',
  verifyToken,
  upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'variant_images', maxCount: 50 },
    { name: 'variant_images[]', maxCount: 50 },
  ]),
  updateProductWithVariants
);

router.put('/:id', verifyToken, uploadSingle, updateProduct);
router.patch('/:id/archive', verifyToken, archiveProduct);
router.delete('/:id', verifyToken, deleteProduct);

// Category routes
router.get('/categories/list', verifyToken, getCategories);
router.post('/categories', verifyToken, createCategory);

module.exports = router;
