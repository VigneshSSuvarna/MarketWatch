import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Clock,
  LayoutGrid,
  List,
  Loader2,
  Search,
  TrendingDown,
  TrendingUp,
  Wheat,
  X,
} from 'lucide-react';
import { commodityService } from '../services/commodityService';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import CommodityCard from '../components/CommodityCard';
import {
  Badge,
  Button,
  Card,
  CommodityCardSkeleton,
  EmptyState,
  ErrorState,
  Input,
  SegmentedControl,
  Select,
  StatCardSkeleton,
} from '../components/ui';
import { Reveal, Stagger } from '../components/motion';
import { DURATIONS, EASINGS, fadeIn, listItem } from '../lib/motion';
import { formatDeltaPercent, formatINR, formatRelativeTime } from '../utils/formatters';

const DEFAULT_CATEGORIES = ['All', 'Vegetables', 'Grains', 'Pulses'];
const VIEW_STORAGE_KEY = 'mw-dashboard-view';

const SORT_OPTIONS = [
  { value: 'gainers', label: 'Biggest gainers' },
  { value: 'losers', label: 'Biggest losers' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'az', label: 'Name: A–Z' },
];

export default function DashboardPage() {
  const { user, socket } = useAuth();
  const prefersReduced = useReducedMotion();

  const [commodities, setCommodities] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [markets, setMarkets] = useState([]);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedMarket, setSelectedMarket] = useState(
    () => user?.preferences?.defaultMarket || 'All'
  );
  const [sortBy, setSortBy] = useState('gainers');
  const [viewMode, setViewMode] = useState(() => {
    try {
      const saved = localStorage.getItem(VIEW_STORAGE_KEY);
      if (saved === 'table' || saved === 'grid') return saved;
    } catch {
      // ignore
    }
    return user?.preferences?.compactTables ? 'table' : 'grid';
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const isDebouncing = searchInput.trim() !== debouncedSearch;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 150);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, viewMode);
    } catch {
      // ignore storage errors
    }
  }, [viewMode]);

  useEffect(() => {
    let active = true;
    async function loadData() {
      setLoading(true);
      setError('');
      try {
        const data = await commodityService.getAll({
          search: debouncedSearch,
          category: selectedCategory,
          market: selectedMarket,
        });
        if (!active) return;
        setCommodities(data.commodities || []);
        if (data.filters?.categories?.length) {
          setCategories(['All', ...data.filters.categories]);
        }
        if (data.filters?.markets?.length) {
          setMarkets(data.filters.markets);
        }
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load commodities');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, [debouncedSearch, selectedCategory, selectedMarket, reloadTick]);

  useEffect(() => {
    if (!socket) return;

    const handlePricesUpdated = ({ commodities: updatedList }) => {
      if (!Array.isArray(updatedList) || !updatedList.length) return;
      const byId = new Map(updatedList.map((item) => [String(item._id), item]));

      setCommodities((prev) =>
        prev.map((item) => {
          const fresh = byId.get(String(item._id));
          if (!fresh) return item;

          const targetMarket = String(item.activeMarket || item.market || '')
            .trim()
            .toLowerCase();
          const matchedMarket =
            targetMarket && Array.isArray(fresh.markets)
              ? fresh.markets.find(
                  (m) => String(m.marketName || '').trim().toLowerCase() === targetMarket
                )
              : null;

          if (matchedMarket) {
            const currentPrice = Number(matchedMarket.currentPrice);
            const previousPrice =
              Number(matchedMarket.previousPrice) > 0
                ? Number(matchedMarket.previousPrice)
                : currentPrice;
            const deltaPercent =
              previousPrice > 0
                ? Number((((currentPrice - previousPrice) / previousPrice) * 100).toFixed(2))
                : 0;

            return {
              ...item,
              currentPrice,
              previousPrice,
              deltaPercent,
              markets: fresh.markets,
              updatedAt: fresh.updatedAt,
            };
          }

          return {
            ...item,
            currentPrice: fresh.currentPrice,
            previousPrice: fresh.previousPrice,
            periodHigh: fresh.periodHigh,
            periodLow: fresh.periodLow,
            deltaPercent: fresh.deltaPercent,
            markets: fresh.markets,
            updatedAt: fresh.updatedAt,
          };
        })
      );
    };

    socket.on('prices:updated', handlePricesUpdated);
    return () => {
      socket.off('prices:updated', handlePricesUpdated);
    };
  }, [socket]);

  const sortedCommodities = useMemo(() => {
    const list = [...commodities];
    switch (sortBy) {
      case 'losers':
        return list.sort((a, b) => Number(a.deltaPercent || 0) - Number(b.deltaPercent || 0));
      case 'price-desc':
        return list.sort((a, b) => Number(b.currentPrice || 0) - Number(a.currentPrice || 0));
      case 'az':
        return list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
      case 'gainers':
      default:
        return list.sort((a, b) => Number(b.deltaPercent || 0) - Number(a.deltaPercent || 0));
    }
  }, [commodities, sortBy]);

  const stats = useMemo(() => {
    if (!commodities.length) {
      return { total: 0, avgPrice: 0, topGainer: null, topLoser: null, newestUpdate: null };
    }
    const avgPrice =
      commodities.reduce((acc, item) => acc + Number(item.currentPrice || 0), 0) /
      commodities.length;

    const sortedByDelta = [...commodities].sort(
      (a, b) => Number(b.deltaPercent || 0) - Number(a.deltaPercent || 0)
    );

    const newestUpdate = commodities.reduce((latest, item) => {
      if (!item.updatedAt) return latest;
      const t = new Date(item.updatedAt).getTime();
      return t > latest ? t : latest;
    }, 0);

    return {
      total: commodities.length,
      avgPrice,
      topGainer: sortedByDelta[0],
      topLoser: sortedByDelta[sortedByDelta.length - 1],
      newestUpdate: newestUpdate ? new Date(newestUpdate).toISOString() : null,
    };
  }, [commodities]);

  const clearFilters = useCallback(() => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedCategory('All');
    setSelectedMarket('All');
  }, []);

  const hasActiveFilters =
    Boolean(searchInput.trim()) || selectedCategory !== 'All' || selectedMarket !== 'All';

  return (
    <div className="space-y-6 text-left">
      {/* Page Header */}
      <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-ink leading-tight">
            Mandi Price Dashboard
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Live Indian mandi benchmarks, period ranges, and daily price movement.
          </p>
        </div>

        {stats.newestUpdate && (
          <div className="inline-flex items-center gap-1.5 text-xs text-ink-muted bg-surface border border-line rounded-xl px-3 py-1.5 self-start sm:self-auto">
            <Clock className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            <span>Last updated {formatRelativeTime(stats.newestUpdate)}</span>
          </div>
        )}
      </Reveal>

      {/* Summary StatCards */}
      <AnimatePresence mode="wait">
        {loading && commodities.length === 0 ? (
          <motion.div
            key="stat-skeleton"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </motion.div>
        ) : (
          <motion.div
            key="stat-cards"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
          >
            <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" stagger={0.05}>
              <motion.div variants={prefersReduced ? undefined : listItem}>
                <StatCard
                  icon={Wheat}
                  label="Tracked Commodities"
                  value={stats.total}
                  numericValue={stats.total}
                  formatNumeric={(n) => Math.round(n).toString()}
                  subtext={
                    selectedCategory === 'All'
                      ? 'Across all categories'
                      : `Category: ${selectedCategory}`
                  }
                />
              </motion.div>
              <motion.div variants={prefersReduced ? undefined : listItem}>
                <StatCard
                  icon={LayoutGrid}
                  label="Avg Modal Price"
                  value={formatINR(stats.avgPrice)}
                  numericValue={stats.avgPrice}
                  formatNumeric={(n) => formatINR(Math.round(n))}
                  subtext="Per quintal benchmark"
                />
              </motion.div>
              <motion.div variants={prefersReduced ? undefined : listItem}>
                <StatCard
                  icon={TrendingUp}
                  label="Top Gainer"
                  value={stats.topGainer ? stats.topGainer.name : '—'}
                  deltaLabel={
                    stats.topGainer ? formatDeltaPercent(stats.topGainer.deltaPercent) : undefined
                  }
                  subtext={
                    stats.topGainer ? formatINR(stats.topGainer.currentPrice) : 'No data'
                  }
                  trend={stats.topGainer?.deltaPercent > 0 ? 'up' : 'flat'}
                  to={stats.topGainer ? `/commodities/${stats.topGainer._id}` : undefined}
                />
              </motion.div>
              <motion.div variants={prefersReduced ? undefined : listItem}>
                <StatCard
                  icon={TrendingDown}
                  label="Biggest Dip"
                  value={stats.topLoser ? stats.topLoser.name : '—'}
                  deltaLabel={
                    stats.topLoser ? formatDeltaPercent(stats.topLoser.deltaPercent) : undefined
                  }
                  subtext={
                    stats.topLoser ? formatINR(stats.topLoser.currentPrice) : 'No data'
                  }
                  trend={stats.topLoser?.deltaPercent < 0 ? 'down' : 'flat'}
                  to={stats.topLoser ? `/commodities/${stats.topLoser._id}` : undefined}
                />
              </motion.div>
            </Stagger>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toolbar: Search, Category Chips, Market, Sort, View Toggle */}
      <Reveal delay={0.08}>
        <Card padding="p-3 sm:p-4" className="space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <Input
                icon={Search}
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search commodity or mandi (e.g. Onion, Azadpur)..."
                aria-label="Search commodity or mandi"
                rightElement={
                  <div className="flex items-center gap-1">
                    {(isDebouncing || (loading && searchInput)) && (
                      <Loader2
                        className="w-3.5 h-3.5 text-accent animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <AnimatePresence>
                      {searchInput && (
                        <motion.button
                          type="button"
                          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
                          animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
                          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
                          transition={{ duration: DURATIONS.fast }}
                          onClick={() => setSearchInput('')}
                          aria-label="Clear search"
                          className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                }
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {markets.length > 0 && (
                <Select
                  aria-label="Filter by mandi market"
                  value={selectedMarket}
                  onChange={(e) => setSelectedMarket(e.target.value)}
                  className="min-w-[150px] flex-1 sm:flex-initial"
                >
                  <option value="All">All Markets</option>
                  {markets.map((mkt) => (
                    <option key={mkt} value={mkt}>
                      {mkt}
                    </option>
                  ))}
                </Select>
              )}

              <Select
                aria-label="Sort commodities"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="min-w-[160px] flex-1 sm:flex-initial"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>

              <SegmentedControl
                ariaLabel="View mode"
                value={viewMode}
                onChange={setViewMode}
                options={[
                  {
                    value: 'grid',
                    label: 'Grid',
                    icon: <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />,
                  },
                  {
                    value: 'table',
                    label: 'Table',
                    icon: <List className="w-3.5 h-3.5" aria-hidden="true" />,
                  },
                ]}
              />
            </div>
          </div>

          {/* Category Chips */}
          <div
            role="group"
            aria-label="Filter by category"
            className="flex items-center gap-2 overflow-x-auto pb-1 -mb-1"
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <motion.button
                  key={cat}
                  type="button"
                  whileTap={prefersReduced ? undefined : { scale: 0.96 }}
                  onClick={() => setSelectedCategory(cat)}
                  aria-pressed={active}
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                    active
                      ? 'bg-accent text-accent-fg border-accent shadow-sm'
                      : 'bg-surface-subtle text-ink-secondary border-line hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {cat === 'All' ? 'All Categories' : cat}
                </motion.button>
              );
            })}
          </div>
        </Card>
      </Reveal>

      {/* Content Area */}
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="content-skeleton"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            aria-busy="true"
          >
            <CommodityCardSkeleton />
            <CommodityCardSkeleton />
            <CommodityCardSkeleton />
            <CommodityCardSkeleton />
            <CommodityCardSkeleton />
            <CommodityCardSkeleton />
          </motion.div>
        ) : error ? (
          <motion.div key="content-error" variants={fadeIn} initial="hidden" animate="visible" exit="exit">
            <ErrorState
              title="Could not load mandi prices"
              message={error}
              onRetry={() => setReloadTick((t) => t + 1)}
            />
          </motion.div>
        ) : sortedCommodities.length === 0 ? (
          <motion.div key="content-empty" variants={fadeIn} initial="hidden" animate="visible" exit="exit">
            <EmptyState
              title="No matching commodities"
              description="No commodities match your current search or filters. Try clearing filters or checking another market."
              action={
                hasActiveFilters ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : null
              }
            />
          </motion.div>
        ) : viewMode === 'grid' ? (
          <motion.div
            key="view-grid"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {sortedCommodities.map((item, idx) => (
              <motion.div
                key={item._id}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: DURATIONS.base,
                  ease: EASINGS.easeOut,
                  delay: prefersReduced ? 0 : Math.min(idx * 0.02, 0.16),
                }}
              >
                <CommodityCard item={item} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div key="view-table" variants={fadeIn} initial="hidden" animate="visible" exit="exit">
            <Card padding="p-0" className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-subtle border-b border-line text-[11px] uppercase tracking-wider text-ink-muted">
                    <tr>
                      <th className="py-3 px-4 font-medium">Commodity</th>
                      <th className="py-3 px-4 font-medium">Mandi</th>
                      <th className="py-3 px-4 font-medium text-right">Modal Price</th>
                      <th className="py-3 px-4 font-medium text-right">Change</th>
                      <th className="py-3 px-4 font-medium text-right">Period Range</th>
                      <th className="py-3 px-4 font-medium text-right">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {sortedCommodities.map((item, idx) => {
                      const delta = Number(item.deltaPercent || 0);
                      const tone = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
                      return (
                        <motion.tr
                          key={item._id}
                          initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            duration: DURATIONS.fast,
                            delay: prefersReduced ? 0 : Math.min(idx * 0.025, 0.2),
                            ease: EASINGS.easeOut,
                          }}
                          className="hover:bg-surface-elevated/70 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <Link
                              to={`/commodities/${item._id}`}
                              className="font-semibold text-ink hover:text-accent transition-colors"
                            >
                              {item.name}
                            </Link>
                            <span className="block text-xs text-ink-muted">
                              {item.category} · per {item.unit}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs text-ink-secondary">
                            {item.activeMarket || `${item.marketCount} mandis`}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-ink tabular-nums">
                            {formatINR(item.currentPrice)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Badge tone={tone} showIcon>
                              {formatDeltaPercent(delta)}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right text-xs font-mono text-ink-muted tabular-nums">
                            {formatINR(item.periodLow)} – {formatINR(item.periodHigh)}
                          </td>
                          <td className="py-3 px-4 text-right text-xs text-ink-muted whitespace-nowrap">
                            {formatRelativeTime(item.updatedAt)}
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}