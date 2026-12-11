import { useEffect, useRef, useState } from 'react';
import ScrollRevealHeading from './ScrollRevealHeading';
import { ScrollReveal } from './MotionPrimitives';

const HISTORY_POINTS = [
  { label: 'D-14', price: 26 },
  { label: 'D-12', price: 27.5 },
  { label: 'D-10', price: 26.8 },
  { label: 'D-8', price: 28.4 },
  { label: 'D-6', price: 29.1 },
  { label: 'D-4', price: 28.7 },
  { label: 'D-2', price: 30.2 },
  { label: 'Today', price: 31.4 },
];

const FORECAST_7D = [
  { label: '+2d', price: 32.1, low: 30.8, high: 33.4 },
  { label: '+4d', price: 32.9, low: 31.0, high: 34.8 },
  { label: '+7d', price: 33.8, low: 31.2, high: 36.4 },
];

const FORECAST_14D = [
  { label: '+2d', price: 32.1, low: 30.8, high: 33.4 },
  { label: '+4d', price: 32.9, low: 31.0, high: 34.8 },
  { label: '+7d', price: 33.8, low: 31.2, high: 36.4 },
  { label: '+10d', price: 34.4, low: 30.9, high: 37.9 },
  { label: '+14d', price: 35.1, low: 30.4, high: 39.8 },
];

export default function PredictForecastSection() {
  const sectionRef = useRef(null);
  const [horizon, setHorizon] = useState(7);
  const [inView, setInView] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || inView) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView]);

  const forecast = horizon === 7 ? FORECAST_7D : FORECAST_14D;
  const allPoints = [...HISTORY_POINTS, ...forecast];

  const W = 620;
  const H = 260;
  const padL = 44;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const minP = 24;
  const maxP = 42;

  const toX = (idx) => padL + (idx / (allPoints.length - 1)) * (W - padL - padR);
  const toY = (p) => H - padB - ((p - minP) / (maxP - minP)) * (H - padT - padB);

  const historyPath = HISTORY_POINTS.map(
    (pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(pt.price).toFixed(1)}`
  ).join(' ');

  const lastHistIdx = HISTORY_POINTS.length - 1;
  const lastHistPt = HISTORY_POINTS[lastHistIdx];

  const forecastPath = [
    `M ${toX(lastHistIdx).toFixed(1)} ${toY(lastHistPt.price).toFixed(1)}`,
    ...forecast.map(
      (pt, i) => `L ${toX(lastHistIdx + 1 + i).toFixed(1)} ${toY(pt.price).toFixed(1)}`
    ),
  ].join(' ');

  const upperBand = [
    `${toX(lastHistIdx).toFixed(1)},${toY(lastHistPt.price).toFixed(1)}`,
    ...forecast.map(
      (pt, i) => `${toX(lastHistIdx + 1 + i).toFixed(1)},${toY(pt.high).toFixed(1)}`
    ),
  ];
  const lowerBand = [
    ...forecast
      .slice()
      .reverse()
      .map(
        (pt, i) =>
          `${toX(lastHistIdx + forecast.length - i).toFixed(1)},${toY(pt.low).toFixed(1)}`
      ),
  ];
  const bandPoints = [...upperBand, ...lowerBand].join(' ');

  return (
    <section
      id="predict"
      ref={sectionRef}
      className="relative py-20 sm:py-28"
    >
      <ScrollReveal divider className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Chart Visual */}
        <div className="lg:col-span-7 order-2 lg:order-1">
          <div className="rounded-panel border border-line bg-surface/75 backdrop-blur-sm p-5 sm:p-6 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-mono uppercase tracking-wider text-ink-muted">
                  Tomato · Bangalore · ₹/kg
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border border-line bg-surface-subtle text-ink-muted">
                  Sample data
                </span>
              </div>

              <div
                role="group"
                aria-label="Forecast horizon"
                className="inline-flex rounded-full border border-line bg-surface-subtle p-0.5"
              >
                {[7, 14].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setHorizon(d)}
                    aria-pressed={horizon === d}
                    className={`px-3 py-1 rounded-full text-xs font-mono transition-colors cursor-pointer ${
                      horizon === d
                        ? 'bg-accent text-accent-fg font-medium'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {d}d
                  </button>
                ))}
              </div>
            </div>

            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label={`Sample ${horizon}-day price forecast curve with 90% confidence band`}
            >
              {/* Horizontal gridlines + mono Y labels */}
              {[26, 30, 34, 38].map((val) => {
                const y = toY(val);
                return (
                  <g key={val}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={W - padR}
                      y2={y}
                      stroke="var(--mw-chart-grid)"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-ink-muted text-[10px] font-mono"
                    >
                      ₹{val}
                    </text>
                  </g>
                );
              })}

              {/* 90% Confidence band */}
              <polygon
                points={bandPoints}
                fill="var(--mw-accent)"
                className="transition-all duration-500"
                style={{ opacity: inView ? 0.14 : 0 }}
              />

              {/* Historical solid line */}
              <path
                d={historyPath}
                fill="none"
                stroke="var(--mw-chart-history)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength="100"
                strokeDasharray="100"
                strokeDashoffset={inView ? 0 : 100}
                style={{ transition: 'stroke-dashoffset 850ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              />

              {/* Forecast dashed line */}
              <path
                d={forecastPath}
                fill="none"
                stroke="var(--mw-accent-hover)"
                strokeWidth="2.5"
                strokeDasharray="6 5"
                strokeLinecap="round"
                style={{
                  opacity: inView ? 1 : 0,
                  transition: 'opacity 500ms ease 400ms',
                }}
              />

              {/* Today anchor dot */}
              <circle
                cx={toX(lastHistIdx)}
                cy={toY(lastHistPt.price)}
                r="4"
                fill="var(--mw-accent)"
              />

              {/* X-axis mono labels */}
              {allPoints.map((pt, idx) => {
                if (idx % 2 !== 0 && idx !== lastHistIdx && idx !== allPoints.length - 1) return null;
                return (
                  <text
                    key={`${pt.label}-${idx}`}
                    x={toX(idx)}
                    y={H - 8}
                    textAnchor="middle"
                    className="fill-ink-muted text-[10px] font-mono"
                  >
                    {pt.label}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Copy */}
        <div className="lg:col-span-5 order-1 lg:order-2 space-y-5">
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent">
            02 · Predict Horizons
          </p>
          <ScrollRevealHeading
            primary="See where prices bend,"
            accent="7 or 14 days out."
            className="text-3xl sm:text-5xl text-ink"
          />
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
            Each forecast pairs historical momentum with a widening 90% confidence band, so you
            see both the expected trajectory and the uncertainty range before deciding when to sell
            or stock.
          </p>
        </div>
      </ScrollReveal>
    </section>
  );
}
