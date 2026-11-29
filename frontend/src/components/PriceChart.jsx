import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DURATIONS, EASINGS } from '../lib/motion';
import { formatDate, formatINR } from '../utils/formatters';

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 2 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: DURATIONS.fast, ease: EASINGS.easeOut }}
      className="rounded-xl border border-line-strong bg-surface-elevated px-3.5 py-2.5 shadow-elevated text-xs space-y-1.5 min-w-[170px]"
    >
      <p className="font-medium text-ink">
        {formatDate(row.date, { day: '2-digit', month: 'short', year: 'numeric' })}
      </p>
      {row.historicalPrice != null && (
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Modal Price</span>
          <span className="font-mono font-semibold text-ink tabular-nums">
            {formatINR(row.historicalPrice)}
          </span>
        </div>
      )}
      {row.predictedPrice != null && (
        <div className="flex items-center justify-between gap-4">
          <span className="text-accent">ML Forecast</span>
          <span className="font-mono font-semibold text-accent tabular-nums">
            {formatINR(row.predictedPrice)}
          </span>
        </div>
      )}
      {Array.isArray(row.confidenceBand) && row.confidenceBand[0] !== row.confidenceBand[1] && (
        <div className="flex items-center justify-between gap-4 pt-1 border-t border-line">
          <span className="text-ink-muted">90% Band</span>
          <span className="font-mono text-ink-secondary tabular-nums">
            {formatINR(row.confidenceBand[0])} – {formatINR(row.confidenceBand[1])}
          </span>
        </div>
      )}
    </motion.div>
  );
}

function PulsingActiveDot({ cx, cy, fill = 'var(--mw-accent)' }) {
  if (cx == null || cy == null) return null;
  return (
    <g>
      <circle cx={cx} cy={cy} r={8} fill={fill} fillOpacity={0.22} />
      <circle cx={cx} cy={cy} r={4} fill={fill} stroke="var(--mw-surface)" strokeWidth={1.5} />
    </g>
  );
}

export default function PriceChart({ history = [], forecast = [] }) {
  const prefersReduced = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const histGradientId = `mw-hist-${uid}`;
  const bandGradientId = `mw-band-${uid}`;

  const historyPoints = history.map((item) => {
    const isoDate = new Date(item.date).toISOString().slice(0, 10);
    return {
      date: isoDate,
      label: formatDate(isoDate, { day: '2-digit', month: 'short' }),
      historicalPrice: Number(item.modalPrice),
      predictedPrice: null,
      confidenceBand: null,
    };
  });

  const lastHist = historyPoints[historyPoints.length - 1];
  const todayLabel = lastHist?.label;

  const bridgePoint =
    lastHist && forecast.length > 0
      ? [
          {
            ...lastHist,
            predictedPrice: lastHist.historicalPrice,
            confidenceBand: [lastHist.historicalPrice, lastHist.historicalPrice],
          },
        ]
      : [];

  const forecastPoints = forecast.map((item) => ({
    date: item.date,
    label: formatDate(item.date, { day: '2-digit', month: 'short' }),
    historicalPrice: null,
    predictedPrice: Number(item.predictedPrice),
    confidenceBand: [Number(item.lowerBound), Number(item.upperBound)],
  }));

  const chartData = [
    ...(bridgePoint.length > 0 ? historyPoints.slice(0, -1) : historyPoints),
    ...bridgePoint,
    ...forecastPoints,
  ];

  if (chartData.length === 0) {
    return (
      <div className="h-[260px] sm:h-[380px] flex items-center justify-center text-sm text-ink-muted border border-line rounded-xl bg-surface-subtle/50">
        No historical or forecast price points available for this market.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="h-[260px] sm:h-[380px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={histGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--mw-chart-history)" stopOpacity={0.2} />
                <stop offset="100%" stopColor="var(--mw-chart-history)" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id={bandGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--mw-accent)" stopOpacity={0.24} />
                <stop offset="100%" stopColor="var(--mw-accent)" stopOpacity={0.04} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="var(--mw-chart-grid)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              stroke="var(--mw-chart-axis)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
            <YAxis
              stroke="var(--mw-chart-axis)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={56}
              domain={['auto', 'auto']}
              tickFormatter={(val) => `₹${val}`}
            />
            <RechartsTooltip
              content={<CustomTooltip />}
              cursor={{ stroke: 'var(--mw-accent)', strokeWidth: 1, strokeDasharray: '3 3' }}
            />

            {todayLabel && forecastPoints.length > 0 && (
              <ReferenceLine
                x={todayLabel}
                stroke="var(--mw-border-strong)"
                strokeDasharray="4 4"
                label={{
                  value: 'Today',
                  position: 'insideTopRight',
                  fill: 'var(--mw-ink-muted)',
                  fontSize: 11,
                }}
              />
            )}

            <Area
              type="monotone"
              dataKey="confidenceBand"
              fill={`url(#${bandGradientId})`}
              stroke="none"
              connectNulls
              isAnimationActive={!prefersReduced}
              animationBegin={350}
              animationDuration={750}
              animationEasing="ease-out"
            />
            <Area
              type="monotone"
              dataKey="historicalPrice"
              stroke="var(--mw-chart-history)"
              strokeWidth={2}
              fill={`url(#${histGradientId})`}
              dot={false}
              activeDot={<PulsingActiveDot fill="var(--mw-chart-history)" />}
              connectNulls
              isAnimationActive={!prefersReduced}
              animationDuration={1100}
              animationEasing="ease-out"
            />
            <Line
              type="monotone"
              dataKey="predictedPrice"
              stroke="var(--mw-accent)"
              strokeWidth={2.5}
              strokeDasharray="6 4"
              dot={{ r: 2.5, fill: 'var(--mw-accent)', strokeWidth: 0 }}
              activeDot={<PulsingActiveDot fill="var(--mw-accent)" />}
              connectNulls
              isAnimationActive={!prefersReduced}
              animationBegin={350}
              animationDuration={850}
              animationEasing="ease-out"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Legend Chips */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary pt-1">
        <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-surface-subtle border border-line">
          <span className="w-3.5 h-0.5 rounded-full bg-ink inline-block" aria-hidden="true" />
          Historical Modal Price
        </span>
        <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-surface-subtle border border-line">
          <span
            className="w-3.5 h-0.5 border-t-2 border-dashed border-accent inline-block"
            aria-hidden="true"
          />
          ML Forecast
        </span>
        <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-surface-subtle border border-line">
          <span className="w-3 h-3 rounded-sm bg-accent-soft border border-accent/30 inline-block" aria-hidden="true" />
          90% Confidence Band
        </span>
      </div>
    </div>
  );
}
