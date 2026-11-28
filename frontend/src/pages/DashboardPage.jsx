import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { commodityService } from '../services/commodityService';
import StatCard from '../components/StatCard';
import { formatDate, formatDeltaPercent, formatINR } from '../utils/formatters';

const DEFAULT_CATEGORIES = ['All', 'Vegetables', 'Grains', 'Pulses'];

export default function DashboardPage() {
  const [commodities, setCommodities] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [markets, setMarkets] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedMarket, setSelectedMarket] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadData() {
      setLoading(true);
      setError('');
      try {
        const data = await commodityService.getAll({
          search: search.trim(),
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
  }, [search, selectedCategory, selectedMarket]);

  const stats = useMemo(() => {
    if (!commodities.length) {
      return { total: 0, avgPrice: 0, topGainer: null, topLoser: null };
    }
    const avgPrice =
      commodities.reduce((acc, item) => acc + Number(item.currentPrice || 0), 0) /
      commodities.length;

    const sortedByDelta = [...commodities].sort(
      (a, b) => Number(b.deltaPercent || 0) - Number(a.deltaPercent || 0)
    );

    return {
      total: commodities.length,
      avgPrice,
      topGainer: sortedByDelta[0],
      topLoser: sortedByDelta[sortedByDelta.length - 1],
    };
  }, [commodities]);

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Mandi Price Dashboard</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Live mandi benchmarks, period highs/lows, and percentage price movement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search commodity or mandi..."
            className="bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-500"
          />

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          {markets.length > 0 && (
            <select
              value={selectedMarket}
              onChange={(e) => setSelectedMarket(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
            >
              <option value="All">All Markets</option>
              {markets.map((mkt) => (
                <option key={mkt} value={mkt}>
                  {mkt}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Summary StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Tracked Commodities"
          value={stats.total}
          subtext={selectedCategory === 'All' ? 'Across all categories' : `Category: ${selectedCategory}`}
        />
        <StatCard
          label="Average Modal Price"
          value={formatINR(stats.avgPrice)}
          subtext="Per Quintal benchmark"
        />
        <StatCard
          label="Top Gainer"
          value={stats.topGainer ? stats.topGainer.name : '—'}
          subtext={
            stats.topGainer
              ? `${formatDeltaPercent(stats.topGainer.deltaPercent)} (${formatINR(stats.topGainer.currentPrice)})`
              : 'No data'
          }
          trend={stats.topGainer?.deltaPercent > 0 ? 'up' : 'flat'}
        />
        <StatCard
          label="Biggest Dip / Lag"
          value={stats.topLoser ? stats.topLoser.name : '—'}
          subtext={
            stats.topLoser
              ? `${formatDeltaPercent(stats.topLoser.deltaPercent)} (${formatINR(stats.topLoser.currentPrice)})`
              : 'No data'
          }
          trend={stats.topLoser?.deltaPercent < 0 ? 'down' : 'flat'}
        />
      </div>

      {/* Commodity Rows / Cards */}
      {loading ? (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-8 text-center text-sm text-zinc-400">
          Loading commodity prices...
        </div>
      ) : error ? (
        <div className="rounded-lg border border-rose-900/60 bg-rose-950/30 p-6 text-sm text-rose-300">
          {error}
        </div>
      ) : commodities.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-8 text-center text-sm text-zinc-400">
          No commodities match your current filter. Seed or import mandi CSV data to view prices.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {commodities.map((item) => {
            const isPositive = Number(item.deltaPercent) > 0;
            const isNegative = Number(item.deltaPercent) < 0;

            return (
              <Link
                key={item._id}
                to={`/commodities/${item._id}`}
                className="block rounded-lg border border-zinc-800 bg-zinc-900/50 hover:border-zinc-600 p-4 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-white">{item.name}</h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {item.category} · {item.unit}
                      {item.activeMarket ? ` · ${item.activeMarket}` : ''}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded ${
                      isPositive
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800/60'
                        : isNegative
                          ? 'bg-rose-950 text-rose-300 border border-rose-800/60'
                          : 'bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {formatDeltaPercent(item.deltaPercent)}
                  </span>
                </div>

                <div className="mt-4 flex items-baseline justify-between">
                  <div>
                    <span className="text-xs text-zinc-400 block">Current Price</span>
                    <span className="text-xl font-semibold text-white">
                      {formatINR(item.currentPrice)}
                    </span>
                  </div>
                  <div className="text-right text-xs text-zinc-400 space-y-0.5">
                    <div>
                      High: <span className="text-zinc-200">{formatINR(item.periodHigh)}</span>
                    </div>
                    <div>
                      Low: <span className="text-zinc-200">{formatINR(item.periodLow)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-500">
                  <span>{item.marketCount} mandis tracked</span>
                  <span>Updated {formatDate(item.updatedAt)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}