export default function StatCard({ label, value, subtext, trend = 'flat' }) {
  const trendColor =
    trend === 'up'
      ? 'text-emerald-400'
      : trend === 'down'
        ? 'text-rose-400'
        : 'text-zinc-400';

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 text-left">
      <p className="text-xs uppercase tracking-wider text-zinc-400">{label}</p>
      <p className="text-xl font-semibold text-white mt-1.5">{value}</p>
      {subtext && <p className={`text-xs mt-1 ${trendColor}`}>{subtext}</p>}
    </div>
  );
}
