const express = require('express');
const router = express.Router();

const { verifyToken } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/roleMiddleware');
const {
  getPermissionsCatalog,
  getMyPermissions,
  getUserPermissions,
  updateUserPermissions,
} = require('../controllers/permissionController');

router.get('/catalog', [verifyToken, isAdmin], getPermissionsCatalog);
router.get('/me', verifyToken, getMyPermissions);
router.get('/user/:userId', [verifyToken, isAdmin], getUserPermissions);
router.put('/user/:userId', [verifyToken, isAdmin], updateUserPermissions);

module.exports = router;
