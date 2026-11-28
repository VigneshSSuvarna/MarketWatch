import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { commodityService } from '../services/commodityService';
import { forecastService } from '../services/forecastService';
import PriceChart from '../components/PriceChart';
import StatCard from '../components/StatCard';
import { formatDate, formatDeltaPercent, formatINR } from '../utils/formatters';

export default function CommodityDetailPage() {
  const { id } = useParams();
  const [commodity, setCommodity] = useState(null);
  const [selectedMarket, setSelectedMarket] = useState('');
  const [horizon, setHorizon] = useState(7);
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastError, setForecastError] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadCommodity() {
      setLoading(true);
      setError('');
      try {
        const res = await commodityService.getById(id, { market: selectedMarket });
        if (!active) return;
        const item = res.commodity;
        setCommodity(item);
        if (!selectedMarket && item?.markets?.length) {
          setSelectedMarket(item.markets[0].marketName);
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
  }, [id, selectedMarket]);

  useEffect(() => {
    if (!commodity || !selectedMarket) return;
    let active = true;
    async function loadForecast() {
      setForecastLoading(true);
      setForecastError('');
      try {
        const data = await forecastService.getForecast(id, {
          market: selectedMarket,
          horizon,
        });
        if (active) setForecastData(data);
      } catch (err) {
        if (active) {
          setForecastData(null);
          setForecastError(err.response?.data?.error || 'Forecast unavailable for this market');
        }
      } finally {
        if (active) setForecastLoading(false);
      }
    }
    loadForecast();
    return () => {
      active = false;
    };
  }, [id, commodity, selectedMarket, horizon]);

  const filteredHistory = useMemo(() => {
    if (!commodity?.history) return [];
    if (!selectedMarket) return commodity.history;
    return commodity.history.filter(
      (h) => (h.marketName || '').toLowerCase() === selectedMarket.toLowerCase()
    );
  }, [commodity, selectedMarket]);

  if (loading && !commodity) {
    return <div className="p-8 text-center text-sm text-zinc-400">Loading commodity intelligence...</div>;
  }

  if (error || !commodity) {
    return (
      <div className="p-6 rounded-lg border border-rose-900/60 bg-rose-950/30 text-sm text-rose-300 text-left">
        <p>{error || 'Commodity not found'}</p>
        <Link to="/" className="inline-block mt-3 underline text-zinc-200">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const endForecast = forecastData?.forecast?.[forecastData.forecast.length - 1];

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link to="/" className="text-xs text-zinc-400 hover:text-zinc-200">
            ← Back to Dashboard
          </Link>
          <h1 className="text-2xl font-semibold text-white mt-1">
            {commodity.name}{' '}
            <span className="text-sm font-normal text-zinc-400">
              ({commodity.category} · per {commodity.unit})
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {commodity.markets?.length > 0 && (
            <select
              value={selectedMarket}
              onChange={(e) => setSelectedMarket(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-sm text-zinc-100"
            >
              {commodity.markets.map((m) => (
                <option key={m.marketName} value={m.marketName}>
                  {m.marketName}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex rounded border border-zinc-800 bg-zinc-900 p-0.5 text-xs">
            {[7, 14].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setHorizon(days)}
                className={`px-3 py-1 rounded cursor-pointer transition ${
                  horizon === days
                    ? 'bg-zinc-100 text-zinc-950 font-medium'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {days}D Forecast
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Anomaly Banner */}
      {forecastData?.anomaly?.is_anomaly && (
        <div className="rounded-lg border border-amber-700/60 bg-amber-950/30 px-4 py-3 text-xs text-amber-200 flex items-center justify-between">
          <span>
            <strong>Price Anomaly Flagged:</strong> {forecastData.anomaly.reason}
          </span>
          <span className="font-mono">Z = {forecastData.anomaly.z_score}</span>
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Current Modal Price"
          value={formatINR(commodity.currentPrice)}
          subtext={`${formatDeltaPercent(commodity.deltaPercent)} vs previous`}
          trend={commodity.deltaPercent > 0 ? 'up' : commodity.deltaPercent < 0 ? 'down' : 'flat'}
        />
        <StatCard
          label={`${horizon}-Day Projected Price`}
          value={endForecast ? formatINR(endForecast.predictedPrice) : '—'}
          subtext={
            forecastData
              ? `${formatDeltaPercent(forecastData.projectedDeltaPercent)} projected move`
              : forecastLoading
                ? 'Running ML model...'
                : 'Unavailable'
          }
          trend={
            forecastData?.projectedDeltaPercent > 0
              ? 'up'
              : forecastData?.projectedDeltaPercent < 0
                ? 'down'
                : 'flat'
          }
        />
        <StatCard
          label="Confidence Band (Day End)"
          value={
            endForecast
              ? `${formatINR(endForecast.lowerBound)} – ${formatINR(endForecast.upperBound)}`
              : '—'
          }
          subtext="90% prediction interval"
        />
        <StatCard
          label="Model Holdout MAE"
          value={
            forecastData?.metrics?.rf_mae != null ? formatINR(forecastData.metrics.rf_mae) : 'Fallback'
          }
          subtext={
            forecastData?.metrics?.rf_rmse != null
              ? `RMSE: ${formatINR(forecastData.metrics.rf_rmse)}`
              : 'Using live history series'
          }
        />
      </div>

      {/* Historical + Forecast Overlay Chart */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">
              Historical & {horizon}-Day Forecast Trajectory ({selectedMarket || 'All Markets'})
            </h2>
            <p className="text-xs text-zinc-400">
              Solid white: historical modal price · Dashed green: RandomForest forecast · Shaded band: confidence interval
            </p>
          </div>
          {forecastLoading && <span className="text-xs text-zinc-400">Updating forecast...</span>}
        </div>

        {forecastError && (
          <p className="text-xs text-amber-400 bg-amber-950/30 border border-amber-900/50 rounded px-3 py-2">
            {forecastError}
          </p>
        )}

        <PriceChart history={filteredHistory} forecast={forecastData?.forecast || []} />
      </div>

      {/* Key Drivers & Market Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
          <h3 className="text-sm font-semibold text-white mb-3">Top Forecast Drivers</h3>
          {forecastData?.keyDrivers?.length ? (
            <ul className="space-y-2.5 text-xs">
              {forecastData.keyDrivers.map((d) => (
                <li key={d.feature} className="flex items-center justify-between border-b border-zinc-800/70 pb-2">
                  <span className="text-zinc-200">{d.label}</span>
                  <span className="font-mono text-emerald-400">{d.importance}% weight</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">Run ML forecast to inspect feature drivers.</p>
          )}
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
          <h3 className="text-sm font-semibold text-white mb-3">Mandi Price Breakdown</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-zinc-400 border-b border-zinc-800">
                <tr>
                  <th className="py-2">Market</th>
                  <th className="py-2">Current</th>
                  <th className="py-2">Min / Max</th>
                  <th className="py-2">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {(commodity.markets || []).map((m) => (
                  <tr key={m.marketName}>
                    <td className="py-2 font-medium text-zinc-200">{m.marketName}</td>
                    <td className="py-2 text-white">{formatINR(m.currentPrice)}</td>
                    <td className="py-2 text-zinc-400">
                      {formatINR(m.minPrice)} – {formatINR(m.maxPrice)}
                    </td>
                    <td className="py-2 text-zinc-500">{formatDate(m.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}