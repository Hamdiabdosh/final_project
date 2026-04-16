const express = require('express');
const router = express.Router();

const {
  getAllBranches,
  createBranch,
  updateBranch,
  toggleBranchStatus,
  deleteBranch,
} = require('../controllers/branchController');
const { verifyToken } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/roleMiddleware');

router.get('/', verifyToken, getAllBranches);
router.post('/', [verifyToken, isAdmin], createBranch);
router.put('/:id', [verifyToken, isAdmin], updateBranch);
router.patch('/:id/toggle-status', [verifyToken, isAdmin], toggleBranchStatus);
router.delete('/:id', [verifyToken, isAdmin], deleteBranch);

module.exports = router;
