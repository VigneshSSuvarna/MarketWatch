const Commodity = require('../models/Commodity');
const User = require('../models/User');
const Alert = require('../models/Alert');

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
        User.find({}, 'name email role userType createdAt lastLoginAt')
          .sort({ createdAt: -1 })
          .limit(10)
          .lean(),
      ]);

    const marketSet = new Set();
    let totalHistoryPoints = 0;

    const commodityRows = commodities.map((doc) => {
      const markets = Array.isArray(doc.markets) ? doc.markets : [];
      totalHistoryPoints += Array.isArray(doc.history) ? doc.history.length : 0;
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
    });

    commodityRows.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

    return res.json({
      stats: {
        commoditiesCount: commodities.length,
        marketsCount: marketSet.size,
        historyPointsCount: totalHistoryPoints,
        totalUsers,
        adminUsers,
        activeAlerts,
        triggeredAlerts,
      },
      markets: [...marketSet].sort(),
      recentCommodities: commodityRows.slice(0, 10),
      recentUsers,
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    return res.status(500).json({ message: 'Failed to load admin overview' });
  }
};

module.exports = { getAdminOverview };