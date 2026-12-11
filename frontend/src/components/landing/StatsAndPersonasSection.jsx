import { useEffect, useRef, useState } from 'react';
import ScrollRevealHeading from './ScrollRevealHeading';

const STATS = [
  { label: 'Sample mandi hubs', value: 4, suffix: '', note: 'Bengaluru · Chennai · Hyd · Mysuru' },
  { label: 'Core sample crops', value: 5, suffix: '+', note: 'CSV-extensible catalog' },
  { label: 'Forecast horizons', value: 14, suffix: 'd', note: '7-day & 14-day bands' },
  { label: 'Alert check cycle', value: 15, suffix: 'm', note: 'Background evaluator' },
];

const PERSONAS = [
  {
    role: 'Farmers',
    benefit: 'Time harvest dispatches around regional modal spreads and 7-day price momentum.',
    dots: [0, 1, 2],
  },
  {
    role: 'Traders & Vendors',
    benefit: 'Spot cross-mandi arbitrage and get notified the moment a crop crosses target bounds.',
    dots: [1, 2, 0],
  },
  {
    role: 'Buyers & Retailers',
    benefit: 'Plan procurement budgets and estimate household or bulk spend before rates spike.',
    dots: [2, 0, 1],
  },
];

function CountUpNumber({ target, suffix, active }) {
  const [val, setVal] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? target
      : 0
  );

  useEffect(() => {
    if (!active) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let rafId = null;
    const start = performance.now();
    const duration = 750;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [active, target]);

  return (
    <span className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-ink">
      {val}
      {suffix}
    </span>
  );
}

export default function StatsAndPersonasSection() {
  const statsRef = useRef(null);
  const [statsInView, setStatsInView] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const el = statsRef.current;
    if (!el || statsInView) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setStatsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [statsInView]);

  const handleSpotMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  return (
    <>
      {/* Animated Stats Band */}
      <section ref={statsRef} className="relative py-16 sm:py-20 border-b border-line bg-surface-subtle/40">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted">
              Platform baseline
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-ink-muted border border-line rounded-full px-2.5 py-0.5 bg-surface/60">
              Sample store &amp; docs
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-panel border border-line bg-surface/75 p-5 space-y-1.5"
              >
                <CountUpNumber target={stat.value} suffix={stat.suffix} active={statsInView} />
                <p className="text-sm font-medium text-ink">{stat.label}</p>
                <p className="text-xs font-mono text-ink-muted">{stat.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who It's For Cards */}
      <section id="who-its-for" className="relative py-20 sm:py-28 border-b border-line">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 space-y-12">
          <div className="max-w-2xl space-y-4">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent">
              05 · Built For
            </p>
            <ScrollRevealHeading
              primary="Clarity across"
              accent="every side of the mandi."
              className="text-3xl sm:text-5xl text-ink"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PERSONAS.map((persona) => (
              <div
                key={persona.role}
                onPointerMove={handleSpotMove}
                className="group relative overflow-hidden rounded-panel border border-line bg-surface/70 p-6 sm:p-7 transition-transform duration-200 hover:-translate-y-1"
                style={{
                  backgroundImage:
                    'radial-gradient(240px circle at var(--spot-x, 50%) var(--spot-y, 50%), var(--mw-accent-soft), transparent 70%)',
                }}
              >
                <div className="flex items-center justify-between mb-6">
                  <span className="text-xs font-mono uppercase tracking-wider text-accent">
                    {persona.role}
                  </span>
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    {persona.dots.map((delayStep, idx) => (
                      <span
                        key={idx}
                        className="w-1.5 h-1.5 rounded-full bg-accent/70 motion-safe:animate-pulse"
                        style={{ animationDelay: `${delayStep * 320}ms` }}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                  {persona.benefit}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
