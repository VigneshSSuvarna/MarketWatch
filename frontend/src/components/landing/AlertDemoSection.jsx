import { useEffect, useRef, useState } from 'react';
import { BellRing } from 'lucide-react';
import ScrollRevealHeading from './ScrollRevealHeading';
import { ScrollReveal } from './MotionPrimitives';

export default function AlertDemoSection() {
  const sectionRef = useRef(null);
  const phaseRef = useRef(0.75);
  const [targetPrice, setTargetPrice] = useState(30);
  const [phase, setPhase] = useState(0.75);
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (prefersReduced) return undefined;
    const el = sectionRef.current;
    if (!el) return undefined;

    let rafId = null;
    let inView = false;
    let start = performance.now();

    const tick = (now) => {
      if (!inView || document.hidden) {
        rafId = null;
        return;
      }
      const t = ((now - start) / 1000) % 7;
      const nextPhase = t / 7;
      phaseRef.current = nextPhase;
      setPhase(nextPhase);
      rafId = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inView = Boolean(entries[0]?.isIntersecting);
        if (inView && !rafId) {
          start = performance.now() - phaseRef.current * 7000;
          rafId = requestAnimationFrame(tick);
        } else if (!inView && rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0.15 }
    );

    const onVisibility = () => {
      if (!document.hidden && inView && !rafId) {
        rafId = requestAnimationFrame(tick);
      } else if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    observer.observe(el);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [prefersReduced]);

  // Sample price oscillates smoothly between ₹24 and ₹38
  const currentPrice = prefersReduced
    ? 32
    : Math.round(24 + ((Math.sin(phase * Math.PI * 2 - Math.PI / 2) + 1) / 2) * 14);
  const triggered = currentPrice >= targetPrice;

  const toY = (p) => 110 - ((p - 22) / 20) * 86;
  const targetY = toY(targetPrice);

  // Build smooth sample wave up to current phase
  const wavePoints = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const frac = i / steps;
    const x = 14 + frac * 272;
    const p = 24 + ((Math.sin((phase + frac * 0.45) * Math.PI * 2 - Math.PI / 2) + 1) / 2) * 14;
    wavePoints.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${toY(p).toFixed(1)}`);
  }

  return (
    <section
      id="alerts"
      ref={sectionRef}
      className="relative py-20 sm:py-28"
    >
      <ScrollReveal divider className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-5 space-y-5">
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent">
            03 · Price Alerts
          </p>
          <ScrollRevealHeading
            primary="Set your target."
            accent="Catch the cross."
            className="text-3xl sm:text-5xl text-ink"
          />
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
            Drag the threshold slider below. When the sample price line crosses your target, an
            in-app alert card slides into view automatically.
          </p>

          <div className="rounded-panel border border-line bg-surface/80 p-4 space-y-3 max-w-sm">
            <div className="flex items-center justify-between text-xs font-mono">
              <label htmlFor="landing-alert-slider" className="text-ink-secondary">
                Target threshold (Tomato · Bangalore)
              </label>
              <span className="text-accent font-semibold tabular-nums">₹{targetPrice}/kg</span>
            </div>
            <input
              id="landing-alert-slider"
              type="range"
              min={25}
              max={37}
              step={1}
              value={targetPrice}
              onChange={(e) => setTargetPrice(Number(e.target.value))}
              className="w-full accent-[var(--mw-accent)] cursor-pointer"
            />
            <div className="flex items-center justify-between text-[10px] font-mono text-ink-muted">
              <span>₹25/kg</span>
              <span>Sample data</span>
              <span>₹37/kg</span>
            </div>
          </div>
        </div>

        {/* Notification Card Stack */}
        <div className="lg:col-span-7 flex justify-center">
          <div className="w-full max-w-md rounded-panel border border-line bg-surface/80 backdrop-blur-sm p-5 sm:p-6 shadow-elevated space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-ink-muted">
              <span>Live Watch · Bangalore Mandi</span>
              <span className="tabular-nums text-ink font-medium">Now: ₹{currentPrice}/kg</span>
            </div>

            <svg viewBox="0 0 300 124" className="w-full h-28" aria-hidden="true">
              {/* Target threshold dashed line */}
              <line
                x1="14"
                y1={targetY}
                x2="286"
                y2={targetY}
                stroke="var(--mw-warn)"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
              <text
                x="286"
                y={targetY - 5}
                textAnchor="end"
                className="fill-[var(--mw-warn)] text-[9px] font-mono"
              >
                Target ₹{targetPrice}
              </text>

              <path
                d={wavePoints.join(' ')}
                fill="none"
                stroke={triggered ? 'var(--mw-up)' : 'var(--mw-accent)'}
                strokeWidth="2.25"
                strokeLinecap="round"
              />
            </svg>

            {/* Sliding notification card */}
            <div
              className={`rounded-xl border px-4 py-3 transition-all duration-300 ${
                triggered
                  ? 'border-up/40 bg-up-soft opacity-100 translate-y-0'
                  : 'border-line bg-surface-subtle/60 opacity-55 translate-y-1'
              }`}
              role="status"
              aria-live="polite"
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mw-icon-pop mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    triggered ? 'bg-up/20 text-up' : 'bg-surface border border-line text-ink-muted'
                  }`}
                >
                  <BellRing className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-ink truncate">
                      {triggered
                        ? `Tomato crossed ₹${targetPrice}/kg in Bangalore`
                        : `Watching Tomato · target ₹${targetPrice}/kg`}
                    </p>
                    <span className="text-[10px] font-mono text-ink-muted shrink-0">Sample data</span>
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5 font-mono tabular-nums">
                    {triggered
                      ? `Simulated alert triggered at ₹${currentPrice}/kg`
                      : `Current sample price ₹${currentPrice}/kg`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
