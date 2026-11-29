import { Link } from 'react-router-dom';
import { LineChart, Moon, ShieldAlert, Sprout, Sun, TrendingUp } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const VALUE_PROPS = [
  {
    icon: TrendingUp,
    title: 'Live mandi benchmarks',
    description: 'Track modal, min, and max prices per quintal across Indian mandis daily.',
  },
  {
    icon: LineChart,
    title: '7 & 14-day ML forecasts',
    description: 'RandomForest price projections with 90% confidence intervals and key drivers.',
  },
  {
    icon: ShieldAlert,
    title: 'Anomaly detection',
    description: 'Spot sudden price spikes or dips with Z-score outlier flags.',
  },
];

export default function AuthShell({ title, subtitle, children }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-dvh bg-bg text-ink flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="lg:col-span-6 relative overflow-hidden border-b lg:border-b-0 lg:border-r border-line bg-surface-subtle px-6 py-8 sm:px-10 lg:px-14 lg:py-12 flex flex-col justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, var(--mw-accent-soft), transparent 55%), radial-gradient(circle at 80% 80%, var(--mw-up-soft), transparent 50%)',
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5 font-semibold text-ink">
            <span className="w-9 h-9 rounded-xl bg-accent-soft border border-accent/30 flex items-center justify-center text-accent">
              <Sprout className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="text-lg tracking-tight">MarketWatch</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="lg:hidden w-10 h-10 rounded-xl border border-line bg-surface text-ink-secondary hover:text-ink flex items-center justify-center cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* Abstract Animated Price-Line SVG Illustration */}
        <div className="relative z-10 my-8 hidden sm:block">
          <div className="rounded-panel border border-line bg-surface/80 backdrop-blur-sm p-5 shadow-card">
            <div className="flex items-center justify-between text-xs text-ink-muted mb-3">
              <span className="font-medium uppercase tracking-wider">Mandi Price Trajectory</span>
              <span className="font-mono text-accent">ML Forecast Band</span>
            </div>
            <svg
              viewBox="0 0 420 120"
              fill="none"
              className="w-full h-24"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="auth-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--mw-accent)" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="var(--mw-accent)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M10 92 C 55 88, 80 68, 125 72 C 170 76, 200 44, 245 48 C 285 52, 325 24, 410 18 L 410 112 L 10 112 Z"
                fill="url(#auth-area)"
              />
              <path
                d="M10 92 C 55 88, 80 68, 125 72 C 170 76, 200 44, 245 48"
                stroke="var(--mw-ink)"
                strokeWidth="2.25"
                strokeLinecap="round"
              />
              <path
                d="M245 48 C 285 52, 325 24, 410 18"
                stroke="var(--mw-accent)"
                strokeWidth="2.5"
                strokeDasharray="6 4"
                strokeLinecap="round"
              />
              <circle cx="245" cy="48" r="4" fill="var(--mw-accent)" />
              <circle cx="410" cy="18" r="4" fill="var(--mw-up)" />
            </svg>
          </div>
        </div>

        {/* Value Props */}
        <div className="relative z-10 space-y-4 hidden lg:block">
          {VALUE_PROPS.map((prop) => {
            const Icon = prop.icon;
            return (
              <div key={prop.title} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-surface border border-line flex items-center justify-center text-accent shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-ink">{prop.title}</h2>
                  <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">{prop.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-6 flex-1 flex flex-col justify-center px-4 py-8 sm:px-10 relative">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="hidden lg:flex absolute top-6 right-6 w-9 h-9 rounded-xl border border-line bg-surface hover:bg-surface-elevated text-ink-secondary hover:text-ink items-center justify-center transition cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <div className="w-full max-w-md mx-auto animate-page-in">
          <div className="mb-6 text-left">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">{title}</h1>
            {subtitle && <p className="text-sm text-ink-muted mt-1.5">{subtitle}</p>}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
