import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDate, formatINR } from '../utils/formatters';

export default function PriceChart({ history = [], forecast = [] }) {
  const historyPoints = history.map((item) => {
    const isoDate = new Date(item.date).toISOString().slice(0, 10);
    return {
      date: isoDate,
      label: formatDate(isoDate, { day: '2-digit', month: 'short' }),
      historicalPrice: Number(item.modalPrice),
      predictedPrice: null,
      baselinePrice: null,
      confidenceBand: null,
    };
  });

  // Anchor the forecast line to the last historical price for visual continuity
  const lastHist = historyPoints[historyPoints.length - 1];
  const bridgePoint =
    lastHist && forecast.length > 0
      ? [
          {
            ...lastHist,
            predictedPrice: lastHist.historicalPrice,
            baselinePrice: lastHist.historicalPrice,
            confidenceBand: [lastHist.historicalPrice, lastHist.historicalPrice],
          },
        ]
      : [];

  const forecastPoints = forecast.map((item) => ({
    date: item.date,
    label: formatDate(item.date, { day: '2-digit', month: 'short' }),
    historicalPrice: null,
    predictedPrice: Number(item.predictedPrice),
    baselinePrice: Number(item.baselinePrice),
    confidenceBand: [Number(item.lowerBound), Number(item.upperBound)],
  }));

  const chartData = [
    ...(bridgePoint.length > 0 ? historyPoints.slice(0, -1) : historyPoints),
    ...bridgePoint,
    ...forecastPoints,
  ];

  if (chartData.length === 0) {
    return (
      <div className="h-72 flex items-center justify-center text-sm text-zinc-500 border border-zinc-800 rounded-lg">
        No historical or forecast price points available for this market.
      </div>
    );
  }

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
          <XAxis dataKey="label" stroke="#a1a1aa" fontSize={12} tickLine={false} />
          <YAxis
            stroke="#a1a1aa"
            fontSize={12}
            tickLine={false}
            domain={['auto', 'auto']}
            tickFormatter={(val) => `₹${val}`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#09090b',
              borderColor: '#27272a',
              borderRadius: '8px',
              fontSize: '12px',
              color: '#f4f4f5',
            }}
            formatter={(value, name) => {
              if (Array.isArray(value)) {
                return [`${formatINR(value[0])} – ${formatINR(value[1])}`, 'Confidence Band'];
              }
              return [formatINR(value), name];
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
          <Area
            type="monotone"
            dataKey="confidenceBand"
            name="90% Confidence Range"
            fill="#10b981"
            fillOpacity={0.14}
            stroke="none"
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="historicalPrice"
            name="Historical Modal Price"
            stroke="#f4f4f5"
            strokeWidth={2}
            dot={{ r: 2.5 }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="predictedPrice"
            name="ML Forecast (RF)"
            stroke="#10b981"
            strokeWidth={2.5}
            strokeDasharray="5 4"
            dot={{ r: 3 }}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="baselinePrice"
            name="Baseline Trend"
            stroke="#71717a"
            strokeWidth={1.5}
            strokeDasharray="2 3"
            dot={false}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}