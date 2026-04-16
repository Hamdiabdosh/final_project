const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const reportController = require('../controllers/reportController');

router.use(verifyToken);

router.get('/summary', reportController.getSummary);

module.exports = router;
