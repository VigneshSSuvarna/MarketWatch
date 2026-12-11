import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ScrollRevealHeading from './ScrollRevealHeading';
import { ScrollReveal, SpotlightCard } from './MotionPrimitives';

const COMMODITIES = [
  { name: 'Tomato', mandi: 'Bangalore', price: '₹32/kg', delta: '+2.4%', up: true, series: [26, 27, 29, 28, 30, 31, 32] },
  { name: 'Onion', mandi: 'Hyderabad', price: '₹28/kg', delta: '+3.2%', up: true, series: [24, 24.5, 25, 26, 25.5, 27, 28] },
  { name: 'Potato', mandi: 'Mysore', price: '₹22/kg', delta: '-1.1%', up: false, series: [24, 23.8, 23.2, 23, 22.8, 22.4, 22] },
  { name: 'Brinjal', mandi: 'Chennai', price: '₹36/kg', delta: '+4.0%', up: true, series: [30, 31, 31.5, 33, 34, 35, 36] },
  { name: 'Chilli', mandi: 'Hyderabad', price: '₹64/kg', delta: '+1.8%', up: true, series: [58, 59, 61, 60, 62, 63, 64] },
  { name: 'Cabbage', mandi: 'Mysore', price: '₹19/kg', delta: '-0.9%', up: false, series: [20.5, 20.2, 20, 19.6, 19.8, 19.3, 19] },
  { name: 'Carrot', mandi: 'Bangalore', price: '₹42/kg', delta: '+1.5%', up: true, series: [38, 39, 38.5, 40, 41, 41.2, 42] },
  { name: 'Capsicum', mandi: 'Chennai', price: '₹48/kg', delta: '+2.1%', up: true, series: [43, 44, 45, 44.5, 46, 47, 48] },
];

function MiniSparkline({ series, up, active }) {
  const min = Math.min(...series);
  const max = Math.max(...series);
  const span = max - min || 1;
  const pts = series
    .map((v, i) => {
      const x = 4 + (i / (series.length - 1)) * 112;
      const y = 34 - ((v - min) / span) * 26;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox="0 0 120 40" className="w-full h-10" aria-hidden="true">
      <path
        d={pts}
        fill="none"
        stroke={up ? 'var(--mw-up)' : 'var(--mw-down)'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="100"
        strokeDasharray="100"
        strokeDashoffset={active ? 0 : 100}
        style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
      />
    </svg>
  );
}

export default function CommodityExplorerSection() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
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
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView]);

  const scrollByCard = (dir) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  return (
    <section
      id="explorer"
      ref={sectionRef}
      className="relative py-20 sm:py-28"
    >
      <ScrollReveal divider className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-4 max-w-xl">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent">
              06 · Commodity Explorer
            </p>
            <ScrollRevealHeading
              primary="Swipe through"
              accent="daily vegetable curves."
              className="text-3xl sm:text-5xl text-ink"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-ink-muted border border-line rounded-[4px] px-2.5 py-1 bg-surface mr-1">
              Sample data
            </span>
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label="Scroll commodities left"
              className="w-9 h-9 rounded-[4px] border border-line bg-surface hover:bg-surface-elevated text-ink-secondary hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label="Scroll commodities right"
              className="w-9 h-9 rounded-[4px] border border-line bg-surface hover:bg-surface-elevated text-ink-secondary hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          tabIndex={0}
          aria-label="Sample commodity price cards"
          className="mw-no-scrollbar flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 focus-visible:outline-accent"
        >
          {COMMODITIES.map((item) => (
            <SpotlightCard
              as="article"
              key={item.name}
              className="snap-start shrink-0 w-60 rounded-[6px] border border-line bg-surface p-5 space-y-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <h3 className="text-base font-medium text-ink">{item.name}</h3>
                  <p className="text-xs font-mono text-ink-muted">{item.mandi}</p>
                </div>
                <span className="text-[10px] font-mono text-ink-muted">Sample</span>
              </div>

              <MiniSparkline series={item.series} up={item.up} active={inView} />

              <div className="flex items-baseline justify-between font-mono tabular-nums pt-1">
                <span className="text-lg font-semibold text-ink">{item.price}</span>
                <span className={`text-xs ${item.up ? 'text-up' : 'text-down'}`}>
                  {item.up ? '▲ +' : '▼ -'}
                  {item.delta.replace(/^[+-]/, '')}
                </span>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
