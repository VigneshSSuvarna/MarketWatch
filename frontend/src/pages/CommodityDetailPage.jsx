import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowDownUp,
  ChevronRight,
  LineChart,
  MapPin,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { commodityService } from '../services/commodityService';
import { forecastService } from '../services/forecastService';
import { useAuth } from '../context/AuthContext';
import HouseholdImpactBox from '../components/HouseholdImpactBox';
import MarketCompareChart from '../components/MarketCompareChart';
import PriceChart from '../components/PriceChart';
import StatCard from '../components/StatCard';
import WatchlistButton from '../components/WatchlistButton';
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  SegmentedControl,
  Select,
  Skeleton,
  StatCardSkeleton,
  Tooltip,
} from '../components/ui';
import { AnimatedNumber, Reveal, Stagger } from '../components/motion';
import { DURATIONS, EASINGS, fadeUp, listItem } from '../lib/motion';
import { formatDate, formatDeltaPercent, formatINR } from '../utils/formatters';

const RANGE_DAYS = {
  '1M': 30,
  '3M': 90,
  '6M': 180,
  ALL: null,
};

export default function CommodityDetailPage() {
  const { id } = useParams();
  const { user, socket } = useAuth();
  const prefersReduced = useReducedMotion();
  const [commodity, setCommodity] = useState(null);
  const [selectedMarket, setSelectedMarket] = useState('');
  const [horizon, setHorizon] = useState(() =>
    user?.preferences?.defaultHorizon === 14 ? 14 : 7
  );
  const [dateRange, setDateRange] = useState('3M');
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastError, setForecastError] = useState('');
  const [error, setError] = useState('');
  const [dismissedKey, setDismissedKey] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [liveSyncTick, setLiveSyncTick] = useState(0);

  const [marketSort, setMarketSort] = useState({ key: 'currentPrice', dir: 'asc' });
  const anomalyKey = `${selectedMarket}-${horizon}`;
  const anomalyDismissed = dismissedKey === anomalyKey;
  const hasValidId = Boolean(id && id !== 'undefined');

  useEffect(() => {
    let active = true;
    async function loadCommodity() {
      if (!hasValidId) {
        if (active) {
          setCommodity(null);
          setError('Invalid or missing commodity ID.');
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError('');
      try {
        const res = await commodityService.getById(id);
        if (!active) return;
        const item = res.commodity;
        setCommodity(item);
        if (item?.markets?.length) {
          const prefMarket = (user?.preferences?.defaultMarket || '').toLowerCase();
          const matched =
            prefMarket &&
            item.markets.find((m) => (m.marketName || '').toLowerCase() === prefMarket);
          setSelectedMarket(
            (prev) => prev || (matched ? matched.marketName : item.markets[0].marketName)
          );
        }
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load commodity details');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCommodity();
    return () => {
      active = false;
    };
  }, [id, hasValidId, reloadTick, user?.preferences?.defaultMarket]);

  useEffect(() => {
    if (!socket || !hasValidId) return;

    const handlePricesUpdated = ({ commodities: updatedList, timestamp }) => {
      if (!Array.isArray(updatedList) || !updatedList.length) return;
      const fresh = updatedList.find((c) => String(c._id) === String(id));
      if (!fresh) return;

      let touchedSelectedMarket = false;

      setCommodity((prev) => {
        if (!prev) return prev;

        const targetMarket = String(selectedMarket || prev.activeMarket || '')
          .trim()
          .toLowerCase();
        const nextMarkets = Array.isArray(fresh.markets) ? fresh.markets : prev.markets || [];
        const matched =
          targetMarket &&
          nextMarkets.find(
            (m) => String(m.marketName || '').trim().toLowerCase() === targetMarket
          );

        if (matched) {
          touchedSelectedMarket = true;
        }

        const nextHistory = Array.isArray(prev.history) ? [...prev.history] : [];
        if (matched) {
          const pointDate = matched.updatedAt || fresh.updatedAt || timestamp || new Date().toISOString();
          const dayKey = new Date(pointDate).toISOString().slice(0, 10);
          const entry = {
            date: pointDate,
            marketName: matched.marketName,
            modalPrice: Number(matched.currentPrice),
            minPrice: Number(matched.minPrice ?? matched.currentPrice),
            maxPrice: Number(matched.maxPrice ?? matched.currentPrice),
          };
          const existingIdx = nextHistory.findIndex(
            (h) =>
              String(h.marketName || '').trim().toLowerCase() ===
                String(matched.marketName || '').trim().toLowerCase() &&
              new Date(h.date).toISOString().slice(0, 10) === dayKey
          );
          if (existingIdx >= 0) {
            nextHistory[existingIdx] = entry;
          } else {
            nextHistory.push(entry);
          }
          nextHistory.sort((a, b) => new Date(a.date) - new Date(b.date));
        }

        return {
          ...prev,
          currentPrice: matched ? Number(matched.currentPrice) : Number(fresh.currentPrice),
          previousPrice: matched ? Number(matched.previousPrice) : Number(fresh.previousPrice),
          periodHigh: fresh.periodHigh ?? prev.periodHigh,
          periodLow: fresh.periodLow ?? prev.periodLow,
          deltaPercent: fresh.deltaPercent ?? prev.deltaPercent,
          markets: nextMarkets,
          history: nextHistory,
          updatedAt: fresh.updatedAt || timestamp || prev.updatedAt,
        };
      });

      if (touchedSelectedMarket) {
        setLiveSyncTick((t) => t + 1);
      }
    };

    socket.on('prices:updated', handlePricesUpdated);
    return () => {
      socket.off('prices:updated', handlePricesUpdated);
    };
  }, [socket, hasValidId, id, selectedMarket]);

  const activeSummary = useMemo(() => {
    if (!commodity) return null;
    const markets = Array.isArray(commodity.markets) ? commodity.markets : [];
    const norm = selectedMarket.trim().toLowerCase();
    const match =
      (norm && markets.find((m) => String(m.marketName || '').toLowerCase() === norm)) ||
      markets[0] ||
      null;

    if (!match) {
      return {
        currentPrice: Number(commodity.currentPrice || 0),
        deltaPercent: Number(commodity.deltaPercent || 0),
      };
    }

    const currentPrice = Number(match.currentPrice || 0);
    const previousPrice = Number(match.previousPrice || 0);
    const deltaPercent =
      previousPrice > 0
        ? Number((((currentPrice - previousPrice) / previousPrice) * 100).toFixed(2))
        : Number(commodity.deltaPercent || 0);

    return { currentPrice, deltaPercent };
  }, [commodity, selectedMarket]);

  const loadForecast = useCallback(
    async (isCancelled = () => false) => {
      if (!hasValidId || !commodity || !selectedMarket) return;
      setForecastLoading(true);
      setForecastError('');
      try {
        const data = await forecastService.getForecast(id, {
          market: selectedMarket,
          horizon,
        });
        if (!isCancelled()) setForecastData(data);
      } catch (err) {
        if (!isCancelled()) {
          setForecastData(null);
          setForecastError(err.response?.data?.error || 'Forecast unavailable for this market');
        }
      } finally {
        if (!isCancelled()) setForecastLoading(false);
      }
    },
    [hasValidId, commodity, selectedMarket, horizon, id]
  );

  useEffect(() => {
    if (!hasValidId || !commodity || !selectedMarket) return;
    let active = true;
    loadForecast(() => !active);
    return () => {
      active = false;
    };
  }, [hasValidId, commodity, selectedMarket, horizon, liveSyncTick, loadForecast]);

  const filteredHistory = useMemo(() => {
    if (!commodity?.history) return [];
    const byMarket = selectedMarket
      ? commodity.history.filter(
          (h) => (h.marketName || '').toLowerCase() === selectedMarket.toLowerCase()
        )
      : commodity.history;

    const days = RANGE_DAYS[dateRange];
    if (!days || byMarket.length === 0) return byMarket;

    const latestTime = Math.max(...byMarket.map((h) => new Date(h.date).getTime()));
    const cutoff = latestTime - days * 24 * 60 * 60 * 1000;
    return byMarket.filter((h) => new Date(h.date).getTime() >= cutoff);
  }, [commodity, selectedMarket, dateRange]);

  const sortedMarkets = useMemo(() => {
    const list = [...(commodity?.markets || [])];
    list.sort((a, b) => {
      const dir = marketSort.dir === 'asc' ? 1 : -1;
      if (marketSort.key === 'marketName') {
        return dir * String(a.marketName).localeCompare(String(b.marketName));
      }
      if (marketSort.key === 'updatedAt') {
        return dir * (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime());
      }
      return dir * (Number(a.currentPrice || 0) - Number(b.currentPrice || 0));
    });
    return list;
  }, [commodity?.markets, marketSort]);

  const marketExtremes = useMemo(() => {
    const list = commodity?.markets || [];
    if (list.length < 2) return { min: null, max: null, globalMin: 0, globalMax: 0 };
    const prices = list.map((m) => Number(m.currentPrice)).filter(Number.isFinite);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const allLows = list.map((m) => Number(m.minPrice)).filter(Number.isFinite);
    const allHighs = list.map((m) => Number(m.maxPrice)).filter(Number.isFinite);
    return {
      min,
      max,
      globalMin: allLows.length ? Math.min(...allLows) : min,
      globalMax: allHighs.length ? Math.max(...allHighs) : max,
    };
  }, [commodity?.markets]);

  const toggleSort = (key) => {
    setMarketSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: key === 'marketName' ? 'asc' : 'desc' }
    );
  };

  if (loading && !commodity) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
        <Skeleton className="h-[380px] w-full rounded-card" />
      </div>
    );
  }

  if (error || !commodity) {
    return (
      <div className="space-y-4">
        <ErrorState
          title="Unable to load commodity"
          message={error || 'Commodity not found'}
          onRetry={hasValidId ? () => setReloadTick((t) => t + 1) : undefined}
        />
        <Link to="/" className="inline-flex items-center text-sm text-accent hover:underline">
          ← Back to Dashboard
        </Link>
      </div>
    );
  }

  const currentPrice = activeSummary?.currentPrice ?? Number(commodity.currentPrice || 0);
  const delta = activeSummary?.deltaPercent ?? Number(commodity.deltaPercent || 0);
  const deltaTone = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const endForecast = forecastData?.forecast?.[forecastData.forecast.length - 1];
  const projDelta = Number(forecastData?.projectedDeltaPercent || 0);
  const projTone = projDelta > 0 ? 'up' : projDelta < 0 ? 'down' : 'flat';

  return (
    <div className="space-y-6 text-left">
      {/* Breadcrumb + Hero Header */}
      <Reveal className="space-y-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-ink-muted">
          <Link to="/" className="hover:text-ink transition-colors">
            Dashboard
          </Link>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="text-ink font-medium truncate">{commodity.name}</span>
        </nav>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-[32px] font-semibold tracking-tight text-ink leading-tight">
                {commodity.name}
              </h1>
              <Badge tone="neutral">{commodity.category}</Badge>
              <Badge tone="neutral">per {commodity.unit}</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-2xl sm:text-3xl font-semibold font-mono text-ink tabular-nums">
                <AnimatedNumber
                  value={currentPrice}
                  format={(n) => formatINR(Math.round(n))}
                />
              </span>
              <Badge tone={deltaTone} showIcon>
                {formatDeltaPercent(delta)}
              </Badge>
              {selectedMarket && (
                <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {selectedMarket}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <WatchlistButton commodityId={commodity._id} market={selectedMarket} />

            {commodity.markets?.length > 0 && (
              <Select
                aria-label="Select mandi market"
                value={selectedMarket}
                onChange={(e) => setSelectedMarket(e.target.value)}
                className="min-w-[160px]"
              >
                {commodity.markets.map((m) => (
                  <option key={m.marketName} value={m.marketName}>
                    {m.marketName}
                  </option>
                ))}
              </Select>
            )}

            <SegmentedControl
              ariaLabel="Forecast horizon"
              value={horizon}
              onChange={setHorizon}
              options={[
                { value: 7, label: '7D Forecast' },
                { value: 14, label: '14D Forecast' },
              ]}
            />
          </div>
        </div>
      </Reveal>

      {/* Anomaly Banner */}
      <AnimatePresence>
        {forecastData?.anomaly?.is_anomaly && !anomalyDismissed && (
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            exit="exit"
            role="status"
            className="rounded-card border border-warn/35 bg-warn-soft px-4 py-3 flex items-start sm:items-center justify-between gap-3"
          >
            <div className="flex items-start sm:items-center gap-3 text-xs sm:text-sm text-ink">
              <span className="relative inline-flex shrink-0 mt-0.5 sm:mt-0">
                {!prefersReduced && (
                  <motion.span
                    aria-hidden="true"
                    animate={{ scale: [1, 1.8, 1], opacity: [0.55, 0, 0.55] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-0 rounded-full bg-warn"
                  />
                )}
                <ShieldAlert className="w-4 h-4 text-warn relative" aria-hidden="true" />
              </span>
              <span>
                <strong className="font-semibold">Price Anomaly Flagged:</strong>{' '}
                {forecastData.anomaly.reason}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge tone="warning">Z = {forecastData.anomaly.z_score}</Badge>
              <button
                type="button"
                onClick={() => setDismissedKey(anomalyKey)}
                aria-label="Dismiss anomaly alert"
                className="p-1 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-elevated/60 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Key Metrics */}
      <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" stagger={0.05}>
        <motion.div variants={prefersReduced ? undefined : listItem}>
          <StatCard
            icon={LineChart}
            label="Current Modal Price"
            value={formatINR(currentPrice)}
            numericValue={Number(currentPrice)}
            formatNumeric={(n) => formatINR(Math.round(n))}
            deltaLabel={formatDeltaPercent(delta)}
            subtext="vs previous"
            trend={deltaTone}
          />
        </motion.div>
        <motion.div variants={prefersReduced ? undefined : listItem}>
          <StatCard
            icon={projTone === 'down' ? TrendingDown : TrendingUp}
            label={`${horizon}-Day Projected`}
            value={endForecast ? formatINR(endForecast.predictedPrice) : '—'}
            numericValue={endForecast ? Number(endForecast.predictedPrice) : undefined}
            formatNumeric={(n) => formatINR(Math.round(n))}
            deltaLabel={
              forecastData ? formatDeltaPercent(forecastData.projectedDeltaPercent) : undefined
            }
            subtext={
              forecastData
                ? 'projected move'
                : forecastLoading
                  ? 'Running ML model...'
                  : 'Unavailable'
            }
            trend={projTone}
          />
        </motion.div>
        <motion.div variants={prefersReduced ? undefined : listItem}>
          <StatCard
            icon={Sparkles}
            label="Confidence Band (End)"
            value={
              endForecast
                ? `${formatINR(endForecast.lowerBound)} – ${formatINR(endForecast.upperBound)}`
                : '—'
            }
            subtext="90% prediction interval"
          />
        </motion.div>
        <motion.div variants={prefersReduced ? undefined : listItem}>
          <StatCard
            label="Model Holdout MAE"
            labelSuffix={
              <Tooltip
                label="What is Model Holdout MAE?"
                content="Mean Absolute Error: the typical error in ₹ per quintal when the RandomForest model is tested on held-out historical days."
              />
            }
            value={
              forecastData?.metrics?.rf_mae != null
                ? formatINR(forecastData.metrics.rf_mae)
                : 'Fallback'
            }
            subtext={
              forecastData?.metrics?.rf_rmse != null
                ? `RMSE: ${formatINR(forecastData.metrics.rf_rmse)}`
                : 'Using live history series'
            }
          />
        </motion.div>
      </Stagger>

      {/* Hero Chart Card */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-ink">
              Price Trajectory &amp; {horizon}-Day Forecast
            </h2>
            {endForecast ? (
              <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
                Model expects{' '}
                <span className="font-mono font-semibold text-ink">
                  {formatINR(endForecast.predictedPrice)}
                </span>{' '}
                ({formatDeltaPercent(forecastData.projectedDeltaPercent)}) in {horizon} days, within{' '}
                <span className="font-mono">
                  {formatINR(endForecast.lowerBound)} – {formatINR(endForecast.upperBound)}
                </span>
                .
              </p>
            ) : (
              <p className="text-xs text-ink-muted mt-0.5">
                {forecastLoading
                  ? 'Computing RandomForest forecast...'
                  : `Showing historical modal prices for ${selectedMarket || 'all markets'}.`}
              </p>
            )}
          </div>

          <SegmentedControl
            ariaLabel="Historical date range"
            size="sm"
            value={dateRange}
            onChange={setDateRange}
            options={[
              { value: '1M', label: '1M' },
              { value: '3M', label: '3M' },
              { value: '6M', label: '6M' },
              { value: 'ALL', label: 'All' },
            ]}
          />
        </div>

        {forecastError && (
          <div className="text-xs text-warn bg-warn-soft border border-warn/30 rounded-xl px-3.5 py-2.5">
            {forecastError}
          </div>
        )}

        <PriceChart history={filteredHistory} forecast={forecastData?.forecast || []} />
      </Card>

      {/* Forecast Drivers & Mandi Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Top Forecast Drivers</h3>
            <span className="text-[11px] uppercase tracking-wider text-ink-muted">
              Feature Weight
            </span>
          </div>

          {forecastData?.keyDrivers?.length ? (
            <ul className="space-y-3.5">
              {forecastData.keyDrivers.map((d) => {
                const pct = Math.max(0, Math.min(100, Number(d.importance) || 0));
                return (
                  <li key={d.feature} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-secondary font-medium">{d.label}</span>
                      <span className="font-mono font-semibold text-accent tabular-nums">
                        {d.importance}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-surface-elevated overflow-hidden">
                      <motion.div
                        initial={prefersReduced ? false : { scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{ duration: DURATIONS.slow, ease: EASINGS.easeOut }}
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${pct}%`, transformOrigin: 'left center' }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={Sparkles}
              title="No driver weights yet"
              description="Select a mandi with sufficient history to inspect ML feature importance."
              className="!py-8 !border-0 !shadow-none !bg-surface-subtle/50"
            />
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-ink">Mandi Price Breakdown</h3>
            <span className="text-xs text-ink-muted">
              {sortedMarkets.length} {sortedMarkets.length === 1 ? 'market' : 'markets'}
            </span>
          </div>

          <div className="overflow-x-auto -mx-4 sm:-mx-5 px-4 sm:px-5">
            <table className="w-full text-xs text-left min-w-[460px]">
              <thead className="text-[11px] uppercase tracking-wider text-ink-muted border-b border-line">
                <tr>
                  <th className="py-2.5 pr-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('marketName')}
                      className="inline-flex items-center gap-1 hover:text-ink cursor-pointer"
                    >
                      Market <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort('currentPrice')}
                      className="inline-flex items-center gap-1 hover:text-ink cursor-pointer"
                    >
                      Current <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3 font-medium">Min / Max Range</th>
                  <th className="py-2.5 pl-3 font-medium text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('updatedAt')}
                      className="inline-flex items-center gap-1 hover:text-ink cursor-pointer"
                    >
                      Updated <ArrowDownUp className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sortedMarkets.map((m) => {
                  const price = Number(m.currentPrice);
                  const isCheapest = marketExtremes.min != null && price === marketExtremes.min;
                  const isPriciest = marketExtremes.max != null && price === marketExtremes.max;

                  const span = marketExtremes.globalMax - marketExtremes.globalMin || 1;
                  const leftPct =
                    ((Number(m.minPrice) - marketExtremes.globalMin) / span) * 100;
                  const widthPct = Math.max(
                    8,
                    ((Number(m.maxPrice) - Number(m.minPrice)) / span) * 100
                  );

                  return (
                    <tr key={m.marketName} className="hover:bg-surface-elevated/50 transition">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-ink">{m.marketName}</span>
                          {isCheapest && <Badge tone="up">Lowest</Badge>}
                          {isPriciest && <Badge tone="down">Highest</Badge>}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-ink tabular-nums">
                        {formatINR(m.currentPrice)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="space-y-1 min-w-[110px]">
                          <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                            {formatINR(m.minPrice)} – {formatINR(m.maxPrice)}
                          </div>
                          <div className="relative h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden">
                            <div
                              className="absolute inset-y-0 rounded-full bg-accent/60"
                              style={{
                                left: `${Math.max(0, Math.min(92, leftPct))}%`,
                                width: `${Math.min(100, widthPct)}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pl-3 text-right text-ink-muted whitespace-nowrap">
                        {formatDate(m.updatedAt, { day: '2-digit', month: 'short' })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Cross-Market Comparison Chart */}
      <MarketCompareChart markets={commodity.markets} unit={commodity.unit} />

      {/* Household Impact Estimator */}
      <HouseholdImpactBox
        commodityName={commodity.name}
        unit={commodity.unit}
        currentPrice={currentPrice}
        projectedPrice={endForecast?.predictedPrice ?? null}
        horizon={horizon}
      />
    </div>
  );
}