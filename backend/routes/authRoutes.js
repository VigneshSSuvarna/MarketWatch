const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  register,
  login,
  getMe,
  updateProfile,
  updatePreferences,
  changePassword,
  forgotPassword,
  resetPassword,
  logoutAll,
  deleteAccount,
  exportAccountData,
  getAccountStats,
  getWatchlist,
  toggleWatchlist,
} = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again in 15 minutes.' },
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);

router.get('/me', authMiddleware, getMe);
router.patch('/profile', authMiddleware, updateProfile);
router.patch('/preferences', authMiddleware, updatePreferences);
router.post('/change-password', authMiddleware, changePassword);
router.post('/logout-all', authMiddleware, logoutAll);
router.delete('/account', authMiddleware, deleteAccount);
router.get('/export', authMiddleware, exportAccountData);
router.get('/stats', authMiddleware, getAccountStats);

router.get('/watchlist', authMiddleware, getWatchlist);
router.post('/watchlist', authMiddleware, toggleWatchlist);

module.exports = router;
