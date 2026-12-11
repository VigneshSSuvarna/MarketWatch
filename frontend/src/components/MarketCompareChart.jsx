import { useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { Card, EmptyState } from './ui';
import { formatINR } from '../utils/formatters';

function CompareTooltip({ active, payload, label, unit }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-[6px] border border-line-strong bg-surface-elevated px-3.5 py-2.5 shadow-elevated text-xs space-y-1.5 min-w-[185px]">
      <p className="font-semibold text-ink">
        {label} <span className="font-normal text-ink-muted">· per {unit}</span>
      </p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-ink-secondary">
            <span
              className="w-2.5 h-2.5 rounded-xs inline-block shrink-0"
              style={{ backgroundColor: entry.color }}
              aria-hidden="true"
            />
            {entry.name}
          </span>
          <span className="font-mono font-semibold text-ink tabular-nums">
            {formatINR(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function MarketCompareChart({ markets = [], unit = 'Quintal' }) {
  const prefersReduced = useReducedMotion();
  const [hoveredKey, setHoveredKey] = useState(null);

  const rows = (Array.isArray(markets) ? markets : [])
    .filter((m) => m && m.marketName)
    .map((m) => {
      const currentPrice = Number(m.currentPrice);
      const minPrice = Number(m.minPrice);
      const maxPrice = Number(m.maxPrice);
      return {
        marketName: m.marketName,
        currentPrice: Number.isFinite(currentPrice) ? currentPrice : null,
        minPrice: Number.isFinite(minPrice) ? minPrice : null,
        maxPrice: Number.isFinite(maxPrice) ? maxPrice : null,
      };
    })
    .filter(
      (r) =>
        r.currentPrice != null || r.minPrice != null || r.maxPrice != null
    );

  if (rows.length < 2) {
    return (
      <EmptyState
        icon={BarChart3}
        title="Not enough markets to compare"
        description="At least two mandis with price data are needed to compare current, minimum, and maximum prices."
        className="!py-8"
      />
    );
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-ink">Mandi Price Comparison</h3>
          <p className="text-xs text-ink-muted mt-0.5">
            Current modal, min, and max prices (₹ / {unit}) across markets
          </p>
        </div>
        <span className="text-[11px] uppercase tracking-wider text-ink-muted">
          {rows.length} Markets
        </span>
      </div>

      <div className="h-[280px] sm:h-[320px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid
              stroke="var(--mw-chart-grid)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="marketName"
              stroke="var(--mw-chart-axis)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="var(--mw-chart-axis)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={58}
              domain={['auto', 'auto']}
              tickFormatter={(val) => formatINR(val)}
            />
            <Tooltip content={<CompareTooltip unit={unit} />} />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              formatter={(value) => <span className="text-ink-secondary">{value}</span>}
              onMouseEnter={(o) => setHoveredKey(o.dataKey)}
              onMouseLeave={() => setHoveredKey(null)}
            />
            <Bar
              dataKey="minPrice"
              name="Min Price"
              fill="var(--mw-chart-axis)"
              fillOpacity={hoveredKey && hoveredKey !== 'minPrice' ? 0.35 : 1}
              radius={[4, 4, 0, 0]}
              isAnimationActive={!prefersReduced}
              animationBegin={0}
              animationDuration={550}
              onMouseEnter={() => setHoveredKey('minPrice')}
              onMouseLeave={() => setHoveredKey(null)}
            />
            <Bar
              dataKey="currentPrice"
              name="Current Price"
              fill="var(--mw-accent)"
              fillOpacity={hoveredKey && hoveredKey !== 'currentPrice' ? 0.35 : 1}
              radius={[4, 4, 0, 0]}
              isAnimationActive={!prefersReduced}
              animationBegin={100}
              animationDuration={550}
              onMouseEnter={() => setHoveredKey('currentPrice')}
              onMouseLeave={() => setHoveredKey(null)}
            />
            <Bar
              dataKey="maxPrice"
              name="Max Price"
              fill="var(--secondary)"
              fillOpacity={hoveredKey && hoveredKey !== 'maxPrice' ? 0.35 : 1}
              radius={[4, 4, 0, 0]}
              isAnimationActive={!prefersReduced}
              animationBegin={200}
              animationDuration={550}
              onMouseEnter={() => setHoveredKey('maxPrice')}
              onMouseLeave={() => setHoveredKey(null)}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
