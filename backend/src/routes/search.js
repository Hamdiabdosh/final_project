const express = require('express');
const router = express.Router();
const { searchEntities, quickSearch } = require('../controllers/searchController');

router.get('/search', searchEntities);
router.get('/quick-search', quickSearch);

module.exports = router;
