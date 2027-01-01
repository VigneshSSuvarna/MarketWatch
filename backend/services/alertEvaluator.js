const Alert = require('../models/Alert');
const Commodity = require('../models/Commodity');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { isSmtpConfigured, sendMail } = require('../utils/mailer');
const { isAllowedMarket } = require('../config/cities');

const findMarketPrice = (commodityDoc, marketName) => {
  if (!commodityDoc || !Array.isArray(commodityDoc.markets)) return null;
  if (!isAllowedMarket(marketName)) return null;
  const target = String(marketName || '').trim().toLowerCase();
  const match = commodityDoc.markets.find(
    (m) => String(m.marketName || '').trim().toLowerCase() === target
  );
  if (!match || match.currentPrice == null) return null;
  const price = Number(match.currentPrice);
  return Number.isFinite(price) ? price : null;
};

const formatRupees = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

async function evaluateAlertsList(alerts) {
  if (!Array.isArray(alerts) || !alerts.length) return [];

  const commodityIds = [...new Set(alerts.map((a) => String(a.commodity)))];
  const userIds = [...new Set(alerts.map((a) => String(a.user)))];

  const [commodities, users] = await Promise.all([
    Commodity.find({ _id: { $in: commodityIds } }),
    User.find({ _id: { $in: userIds } }).select('name email preferences'),
  ]);

  const commodityMap = new Map(commodities.map((c) => [String(c._id), c]));
  const userMap = new Map(users.map((u) => [String(u._id), u]));

  const enriched = [];

  for (const alert of alerts) {
    const comm = commodityMap.get(String(alert.commodity));
    const currentPrice = findMarketPrice(comm, alert.marketName);
    let dirty = false;

    if (!alert.commodityName && comm?.name) {
      alert.commodityName = comm.name;
      dirty = true;
    }

    if (currentPrice !== null) {
      if (alert.lastCheckedPrice !== currentPrice) {
        alert.lastCheckedPrice = currentPrice;
        dirty = true;
      }

      const shouldTrigger =
        alert.isActive &&
        ((alert.condition === 'above' && currentPrice >= alert.targetPrice) ||
          (alert.condition === 'below' && currentPrice <= alert.targetPrice));

      if (shouldTrigger) {
        alert.isActive = false;
        alert.triggeredAt = new Date();
        dirty = true;

        const owner = userMap.get(String(alert.user));
        const notifPrefs = owner?.preferences?.notifications || {};
        const allowPriceAlerts = notifPrefs.priceAlerts !== false;
        const allowInApp = notifPrefs.inApp !== false;
        const allowEmail = Boolean(notifPrefs.email);

        const commLabel = alert.commodityName || comm?.name || 'Commodity';
        const directionWord = alert.condition === 'above' ? 'rose above' : 'dropped below';
        const title = `${commLabel} price alert triggered`;
        const message = `${commLabel} in ${alert.marketName} ${directionWord} ${formatRupees(alert.targetPrice)} (current: ${formatRupees(currentPrice)}).`;

        if (allowPriceAlerts && allowInApp) {
          await Notification.create({
            user: alert.user,
            type: 'price_alert',
            title,
            message,
            commodity: alert.commodity,
            market: alert.marketName,
          });
        }

        if (allowPriceAlerts && allowEmail && owner?.email && isSmtpConfigured()) {
          try {
            await sendMail({
              to: owner.email,
              subject: `MarketWatch Alert: ${title}`,
              text: `${message}\n\nManage your alerts in MarketWatch.`,
            });
          } catch (mailErr) {
            console.error('Alert email failed:', mailErr.message);
          }
        }
      }
    }

    if (dirty) {
      await alert.save();
    }

    enriched.push({
      ...alert.toObject(),
      currentPrice,
    });
  }

  return enriched;
}

async function evaluateAllActiveAlerts() {
  try {
    const activeAlerts = await Alert.find({ isActive: true });
    if (!activeAlerts.length) return 0;
    await evaluateAlertsList(activeAlerts);
    return activeAlerts.length;
  } catch (err) {
    console.error('Cron alert evaluation error:', err);
    return 0;
  }
}

module.exports = { findMarketPrice, evaluateAlertsList, evaluateAllActiveAlerts };
