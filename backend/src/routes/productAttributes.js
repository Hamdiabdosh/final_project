const express = require('express');
const router = express.Router();
const productAttributeController = require('../controllers/productAttributeController');
const { verifyToken } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(verifyToken);

// Routes for product attributes
router.get('/', productAttributeController.getAllAttributes);
router.get('/:id', productAttributeController.getAttributeById);
router.post('/', productAttributeController.createAttribute);
router.put('/:id', productAttributeController.updateAttribute);
router.delete('/:id', productAttributeController.deleteAttribute);

// Routes for attribute values
router.post('/:attribute_id/values', productAttributeController.addAttributeValue);
router.post('/:attribute_id/values/bulk', productAttributeController.bulkAddValues);
router.put('/values/:value_id', productAttributeController.updateAttributeValue);
router.delete('/values/:value_id', productAttributeController.deleteAttributeValue);

module.exports = router;
