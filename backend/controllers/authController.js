const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Commodity = require('../models/Commodity');

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  watchlist: user.watchlist || [],
});

const calcDeltaPercent = (current, previous) => {
  if (!previous || Number(previous) === 0) return 0;
  return Number((((Number(current) - Number(previous)) / Number(previous)) * 100).toFixed(2));
};

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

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
    });

    const token = signToken(user._id);
    return res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: 'Registration failed', error: err.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user._id);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: 'Login failed', error: err.message });
  }
};

const getMe = async (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
};

// GET /api/auth/watchlist
const getWatchlist = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('watchlist.commodity');
    const items = (user?.watchlist || [])
      .filter((entry) => entry.commodity)
      .map((entry) => {
        const doc = entry.commodity;
        const markets = Array.isArray(doc.markets) ? doc.markets : [];
        const savedMarket = (entry.market || '').trim();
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
      });

    return res.json({ watchlist: items });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to load watchlist', error: err.message });
  }
};

// POST /api/auth/watchlist
const toggleWatchlist = async (req, res) => {
  try {
    const { commodityId, market = '' } = req.body;
    if (!commodityId || !mongoose.isValidObjectId(commodityId)) {
      return res.status(400).json({ message: 'Valid commodityId is required' });
    }

    const commodity = await Commodity.findById(commodityId);
    if (!commodity) {
      return res.status(404).json({ message: 'Commodity not found' });
    }

    const normalizedMarket = String(market || '').trim();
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
    return res.status(500).json({ message: 'Failed to update watchlist', error: err.message });
  }
};

module.exports = { register, login, getMe, getWatchlist, toggleWatchlist };