import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import ParticleMorphCanvas from '../components/hero/ParticleMorphCanvas';
import { SHAPES } from '../components/hero/shapes';
import { Reveal, Stagger } from '../components/motion';
import { useTheme } from '../context/ThemeContext';
import PriceTickerStrip from '../components/landing/PriceTickerStrip';
import TrackMandiSection from '../components/landing/TrackMandiSection';
import PredictForecastSection from '../components/landing/PredictForecastSection';
import AlertDemoSection from '../components/landing/AlertDemoSection';
import HowItWorksSection from '../components/landing/HowItWorksSection';
import StatsAndPersonasSection from '../components/landing/StatsAndPersonasSection';
import CommodityExplorerSection from '../components/landing/CommodityExplorerSection';
import FaqAndCtaSection from '../components/landing/FaqAndCtaSection';

const FLOATING_TAGS = [
  { label: 'Kolar · ₹32/kg', top: '24%', right: '8%', depth: 18 },
  { label: 'Lasalgaon · ▲ 3.2%', top: '68%', right: '11%', depth: 26 },
  { label: '7d Band · 90% CI', top: '34%', right: '34%', depth: 12 },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const [activeShape, setActiveShape] = useState(SHAPES[0]);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [navHidden, setNavHidden] = useState(false);
  const lastScrollY = useRef(0);
  const heroTagsRef = useRef([]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      setScrollProgress(Math.min(1, Math.max(0, y / maxScroll)));

      if (y > 90 && y > lastScrollY.current + 6) {
        setNavHidden(true);
      } else if (y < lastScrollY.current - 6 || y <= 40) {
        setNavHidden(false);
      }
      lastScrollY.current = y;
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const onPointerMove = (e) => {
      const nx = (e.clientX / (window.innerWidth || 1) - 0.5) * 2;
      const ny = (e.clientY / (window.innerHeight || 1) - 0.5) * 2;
      heroTagsRef.current.forEach((el, idx) => {
        if (!el) return;
        const depth = FLOATING_TAGS[idx]?.depth || 16;
        el.style.transform = `translate3d(${(nx * depth).toFixed(1)}px, ${(ny * depth * 0.75).toFixed(1)}px, 0)`;
      });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  return (
    <div className="relative min-h-dvh w-full bg-bg text-ink theme-transition flex flex-col selection:bg-accent/30">
      {/* Subtle grain overlay */}
      <div
        aria-hidden="true"
        className="mw-grain-overlay pointer-events-none fixed inset-0 z-40"
      />

      {/* Thin top scroll-progress bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-0.5 z-50 bg-accent origin-left transition-transform duration-75"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />

      {/* Sticky Header (hides on scroll-down, returns on scroll-up) */}
      <header
        className={`fixed top-0 left-0 right-0 z-30 transition-transform duration-300 ${
          navHidden ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="bg-bg/75 backdrop-blur-md border-b border-line/60">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 h-16 sm:h-20 flex items-center justify-between gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-ink font-semibold tracking-tight group"
            >
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full bg-accent shadow-[0_0_12px_var(--mw-accent)] transition-transform duration-200 group-hover:scale-125"
              />
              <span className="text-base sm:text-lg font-medium tracking-tight">MarketWatch</span>
            </Link>

            <nav
              aria-label="Landing sections"
              className="hidden md:flex items-center gap-7 text-xs font-mono uppercase tracking-wider text-ink-muted"
            >
              <a href="#track" className="hover:text-ink transition-colors">
                Track
              </a>
              <a href="#predict" className="hover:text-ink transition-colors">
                Predict
              </a>
              <a href="#alerts" className="hover:text-ink transition-colors">
                Alerts
              </a>
              <a href="#faq" className="hover:text-ink transition-colors">
                FAQ
              </a>
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className="w-9 h-9 rounded-full border border-line bg-surface/60 backdrop-blur-md hover:bg-surface-elevated text-ink-secondary hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <Link
                to="/register"
                className="mw-pill-btn inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-surface/80 backdrop-blur-md border border-line-strong hover:border-accent/50 hover:bg-surface-elevated text-ink text-xs sm:text-sm font-medium transition-colors"
              >
                <span>Get Started</span>
                <ArrowRight className="mw-pill-arrow w-3.5 h-3.5 text-accent" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Approved Hero Section */}
      <section className="relative min-h-dvh w-full overflow-hidden flex flex-col justify-between pt-20">
        <ParticleMorphCanvas onActiveShapeChange={setActiveShape} />

        {/* Faint teal radial glow behind the right-side shape area */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDark
              ? 'radial-gradient(circle 46vmax at 74% 50%, rgba(20, 184, 166, 0.12), transparent 68%)'
              : 'radial-gradient(circle 46vmax at 74% 50%, rgba(13, 148, 136, 0.1), transparent 68%)',
          }}
        />

        {/* Left-to-right gradient scrim for text readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden md:block"
          style={{
            background:
              'linear-gradient(90deg, var(--mw-bg) 0%, color-mix(in srgb, var(--mw-bg) 88%, transparent) 38%, color-mix(in srgb, var(--mw-bg) 45%, transparent) 54%, transparent 68%)',
          }}
        />

        {/* Soft vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 90% 85% at 50% 50%, transparent 55%, rgba(4, 7, 10, 0.65) 100%)'
              : 'radial-gradient(ellipse 90% 85% at 50% 50%, transparent 60%, rgba(15, 23, 42, 0.06) 100%)',
          }}
        />

        {/* Floating parallax sample price tags around the point cloud (desktop) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block z-10">
          {FLOATING_TAGS.map((tag, idx) => (
            <div
              key={tag.label}
              ref={(el) => {
                heroTagsRef.current[idx] = el;
              }}
              style={{ top: tag.top, right: tag.right }}
              className="absolute rounded-full border border-line bg-surface/65 backdrop-blur-md px-3 py-1 text-[11px] font-mono text-ink-secondary shadow-card transition-transform duration-150 ease-out"
            >
              {tag.label}
            </div>
          ))}
        </div>

        {/* Main Hero Content */}
        <div className="relative z-10 flex-1 flex items-center">
          <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16">
            <Stagger className="max-w-2xl md:max-w-[52%] space-y-6 text-left" stagger={0.08}>
              <Reveal>
                <h1
                  className="font-sans font-medium tracking-[-0.03em] leading-[1.03]"
                  style={{ fontSize: 'clamp(2.5rem, 6vw, 5.75rem)' }}
                >
                  <span className="block text-ink">Track Every Mandi.</span>
                  <span className="block text-[var(--mw-accent-hover)]">Predict Every Price.</span>
                </h1>
              </Reveal>

              <Reveal delay={0.08}>
                <p className="text-base sm:text-lg text-ink-muted max-w-lg leading-relaxed">
                  Live mandi prices, price alerts and ML-powered 7/14-day forecasts for the
                  vegetables you buy and sell.
                </p>
              </Reveal>

              <Reveal delay={0.16}>
                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <Link
                    to="/register"
                    className="mw-pill-btn inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-full bg-ink text-bg dark:bg-white dark:text-[#090d11] hover:opacity-90 text-sm font-medium shadow-sm transition-all"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="mw-pill-arrow w-4 h-4" aria-hidden="true" />
                  </Link>

                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center min-h-[46px] px-6 py-2.5 rounded-full border border-line-strong bg-surface/35 backdrop-blur-sm text-ink hover:bg-surface-elevated/70 text-sm font-medium transition-colors"
                  >
                    Sign in
                  </Link>
                </div>
              </Reveal>
            </Stagger>
          </div>
        </div>

        {/* Bottom caption strip + cross-fading active vegetable sample chip */}
        <div className="relative z-10 w-full">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-7 pt-2 flex flex-wrap items-center justify-between gap-4">
            <Reveal delay={0.24}>
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted/85">
                LIVE MANDI PRICES · ML FORECASTS · PRICE ALERTS
              </p>
            </Reveal>

            <div
              key={activeShape.id}
              className="inline-flex items-center gap-2.5 rounded-full border border-line bg-surface/75 backdrop-blur-md px-3.5 py-1.5 text-xs font-mono tabular-nums animate-page-in"
            >
              <span className="text-ink font-medium">{activeShape.label}</span>
              <span className="text-ink-muted">·</span>
              <span className="text-ink">{activeShape.samplePrice}</span>
              <span className={activeShape.up ? 'text-up' : 'text-down'}>
                {activeShape.up ? '▲' : '▼'} {activeShape.sampleDelta}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-ink-muted border-l border-line pl-2">
                Sample data
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Extended Sections */}
      <main className="relative z-10 flex-1">
        <PriceTickerStrip />
        <TrackMandiSection />
        <PredictForecastSection />
        <AlertDemoSection />
        <HowItWorksSection />
        <StatsAndPersonasSection />
        <CommodityExplorerSection />
        <FaqAndCtaSection />
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 border-t border-line bg-surface-subtle/50 py-8">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-ink-muted">
          <span>MarketWatch · Agricultural Price Intelligence</span>
          <span>All landing page previews use illustrative sample data</span>
        </div>
      </footer>
    </div>
  );
}
