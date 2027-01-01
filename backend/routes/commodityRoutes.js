const express = require('express');
const commodityController = require('../controllers/commodityController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

const { getCommodities, getCommodityById, deleteCommodity } = commodityController;

for (const [name, fn] of Object.entries({
  getCommodities,
  getCommodityById,
  deleteCommodity,
})) {
  if (typeof fn !== 'function') {
    throw new TypeError(`commodityController.${name} is not a function`);
  }
}

const router = express.Router();

router.get('/', getCommodities);
router.get('/:id', getCommodityById);
router.delete('/:id', authMiddleware, adminMiddleware, deleteCommodity);

module.exports = router;
