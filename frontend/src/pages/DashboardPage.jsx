import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Grid as GridIcon,
  Layers,
  List as ListIcon,
  RotateCcw,
  Search,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { commodityService } from '../services/commodityService';
import { alertService } from '../services/alertService';
import { createAuthenticatedSocket } from '../services/socket';
import StatCard from '../components/StatCard';
import CommodityCard from '../components/CommodityCard';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  SegmentedControl,
  Select,
  CommodityCardSkeleton,
  StatCardSkeleton,
  useToast,
} from '../components/ui';
import { Reveal, Stagger } from '../components/motion';
import { formatDeltaPercent, formatINR, formatRelativeTime } from '../utils/formatters';

const SORT_OPTIONS = [
  { value: 'delta_desc', label: 'Biggest gainers' },
  { value: 'delta_asc', label: 'Biggest dips' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'name_asc', label: 'Name: A to Z' },
];

function getItemKey(item) {
  const id = String(item?.commodityId || item?._id || item?.name || '');
  const mkt = String(item?.activeMarket || item?.market || '').toLowerCase();
  return `${id}::${mkt}`;
}

export default function DashboardPage() {
  const { user, token, updatePreferences } = useAuth();
  const { toast } = useToast();

  const [commodities, setCommodities] = useState([]);
  const [filtersMeta, setFiltersMeta] = useState({ categories: [], markets: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [removingKey, setRemovingKey] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [market, setMarket] = useState(() => user?.preferences?.defaultMarket || 'All');
  const [sort, setSort] = useState('delta_desc');
  const [viewMode, setViewMode] = useState('grid');

  const prefsAppliedRef = useRef(false);
  useEffect(() => {
    if (!prefsAppliedRef.current && user?.preferences?.defaultMarket) {
      prefsAppliedRef.current = true;
      setMarket(user.preferences.defaultMarket);
    }
  }, [user]);

  const fetchCommodities = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const data = await commodityService.getAll({
        search: search.trim(),
        category,
        market,
        sort,
      });
      const list = Array.isArray(data) ? data : data?.commodities || [];
      setCommodities(list);
      if (data?.filters) {
        setFiltersMeta({
          categories: data.filters.categories || [],
          markets: data.filters.markets || [],
        });
      }
      setLastUpdated(new Date().toISOString());
      setError('');
    } catch (err) {
      if (!silent) {
        setError(err.response?.data?.message || 'Unable to load mandi prices.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [search, category, market, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCommodities();
    }, 140);
    return () => clearTimeout(timer);
  }, [fetchCommodities]);

  useEffect(() => {
    if (!token) return;
    const socket = createAuthenticatedSocket(token);
    if (!socket) return;

    socket.emit('prices:subscribe');
    const handlePriceUpdate = () => {
      fetchCommodities({ silent: true });
    };
    const handleAlertTriggered = (payload) => {
      const notif = payload?.notification;
      if (notif?.title) {
        toast({ message: `${notif.title}: ${notif.message || ''}`, tone: 'info' });
      }
    };

    socket.on('prices:updated', handlePriceUpdate);
    socket.on('notification:new', handleAlertTriggered);

    return () => {
      socket.emit('prices:unsubscribe');
      socket.off('prices:updated', handlePriceUpdate);
      socket.off('notification:new', handleAlertTriggered);
      socket.disconnect();
    };
  }, [token, fetchCommodities, toast]);

  const handleMarketChange = async (nextMarket) => {
    setMarket(nextMarket);
    if (user && nextMarket !== 'All') {
      try {
        await updatePreferences({ defaultMarket: nextMarket });
      } catch {
        // non-blocking preference save
      }
    }
  };

  const handleRemoveAlertForCommodity = async (commodityId, marketName) => {
    const key = `${String(commodityId)}::${String(marketName || '').toLowerCase()}`;
    if (removingKey === key) return;
    setRemovingKey(key);

    try {
      let deletedCount = 0;
      if (token) {
        const res = await alertService.getAll();
        const alerts = res?.alerts || [];
        const matching = alerts.filter((a) => {
          const alertCommodityId = String(a.commodity?._id || a.commodity || '');
          const sameCommodity = alertCommodityId === String(commodityId);
          const sameMarket =
            !marketName ||
            !a.marketName ||
            String(a.marketName).toLowerCase() === String(marketName).toLowerCase();
          return sameCommodity && sameMarket;
        });

        if (matching.length > 0) {
          await Promise.all(matching.map((a) => alertService.remove(a._id)));
          deletedCount = matching.length;
        }
      }

      setCommodities((prev) =>
        prev.filter((item) => {
          const itemId = String(item._id || item.commodityId || '');
          const itemMarket = String(item.activeMarket || item.market || '').toLowerCase();
          if (itemId !== String(commodityId)) return true;
          if (marketName && itemMarket && itemMarket !== String(marketName).toLowerCase()) {
            return true;
          }
          return false;
        })
      );

      toast({
        message:
          deletedCount > 0
            ? `Removed ${deletedCount} matching alert${deletedCount > 1 ? 's' : ''}`
            : 'Removed commodity from dashboard view',
        tone: 'info',
      });
    } catch {
      toast({ message: 'Could not remove alert', tone: 'error' });
    } finally {
      setRemovingKey('');
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    (category && category !== 'All') ||
    (market && market !== 'All');

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setMarket('All');
    setSort('delta_desc');
  };

  const summary = useMemo(() => {
    if (!commodities.length) {
      return {
        count: 0,
        avgPrice: 0,
        topGainer: null,
        biggestDip: null,
      };
    }
    const validPrices = commodities
      .map((c) => Number(c.currentPrice))
      .filter((n) => Number.isFinite(n) && n > 0);
    const avgPrice = validPrices.length
      ? validPrices.reduce((acc, v) => acc + v, 0) / validPrices.length
      : 0;

    const sortedByDelta = [...commodities].sort(
      (a, b) => Number(b.deltaPercent || 0) - Number(a.deltaPercent || 0)
    );

    return {
      count: commodities.length,
      avgPrice,
      topGainer: sortedByDelta[0] || null,
      biggestDip: sortedByDelta[sortedByDelta.length - 1] || null,
    };
  }, [commodities]);

  const topGainerId = summary.topGainer?._id || summary.topGainer?.commodityId;
  const biggestDipId = summary.biggestDip?._id || summary.biggestDip?.commodityId;

  const categories = useMemo(() => {
    const base = ['All', ...(filtersMeta.categories || [])];
    return [...new Set(base)];
  }, [filtersMeta.categories]);

  const markets = useMemo(() => {
    const base = ['All', ...(filtersMeta.markets || [])];
    return [...new Set(base)];
  }, [filtersMeta.markets]);

  const topGainerCard = (
    <StatCard
      icon={ArrowUpRight}
      label="Top Gainer"
      value={summary.topGainer?.name || '—'}
      subtext={
        summary.topGainer
          ? `${formatDeltaPercent(summary.topGainer.deltaPercent)} · ${formatINR(
              summary.topGainer.currentPrice
            )}`
          : 'No movement'
      }
      tone="up"
    />
  );

  const biggestDipCard = (
    <StatCard
      icon={ArrowDownRight}
      label="Biggest Dip"
      value={summary.biggestDip?.name || '—'}
      subtext={
        summary.biggestDip
          ? `${formatDeltaPercent(summary.biggestDip.deltaPercent)} · ${formatINR(
              summary.biggestDip.currentPrice
            )}`
          : 'No movement'
      }
      tone="down"
    />
  );

  return (
    <div className="space-y-6 text-left">
      {/* Compact Header Strip */}
      <Reveal className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-ink">
              Mandi Price Dashboard
            </h1>
            <Badge tone="accent">{market === 'All' ? '4 Mandis' : market}</Badge>
          </div>
          <p className="text-xs sm:text-sm text-ink-muted">
            Modal benchmarks, period price ranges, and daily movement across tracked crops.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {lastUpdated && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs text-ink-secondary">
              <Clock className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              Updated {formatRelativeTime(lastUpdated)}
            </span>
          )}
          <Link to="/alerts">
            <Button variant="secondary" size="sm">
              Manage Alerts
            </Button>
          </Link>
        </div>
      </Reveal>

      {/* Top KPI Row */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
      ) : (
        <Reveal delay={0.03}>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              icon={Layers}
              label="Tracked Commodities"
              numericValue={summary.count}
              formatNumeric={(n) => String(Math.round(n))}
              subtext={category === 'All' ? 'Across all categories' : `${category} only`}
            />
            <StatCard
              icon={TrendingUp}
              label="Avg Modal Price"
              numericValue={summary.avgPrice}
              formatNumeric={(n) => formatINR(n)}
              subtext="Per quintal benchmark"
            />
            {topGainerId ? (
              <Link
                to={`/commodities/${topGainerId}`}
                aria-label={`View ${summary.topGainer.name} details`}
                className="block rounded-card transition-transform duration-150 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {topGainerCard}
              </Link>
            ) : (
              topGainerCard
            )}
            {biggestDipId ? (
              <Link
                to={`/commodities/${biggestDipId}`}
                aria-label={`View ${summary.biggestDip.name} details`}
                className="block rounded-card transition-transform duration-150 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {biggestDipCard}
              </Link>
            ) : (
              biggestDipCard
            )}
          </div>
        </Reveal>
      )}

      {/* Filter & Controls Toolbar */}
      <Card padding="p-4" className="space-y-3.5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-5">
            <Input
              label="Search Crop or Mandi"
              icon={Search}
              placeholder="e.g. Radish, Tomato, Bengaluru..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="sm:col-span-6 lg:col-span-3">
            <Select
              label="Mandi Market"
              value={market}
              onChange={(e) => handleMarketChange(e.target.value)}
            >
              {markets.map((m) => (
                <option key={m} value={m}>
                  {m === 'All' ? 'All Markets' : m}
                </option>
              ))}
            </Select>
          </div>

          <div className="sm:col-span-6 lg:col-span-2">
            <Select label="Sort By" value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="lg:col-span-2 flex lg:justify-end">
            <SegmentedControl
              ariaLabel="Layout view"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'grid', label: 'Grid', icon: <GridIcon className="w-3.5 h-3.5" /> },
                { value: 'table', label: 'Table', icon: <ListIcon className="w-3.5 h-3.5" /> },
              ]}
            />
          </div>
        </div>

        {/* Category Pills + Active Filter Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-line">
          <div className="flex flex-wrap items-center gap-1.5 pt-2">
            {categories.map((cat) => {
              const active = cat.toLowerCase() === category.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-accent text-accent-fg shadow-xs'
                      : 'bg-surface-subtle text-ink-secondary hover:text-ink border border-line'
                  }`}
                >
                  {cat === 'All' ? 'All Categories' : cat}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 pt-2 text-xs font-medium text-accent hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset filters
            </button>
          )}
        </div>
      </Card>

      {/* Main Content Area */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <CommodityCardSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load commodity rates"
          message={error}
          onRetry={() => fetchCommodities()}
        />
      ) : commodities.length === 0 ? (
        <EmptyState
          title="No matching commodities"
          description="No mandi records match your current search or filter selection."
          action={
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Clear All Filters
            </Button>
          }
        />
      ) : viewMode === 'table' ? (
        <Card padding="p-0" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead className="bg-surface-subtle border-b border-line text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-3 px-4 font-medium">Commodity</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Market</th>
                  <th className="py-3 px-4 font-medium text-right">Modal Price</th>
                  <th className="py-3 px-4 font-medium text-right">Period Range</th>
                  <th className="py-3 px-4 font-medium text-right">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {commodities.map((item) => {
                  const delta = Number(item.deltaPercent || 0);
                  const tone = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
                  const id = item._id || item.commodityId;
                  return (
                    <tr key={id} className="hover:bg-surface-subtle/60 transition-colors">
                      <td className="py-3 px-4 font-medium text-ink">
                        <Link
                          to={`/commodities/${id}`}
                          className="inline-flex items-center gap-3 hover:text-accent"
                        >
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-9 h-9 rounded-lg object-cover border border-line shrink-0"
                            />
                          )}
                          <span>{item.name}</span>
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-ink-secondary">{item.category}</td>
                      <td className="py-3 px-4 text-ink-secondary">
                        {item.activeMarket || item.market || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-right tabular-nums text-ink">
                        {formatINR(item.currentPrice)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-ink-muted text-right tabular-nums">
                        {item.periodLow != null && item.periodHigh != null
                          ? `${formatINR(item.periodLow)} – ${formatINR(item.periodHigh)}`
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Badge tone={tone} showIcon>
                          {formatDeltaPercent(delta)}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Stagger className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" stagger={0.04}>
          {commodities.map((item) => {
            const key = getItemKey(item);
            return (
              <CommodityCard
                key={key}
                item={item}
                removing={removingKey === key}
                onRemove={handleRemoveAlertForCommodity}
              />
            );
          })}
        </Stagger>
      )}
    </div>
  );
}
