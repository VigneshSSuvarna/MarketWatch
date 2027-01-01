const express = require('express');
const {
  getCommodities,
  getCommodityById,
  deleteCommodity,
} = require('../controllers/commodityController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

const router = express.Router();

router.get('/', getCommodities);
router.get('/:id', getCommodityById);
router.delete('/:id', authMiddleware, adminMiddleware, deleteCommodity);

module.exports = router;
