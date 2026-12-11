import { useEffect, useRef, useState } from 'react';
import ScrollRevealHeading from './ScrollRevealHeading';
import { ScrollReveal, SpotlightCard } from './MotionPrimitives';

const STEPS = [
  {
    num: '01',
    title: 'Collect mandi data',
    description: 'Ingest daily modal, minimum, and maximum rates from regional wholesale markets.',
    glyph: 'grid',
  },
  {
    num: '02',
    title: 'Clean & normalize',
    description: 'Validate units, deduplicate daily entries, and align time-series per commodity hub.',
    glyph: 'funnel',
  },
  {
    num: '03',
    title: 'ML forecast (7 / 14d)',
    description: 'Roll forward RandomForest projections with 90% confidence bands and z-score flags.',
    glyph: 'curve',
  },
  {
    num: '04',
    title: 'Alert you',
    description: 'Evaluate above/below price thresholds and notify you in-app or by email.',
    glyph: 'bell',
  },
];

function StepDotGlyph({ type, active }) {
  const dotClass = active ? 'fill-accent' : 'fill-ink-muted/40';
  const dimClass = 'fill-ink-muted/30';

  if (type === 'grid') {
    const coords = [
      [8, 8], [16, 8], [24, 8],
      [8, 16], [16, 16], [24, 16],
      [8, 24], [16, 24], [24, 24],
    ];
    return (
      <svg viewBox="0 0 32 32" className="w-8 h-8" aria-hidden="true">
        {coords.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="1.8"
            className={idx % 2 === 0 ? dotClass : dimClass}
          />
        ))}
      </svg>
    );
  }

  if (type === 'funnel') {
    const coords = [
      [6, 8], [12, 8], [16, 8], [20, 8], [26, 8],
      [10, 14], [16, 14], [22, 14],
      [14, 20], [18, 20],
      [16, 26],
    ];
    return (
      <svg viewBox="0 0 32 32" className="w-8 h-8" aria-hidden="true">
        {coords.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="1.7"
            className={idx > 7 ? dotClass : dimClass}
          />
        ))}
      </svg>
    );
  }

  if (type === 'curve') {
    const coords = [
      [5, 24], [9, 21], [13, 22], [17, 16], [21, 13], [25, 8],
    ];
    return (
      <svg viewBox="0 0 32 32" className="w-8 h-8" aria-hidden="true">
        {coords.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={idx === coords.length - 1 ? '2.2' : '1.7'}
            className={idx >= 3 ? dotClass : dimClass}
          />
        ))}
      </svg>
    );
  }

  // bell
  const coords = [
    [16, 6],
    [12, 10], [20, 10],
    [10, 16], [22, 16],
    [8, 22], [12, 22], [16, 22], [20, 22], [24, 22],
    [16, 26],
  ];
  return (
    <svg viewBox="0 0 32 32" className="w-8 h-8" aria-hidden="true">
      {coords.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={idx === coords.length - 1 ? '2.2' : '1.6'}
          className={idx === 0 || idx === coords.length - 1 ? dotClass : dimClass}
        />
      ))}
    </svg>
  );
}

export default function HowItWorksSection() {
  const sectionRef = useRef(null);
  const [progress, setProgress] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 1
      : 0.25
  );

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const updateProgress = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const raw = (vh * 0.75 - rect.top) / Math.max(1, rect.height * 0.85);
      const clamped = Math.max(0.15, Math.min(1, raw));
      setProgress(clamped);
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    return () => window.removeEventListener('scroll', updateProgress);
  }, []);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative py-20 sm:py-28"
    >
      <ScrollReveal divider className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 space-y-12">
        <div className="max-w-2xl space-y-4">
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent">
            04 · Pipeline
          </p>
          <ScrollRevealHeading
            primary="From mandi arrival"
            accent="to timely alert."
            className="text-3xl sm:text-5xl text-ink"
          />
        </div>

        <div className="relative">
          {/* Desktop horizontal progress track */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-6 left-0 right-0 h-px bg-line"
          >
            <div
              className="h-full bg-accent transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((step, idx) => {
              const active = progress >= (idx + 0.5) / STEPS.length;
              return (
                <SpotlightCard
                  key={step.num}
                  className={`relative rounded-panel border p-5 transition-colors duration-300 ${
                    active
                      ? 'border-accent/40 bg-surface/85 shadow-card'
                      : 'border-line bg-surface/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-mono text-accent">{step.num}</span>
                    <span className="mw-icon-pop inline-flex">
                      <StepDotGlyph type={step.glyph} active={active} />
                    </span>
                  </div>
                  <h3 className="text-base font-medium text-ink">{step.title}</h3>
                  <p className="text-sm text-ink-muted mt-2 leading-relaxed">{step.description}</p>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}
