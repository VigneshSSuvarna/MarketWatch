import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LineChart, Moon, ShieldAlert, Sprout, Sun, TrendingUp } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { DURATIONS, EASINGS, SPRINGS, fadeUp, listItem } from '../lib/motion';
import { Stagger } from './motion';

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

const TICKER_ITEMS = [
  { name: 'Wheat', change: '+1.2%', up: true },
  { name: 'Tomato', change: '-3.1%', up: false },
  { name: 'Onion', change: '+2.4%', up: true },
  { name: 'Soybean', change: '+0.8%', up: true },
  { name: 'Chana', change: '-1.1%', up: false },
  { name: 'Mustard', change: '+1.7%', up: true },
];

export default function AuthShell({ title, subtitle, children }) {
  const { theme, toggleTheme } = useTheme();
  const prefersReduced = useReducedMotion();

  return (
    <div className="min-h-dvh bg-bg text-ink flex flex-col lg:grid lg:grid-cols-12 theme-transition">
      {/* Left Brand Panel */}
      <div className="lg:col-span-6 relative overflow-hidden border-b lg:border-b-0 lg:border-r border-line bg-surface-subtle px-6 py-8 sm:px-10 lg:px-14 lg:py-12 flex flex-col justify-between gap-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, var(--mw-accent-soft), transparent 55%), radial-gradient(circle at 80% 80%, var(--mw-up-soft), transparent 50%)',
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2.5 font-semibold text-ink group">
            <motion.span
              whileHover={prefersReduced ? undefined : { rotate: -8, scale: 1.08 }}
              transition={SPRINGS.snappy}
              className="w-9 h-9 rounded-xl bg-accent-soft border border-accent/30 flex items-center justify-center text-accent"
            >
              <Sprout className="w-5 h-5" aria-hidden="true" />
            </motion.span>
            <span className="text-lg tracking-tight">MarketWatch</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="lg:hidden w-10 h-10 rounded-xl border border-line bg-surface text-ink-secondary hover:text-ink flex items-center justify-center cursor-pointer overflow-hidden"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={theme}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, rotate: -45, scale: 0.7 }}
                animate={prefersReduced ? { opacity: 1 } : { opacity: 1, rotate: 0, scale: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, rotate: 45, scale: 0.7 }}
                transition={{ duration: DURATIONS.fast, ease: EASINGS.easeOut }}
                className="flex items-center justify-center"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>

        {/* Animated Price-Line SVG Illustration */}
        <div className="relative z-10 hidden sm:block space-y-3">
          <div className="rounded-panel border border-line bg-surface/85 backdrop-blur-sm p-5 shadow-card">
            <div className="flex items-center justify-between text-xs text-ink-muted mb-3">
              <span className="font-medium uppercase tracking-wider">Mandi Price Trajectory</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-accent">
                <motion.span
                  aria-hidden="true"
                  animate={
                    prefersReduced
                      ? undefined
                      : { scale: [1, 1.4, 1], opacity: [0.6, 1, 0.6] }
                  }
                  transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-1.5 h-1.5 rounded-full bg-accent inline-block"
                />
                ML Forecast Band
              </span>
            </div>
            <svg viewBox="0 0 420 120" fill="none" className="w-full h-24" aria-hidden="true">
              <defs>
                <linearGradient id="auth-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--mw-accent)" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="var(--mw-accent)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <motion.path
                d="M10 92 C 55 88, 80 68, 125 72 C 170 76, 200 44, 245 48 C 285 52, 325 24, 410 18 L 410 112 L 10 112 Z"
                fill="url(#auth-area)"
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.35, ease: EASINGS.easeOut }}
              />
              <motion.path
                d="M10 92 C 55 88, 80 68, 125 72 C 170 76, 200 44, 245 48"
                stroke="var(--mw-ink)"
                strokeWidth="2.25"
                strokeLinecap="round"
                initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6, ease: EASINGS.easeOut }}
              />
              <motion.path
                d="M245 48 C 285 52, 325 24, 410 18"
                stroke="var(--mw-accent)"
                strokeWidth="2.5"
                strokeDasharray="6 4"
                strokeLinecap="round"
                initial={prefersReduced ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.45, ease: EASINGS.easeOut }}
              />
              <motion.circle
                cx="245"
                cy="48"
                r="4"
                fill="var(--mw-accent)"
                initial={prefersReduced ? { scale: 1 } : { scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.45, ...SPRINGS.snappy }}
              />
              {!prefersReduced && (
                <motion.circle
                  cx="410"
                  cy="18"
                  r="8"
                  stroke="var(--mw-up)"
                  strokeWidth="1.5"
                  fill="none"
                  animate={{ scale: [0.8, 1.5, 0.8], opacity: [0.7, 0, 0.7] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                  style={{ transformOrigin: '410px 18px' }}
                />
              )}
              <motion.circle
                cx="410"
                cy="18"
                r="4"
                fill="var(--mw-up)"
                initial={prefersReduced ? { scale: 1 } : { scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.8, ...SPRINGS.snappy }}
              />
            </svg>
          </div>

          {/* Mandi Price Ticker Marquee */}
          <div
            aria-hidden="true"
            className="mw-marquee-wrapper overflow-hidden rounded-xl border border-line bg-surface/70 py-2"
          >
            <div className="mw-marquee-track gap-6 px-4 text-xs font-mono tabular-nums">
              {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
                <span key={`${item.name}-${idx}`} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="text-ink-secondary font-sans font-medium">{item.name}</span>
                  <span className={item.up ? 'text-up' : 'text-down'}>
                    {item.up ? '▲' : '▼'} {item.change}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Value Props */}
        <Stagger className="relative z-10 space-y-4 hidden lg:block" stagger={0.08}>
          {VALUE_PROPS.map((prop) => {
            const Icon = prop.icon;
            return (
              <motion.div
                key={prop.title}
                variants={prefersReduced ? undefined : listItem}
                className="flex items-start gap-3 group"
              >
                <motion.div
                  whileHover={prefersReduced ? undefined : { y: -2, scale: 1.05 }}
                  transition={SPRINGS.snappy}
                  className="w-8 h-8 rounded-lg bg-surface border border-line flex items-center justify-center text-accent shrink-0 mt-0.5"
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </motion.div>
                <div>
                  <h2 className="text-sm font-semibold text-ink">{prop.title}</h2>
                  <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">{prop.description}</p>
                </div>
              </motion.div>
            );
          })}
        </Stagger>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-6 flex-1 flex flex-col justify-center px-4 py-8 sm:px-10 relative">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="hidden lg:flex absolute top-6 right-6 w-9 h-9 rounded-xl border border-line bg-surface hover:bg-surface-elevated text-ink-secondary hover:text-ink items-center justify-center transition-colors cursor-pointer overflow-hidden"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={theme}
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, rotate: -45, scale: 0.7 }}
              animate={prefersReduced ? { opacity: 1 } : { opacity: 1, rotate: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, rotate: 45, scale: 0.7 }}
              transition={{ duration: DURATIONS.fast, ease: EASINGS.easeOut }}
              className="flex items-center justify-center"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </motion.span>
          </AnimatePresence>
        </button>

        <motion.div
          variants={prefersReduced ? undefined : fadeUp}
          initial="hidden"
          animate="visible"
          className="w-full max-w-md mx-auto"
        >
          <div className="mb-6 text-left">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">{title}</h1>
            {subtitle && <p className="text-sm text-ink-muted mt-1.5">{subtitle}</p>}
          </div>

          {children}
        </motion.div>
      </div>
    </div>
  );
}
