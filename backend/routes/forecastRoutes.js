const express = require('express');
const { getCommodityForecast } = require('../controllers/forecastController');

const router = express.Router();

router.get('/:commodityId', getCommodityForecast);

module.exports = router;