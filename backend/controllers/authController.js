const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Commodity = require('../models/Commodity');
const Alert = require('../models/Alert');
const Notification = require('../models/Notification');
const { sendMail } = require('../utils/mailer');
const { isAllowedMarket, filterAllowedMarkets } = require('../config/cities');
const {
  registerSchema,
  loginSchema,
  profileSchema,
  preferencesSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  deleteAccountSchema,
  watchlistSchema,
  validateBody,
} = require('../utils/validation');

const signToken = (user) =>
  jwt.sign(
    { id: user._id, tokenVersion: Number(user.tokenVersion || 0) },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '7d' }
  );

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone || '',
  state: user.state || '',
  district: user.district || '',
  bio: user.bio || '',
  userType: user.userType || 'farmer',
  avatarColor: user.avatarColor || '#14b8a6',
  avatar: user.avatar || '',
  preferences: {
    defaultMarket: user.preferences?.defaultMarket || '',
    defaultHorizon: user.preferences?.defaultHorizon === 14 ? 14 : 7,
    unitPreference: user.preferences?.unitPreference === 'quintal' ? 'quintal' : 'kg',
    compactTables: Boolean(user.preferences?.compactTables),
    notifications: {
      inApp: user.preferences?.notifications?.inApp !== false,
      email: Boolean(user.preferences?.notifications?.email),
      priceAlerts: user.preferences?.notifications?.priceAlerts !== false,
      weeklyDigest: Boolean(user.preferences?.notifications?.weeklyDigest),
    },
  },
  watchlist: user.watchlist || [],
  hiddenCommodities: (user.hiddenCommodities || []).map((id) => String(id)),
  lastLoginAt: user.lastLoginAt || null,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const calcDeltaPercent = (current, previous) => {
  if (!previous || Number(previous) === 0) return 0;
  return Number((((Number(current) - Number(previous)) / Number(previous)) * 100).toFixed(2));
};

const register = async (req, res) => {
  try {
    const check = validateBody(registerSchema, req.body);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }
    const { name, email, password } = check.data;

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'user',
      lastLoginAt: new Date(),
    });

    const token = signToken(user);
    return res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Registration failed' });
  }
};

const login = async (req, res) => {
  try {
    const check = validateBody(loginSchema, req.body);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }
    const { email, password } = check.data;

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Login failed' });
  }
};

const getMe = async (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
};

// PATCH /api/auth/profile
const updateProfile = async (req, res) => {
  try {
    const check = validateBody(profileSchema, req.body);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const fields = ['name', 'phone', 'state', 'district', 'bio', 'userType', 'avatarColor', 'avatar'];
    for (const field of fields) {
      if (check.data[field] !== undefined) {
        user[field] = check.data[field];
      }
    }

    await user.save();
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ message: 'Failed to update profile' });
  }
};

// PATCH /api/auth/preferences
const updatePreferences = async (req, res) => {
  try {
    const check = validateBody(preferencesSchema, req.body);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const current = user.preferences ? user.preferences.toObject() : {};
    const { notifications, ...rest } = check.data;

    user.preferences = {
      ...current,
      ...rest,
      notifications: {
        ...(current.notifications || {}),
        ...(notifications || {}),
      },
    };

    await user.save();
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error('Update preferences error:', err);
    return res.status(500).json({ message: 'Failed to update preferences' });
  }
};

