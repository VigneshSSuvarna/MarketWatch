const express = require('express');
const rateLimit = require('express-rate-limit');
const { getCommodityForecast } = require('../controllers/forecastController');

const router = express.Router();

const forecastLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many forecast requests. Please try again in a few minutes.' },
});

router.get('/:commodityId', forecastLimiter, getCommodityForecast);

module.exports = router;
