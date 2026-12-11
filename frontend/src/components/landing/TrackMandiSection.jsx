import { useEffect, useRef, useState } from 'react';
import ScrollRevealHeading from './ScrollRevealHeading';
import { ScrollReveal, SpotlightCard } from './MotionPrimitives';

// Approximate dot-matrix silhouette of India (normalized 0..100 x, 0..110 y)
const INDIA_DOT_ROWS = [
  { y: 10, xs: [42, 46, 50] },
  { y: 16, xs: [38, 42, 46, 50, 54] },
  { y: 22, xs: [34, 38, 42, 46, 50, 54, 58] },
  { y: 28, xs: [28, 32, 36, 40, 44, 48, 52, 56, 60, 68, 72] },
  { y: 34, xs: [22, 26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70, 74, 78] },
  { y: 40, xs: [18, 22, 26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 72, 76] },
  { y: 46, xs: [16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64] },
  { y: 52, xs: [22, 26, 30, 34, 38, 42, 46, 50, 54, 58, 62] },
  { y: 58, xs: [26, 30, 34, 38, 42, 46, 50, 54, 58] },
  { y: 64, xs: [28, 32, 36, 40, 44, 48, 52, 56] },
  { y: 70, xs: [30, 34, 38, 42, 46, 50, 54] },
  { y: 76, xs: [33, 37, 41, 45, 49, 52] },
  { y: 82, xs: [36, 40, 44, 48, 50] },
  { y: 88, xs: [39, 43, 47] },
  { y: 94, xs: [42, 45] },
];

const MANDIS = [
  { id: 'hyderabad', name: 'Hyderabad', x: 46, y: 62, commodity: 'Chilli', price: '₹62/kg', delta: '+2.1%', up: true },
  { id: 'bangalore', name: 'Bangalore', x: 39, y: 76, commodity: 'Tomato', price: '₹32/kg', delta: '+2.4%', up: true },
  { id: 'mysore', name: 'Mysore', x: 35, y: 80, commodity: 'Cabbage', price: '₹19/kg', delta: '-0.9%', up: false },
  { id: 'chennai', name: 'Chennai', x: 50, y: 78, commodity: 'Brinjal', price: '₹36/kg', delta: '+4.0%', up: true },
];

export default function TrackMandiSection() {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [activeMandi, setActiveMandi] = useState(MANDIS[1]); // Bangalore default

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
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView]);

  return (
    <section
      id="track"
      ref={sectionRef}
      className="relative py-20 sm:py-28"
    >
      <ScrollReveal divider className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-5 space-y-5">
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent">
            01 · Track Mandis
          </p>
          <ScrollRevealHeading
            primary="Every wholesale hub,"
            accent="mapped in motion."
            className="text-3xl sm:text-5xl text-ink"
          />
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
            Compare modal, minimum, and maximum rates across regional mandis in a single view.
            Hover or focus any pulsing node to inspect a sample market snapshot.
          </p>

          {/* Active Mandi Sample Card */}
          <SpotlightCard className="rounded-panel border border-line bg-surface/85 backdrop-blur-sm p-4 shadow-card space-y-2 max-w-sm">
            <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted">
              <span className="uppercase tracking-wider">{activeMandi.name}</span>
              <span className="px-2 py-0.5 rounded-full border border-line bg-surface-subtle text-[10px]">
                Sample data
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-base font-medium text-ink">{activeMandi.commodity}</span>
              <div className="flex items-baseline gap-2 font-mono tabular-nums">
                <span className="text-lg font-semibold text-ink">{activeMandi.price}</span>
                <span className={`text-xs ${activeMandi.up ? 'text-up' : 'text-down'}`}>
                  {activeMandi.up ? '▲' : '▼'} {activeMandi.delta.replace(/^[+-]/, '')}
                </span>
              </div>
            </div>
          </SpotlightCard>
        </div>

        {/* Dot-matrix India map */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="relative w-full max-w-md aspect-[10/11] rounded-panel border border-line bg-surface/40 p-6 flex items-center justify-center">
            <svg
              viewBox="0 0 100 108"
              className="w-full h-full overflow-visible"
              role="img"
              aria-label="Dot-matrix map of Chennai, Bangalore, Mysore, and Hyderabad mandi hubs"
            >
              {/* Base grid dots */}
              {INDIA_DOT_ROWS.map((row, rIdx) =>
                row.xs.map((x, cIdx) => (
                  <circle
                    key={`d-${row.y}-${x}`}
                    cx={x}
                    cy={row.y}
                    r="0.85"
                    className="fill-ink-muted/35 transition-opacity duration-500"
                    style={{
                      opacity: inView ? 1 : 0.12,
                      transitionDelay: `${(rIdx * 3 + cIdx) * 14}ms`,
                    }}
                  />
                ))
              )}

              {/* Pulsing Mandi Nodes */}
              {MANDIS.map((m, idx) => {
                const isSelected = activeMandi.id === m.id;
                return (
                  <g
                    key={m.id}
                    className="cursor-pointer focus:outline-none"
                    tabIndex={0}
                    role="button"
                    aria-label={`${m.name}: ${m.commodity} ${m.price} (Sample data)`}
                    onMouseEnter={() => setActiveMandi(m)}
                    onFocus={() => setActiveMandi(m)}
                    onClick={() => setActiveMandi(m)}
                  >
                    <circle
                      cx={m.x}
                      cy={m.y}
                      r={isSelected ? '5' : '3.6'}
                      className="fill-accent/20 motion-safe:animate-ping"
                      style={{
                        animationDuration: `${2.4 + (idx % 3) * 0.5}s`,
                        transformOrigin: `${m.x}px ${m.y}px`,
                      }}
                    />
                    <circle
                      cx={m.x}
                      cy={m.y}
                      r={isSelected ? '2.2' : '1.6'}
                      className={isSelected ? 'fill-[var(--mw-accent-hover)]' : 'fill-accent'}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
