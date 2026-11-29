const express = require('express');
const {
  register,
  login,
  getMe,
  getWatchlist,
  toggleWatchlist,
} = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authMiddleware, getMe);
router.get('/watchlist', authMiddleware, getWatchlist);
router.post('/watchlist', authMiddleware, toggleWatchlist);

module.exports = router;