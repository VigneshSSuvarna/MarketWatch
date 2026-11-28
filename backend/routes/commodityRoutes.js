const express = require('express');
const { getCommodities, getCommodityById } = require('../controllers/commodityController');

const router = express.Router();

router.get('/', getCommodities);
router.get('/:id', getCommodityById);

module.exports = router;
