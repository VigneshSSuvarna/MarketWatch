const Commodity = require('../models/Commodity');
const User = require('../models/User');
const Alert = require('../models/Alert');
const { filterAllowedMarkets, filterAllowedHistory } = require('../config/cities');

// GET /api/admin/overview
const getAdminOverview = async (_req, res) => {
  try {
    const [commodities, totalUsers, adminUsers, activeAlerts, triggeredAlerts, recentUsers] =
      await Promise.all([
        Commodity.find({}, 'name category unit markets history updatedAt').lean(),
        User.countDocuments({}),
        User.countDocuments({ role: 'admin' }),
        Alert.countDocuments({ isActive: true }),
        Alert.countDocuments({ triggeredAt: { $ne: null } }),
        User.find({}, 'name email role userType createdAt lastLoginAt watchlist')
          .sort({ createdAt: -1 })
          .limit(10)
          .lean(),
      ]);

    const marketSet = new Set();
    let totalHistoryPoints = 0;

    const commodityRows = commodities
      .map((doc) => {
        const markets = filterAllowedMarkets(doc.markets);
        if (markets.length === 0) return null;
        const history = filterAllowedHistory(doc.history);
        totalHistoryPoints += history.length;
        markets.forEach((m) => {
          if (m.marketName) marketSet.add(m.marketName);
        });

        const primary = markets[0] || null;
        const currentPrice = primary ? Number(primary.currentPrice || 0) : 0;
        const previousPrice = primary ? Number(primary.previousPrice || currentPrice) : currentPrice;
        const deltaPercent =
          previousPrice > 0
            ? Number((((currentPrice - previousPrice) / previousPrice) * 100).toFixed(2))
            : 0;

        return {
          _id: doc._id,
          name: doc.name,
          category: doc.category,
          unit: doc.unit,
          activeMarket: primary?.marketName || '—',
          currentPrice,
          deltaPercent,
          marketCount: markets.length,
          updatedAt: doc.updatedAt,
        };
      })
      .filter(Boolean);

    commodityRows.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

    return res.json({
      stats: {
        commoditiesCount: commodityRows.length,
        marketsCount: marketSet.size,
        historyPointsCount: totalHistoryPoints,
        totalUsers,
        adminUsers,
        activeAlerts,
        triggeredAlerts,
      },
      markets: [...marketSet].sort(),
      recentCommodities: commodityRows.slice(0, 10),
      recentUsers: recentUsers.map((u) => ({
        _id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        userType: u.userType,
        watchlistCount: Array.isArray(u.watchlist) ? u.watchlist.length : 0,
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
      })),
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    return res.status(500).json({ message: 'Failed to load admin overview' });
  }
};

// GET /api/admin/users?search=&role=
const getAdminUsers = async (req, res) => {
  try {
    const search = String(req.query.search || '').trim().toLowerCase();
    const roleFilter = String(req.query.role || '').trim().toLowerCase();

    const [users, alertCounts] = await Promise.all([
      User.find({}, 'name email role userType state district watchlist createdAt lastLoginAt')
        .sort({ createdAt: -1 })
        .lean(),
      Alert.aggregate([
        {
          $group: {
            _id: '$user',
            totalAlerts: { $sum: 1 },
            activeAlerts: {
              $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const alertMap = new Map(alertCounts.map((a) => [String(a._id), a]));

    const filtered = users
      .filter((u) => {
        if (roleFilter && roleFilter !== 'all' && String(u.role || '').toLowerCase() !== roleFilter) {
          return false;
        }
        if (search) {
          const hay = `${u.name || ''} ${u.email || ''} ${u.district || ''} ${u.state || ''}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .map((u) => {
        const counts = alertMap.get(String(u._id)) || { totalAlerts: 0, activeAlerts: 0 };
        return {
          _id: u._id,
          name: u.name,
          email: u.email,
          role: u.role,
          userType: u.userType || 'farmer',
          location: [u.district, u.state].filter(Boolean).join(', ') || '—',
          watchlistCount: Array.isArray(u.watchlist) ? u.watchlist.length : 0,
          activeAlerts: counts.activeAlerts,
          totalAlerts: counts.totalAlerts,
          createdAt: u.createdAt,
          lastLoginAt: u.lastLoginAt,
        };
      });

    return res.json({ users: filtered, count: filtered.length });
  } catch (err) {
    console.error('Admin users check error:', err);
    return res.status(500).json({ message: 'Failed to load admin users list' });
  }
};

module.exports = { getAdminOverview, getAdminUsers };