// POST /api/auth/change-password
const changePassword = async (req, res) => {
  try {
    const check = validateBody(changePasswordSchema, req.body);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    const { currentPassword, newPassword } = check.data;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    const isSame = await bcrypt.compare(newPassword, user.password);
    if (isSame) {
      return res.status(400).json({ message: 'New password must be different from current password' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;
    await user.save();

    const token = signToken(user);
    return res.json({ token, user: sanitizeUser(user), message: 'Password updated successfully' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ message: 'Failed to change password' });
  }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  const genericMessage = 'If an account with that email exists, a reset link has been sent.';
  try {
    const check = validateBody(forgotPasswordSchema, req.body);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    const normalizedEmail = check.data.email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (user) {
      const rawToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

      user.passwordResetToken = hashedToken;
      user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();

      const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
      const resetUrl = `${clientUrl}/reset-password/${rawToken}`;

      await sendMail({
        to: user.email,
        subject: 'MarketWatch Password Reset',
        text: `Reset your MarketWatch password using this link (valid for 30 minutes):\n${resetUrl}`,
        html: `<p>Reset your MarketWatch password using this link (valid for 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
      });
    }

    return res.json({ message: genericMessage });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.json({ message: genericMessage });
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const check = validateBody(resetPasswordSchema, req.body);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    const { token, password } = check.data;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Reset token is invalid or has expired' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;
    await user.save();

    return res.json({ message: 'Password has been reset successfully. You can now sign in.' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ message: 'Failed to reset password' });
  }
};

// POST /api/auth/logout-all
const logoutAll = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;
    await user.save();
    return res.json({ message: 'Logged out of all devices' });
  } catch (err) {
    console.error('Logout all error:', err);
    return res.status(500).json({ message: 'Failed to log out of all devices' });
  }
};

// DELETE /api/auth/account
const deleteAccount = async (req, res) => {
  try {
    const check = validateBody(deleteAccountSchema, req.body);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(check.data.password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Password confirmation is incorrect' });
    }

    await Promise.all([
      Alert.deleteMany({ user: user._id }),
      Notification.deleteMany({ user: user._id }),
    ]);
    await User.findByIdAndDelete(user._id);

    return res.json({ message: 'Account deleted permanently' });
  } catch (err) {
    console.error('Delete account error:', err);
    return res.status(500).json({ message: 'Failed to delete account' });
  }
};

// GET /api/auth/export
const exportAccountData = async (req, res) => {
  try {
    const [userDoc, alerts] = await Promise.all([
      User.findById(req.user._id).populate('watchlist.commodity', 'name category unit'),
      Alert.find({ user: req.user._id }).sort({ createdAt: -1 }).lean(),
    ]);

    if (!userDoc) {
      return res.status(404).json({ message: 'User not found' });
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      profile: sanitizeUser(userDoc),
      preferences: sanitizeUser(userDoc).preferences,
      watchlist: (userDoc.watchlist || []).map((w) => ({
        commodity: w.commodity
          ? {
              _id: w.commodity._id,
              name: w.commodity.name,
              category: w.commodity.category,
              unit: w.commodity.unit,
            }
          : null,
        market: w.market || '',
      })),
      alerts,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="marketwatch-account-export.json"');
    return res.send(JSON.stringify(payload, null, 2));
  } catch (err) {
    console.error('Export data error:', err);
    return res.status(500).json({ message: 'Failed to export account data' });
  }
};

// GET /api/auth/stats
const getAccountStats = async (req, res) => {
  try {
    const [activeAlerts, triggeredAlerts] = await Promise.all([
      Alert.countDocuments({ user: req.user._id, isActive: true }),
      Alert.countDocuments({ user: req.user._id, triggeredAt: { $ne: null } }),
    ]);

    return res.json({
      watchlistCount: Array.isArray(req.user.watchlist) ? req.user.watchlist.length : 0,
      activeAlerts,
      triggeredAlerts,
      memberSince: req.user.createdAt || null,
      lastLoginAt: req.user.lastLoginAt || null,
    });
  } catch (err) {
    console.error('Account stats error:', err);
    return res.status(500).json({ message: 'Failed to load account stats' });
  }
};

// GET /api/auth/watchlist
const getWatchlist = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('watchlist.commodity');
    const items = (user?.watchlist || [])
      .filter((entry) => entry.commodity)
      .map((entry) => {
        const doc = entry.commodity;
        const markets = filterAllowedMarkets(doc.markets);
        if (markets.length === 0) return null;
        const savedMarket = (entry.market || '').trim();
        if (savedMarket && !isAllowedMarket(savedMarket)) return null;
        const activeMarket =
          (savedMarket &&
            markets.find((m) => (m.marketName || '').toLowerCase() === savedMarket.toLowerCase())) ||
          markets[0] ||
          null;

        const currentPrice = activeMarket ? Number(activeMarket.currentPrice) : 0;
        const previousPrice =
          activeMarket && activeMarket.previousPrice > 0
            ? Number(activeMarket.previousPrice)
            : currentPrice;

        return {
          commodityId: doc._id,
          name: doc.name,
          category: doc.category,
          unit: doc.unit,
          market: activeMarket ? activeMarket.marketName : savedMarket,
          currentPrice,
          deltaPercent: calcDeltaPercent(currentPrice, previousPrice),
        };
      })
      .filter(Boolean);

    return res.json({ watchlist: items });
  } catch (err) {
    console.error('Get watchlist error:', err);
    return res.status(500).json({ message: 'Failed to load watchlist' });
  }
};

// POST /api/auth/watchlist
const toggleWatchlist = async (req, res) => {
  try {
    const check = validateBody(watchlistSchema, req.body);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }
    const { commodityId, market } = check.data;
    if (!mongoose.isValidObjectId(commodityId)) {
      return res.status(400).json({ message: 'Valid commodityId is required' });
    }

    const commodity = await Commodity.findById(commodityId);
    if (!commodity) {
      return res.status(404).json({ message: 'Commodity not found' });
    }

    const normalizedMarket = String(market || '').trim();
    if (normalizedMarket && !isAllowedMarket(normalizedMarket)) {
      return res.status(400).json({
        message: 'Market must be in Bengaluru, Mysuru, Hyderabad, or Chennai',
      });
    }
    const user = await User.findById(req.user._id);
    const existingIdx = (user.watchlist || []).findIndex(
      (w) =>
        String(w.commodity) === String(commodityId) &&
        String(w.market || '').toLowerCase() === normalizedMarket.toLowerCase()
    );

    let saved;
    if (existingIdx >= 0) {
      user.watchlist.splice(existingIdx, 1);
      saved = false;
    } else {
      user.watchlist.push({ commodity: commodity._id, market: normalizedMarket });
      saved = true;
    }

    await user.save();
    return res.json({ saved, watchlist: user.watchlist });
  } catch (err) {
    console.error('Toggle watchlist error:', err);
    return res.status(500).json({ message: 'Failed to update watchlist' });
  }
};

// POST /api/auth/hidden-commodities
const hideCommodity = async (req, res) => {
  try {
    const { commodityId } = req.body || {};
    if (!commodityId || !mongoose.isValidObjectId(commodityId)) {
      return res.status(400).json({ message: 'Valid commodityId is required' });
    }

    const exists = await Commodity.exists({ _id: commodityId });
    if (!exists) {
      return res.status(404).json({ message: 'Commodity not found' });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $addToSet: { hiddenCommodities: commodityId } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({
      hiddenCommodities: (updated.hiddenCommodities || []).map((id) => String(id)),
    });
  } catch (err) {
    console.error('Hide commodity error:', err);
    return res.status(500).json({ message: 'Failed to hide commodity' });
  }
};

// DELETE /api/auth/hidden-commodities/:commodityId
const restoreCommodity = async (req, res) => {
  try {
    const { commodityId } = req.params;
    if (!commodityId || !mongoose.isValidObjectId(commodityId)) {
      return res.status(400).json({ message: 'Valid commodityId is required' });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { hiddenCommodities: commodityId } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({
      hiddenCommodities: (updated.hiddenCommodities || []).map((id) => String(id)),
    });
  } catch (err) {
    console.error('Restore commodity error:', err);
    return res.status(500).json({ message: 'Failed to restore commodity' });
  }
};

module.exports = {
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
  hideCommodity,
  restoreCommodity,
};
