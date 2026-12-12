import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import ParticleMorphCanvas from '../components/hero/ParticleMorphCanvas';
import { SHAPES } from '../components/hero/shapes';
import { useTheme } from '../context/ThemeContext';
import PriceTickerStrip from '../components/landing/PriceTickerStrip';
import TrackMandiSection from '../components/landing/TrackMandiSection';
import PredictForecastSection from '../components/landing/PredictForecastSection';
import AlertDemoSection from '../components/landing/AlertDemoSection';
import HowItWorksSection from '../components/landing/HowItWorksSection';
import StatsAndPersonasSection from '../components/landing/StatsAndPersonasSection';
import CommodityExplorerSection from '../components/landing/CommodityExplorerSection';
import FaqAndCtaSection from '../components/landing/FaqAndCtaSection';
import '../components/landing/landing-motion.css';

const FLOATING_TAGS = [
  { label: 'Bangalore · ₹32/kg', top: '24%', right: '8%' },
  { label: 'Hyderabad · ▲ 3.2%', top: '68%', right: '11%' },
  { label: '7d Band · 90% CI', top: '34%', right: '34%' },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const [activeShape, setActiveShape] = useState(SHAPES[0]);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    try {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`
      );
    } catch {
      // ignore history restrictions
    }

    const handlePopState = () => {
      if (window.location.pathname === '/' || window.location.pathname === '/welcome') {
        try {
          window.history.replaceState(null, '', window.location.pathname);
        } catch {
          // ignore history restrictions
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      setScrollProgress(Math.min(1, Math.max(0, y / maxScroll)));
      setScrolled(y > 24);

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

  return (
    <div className="landing-theme relative min-h-dvh w-full bg-bg text-ink theme-transition flex flex-col">
      {/* Thin top scroll-progress bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-0.5 z-50 bg-accent origin-left transition-transform duration-75"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />

      {/* Sticky Header */}
      <header
        className={`fixed top-0 left-0 right-0 z-30 transition-transform duration-200 ${
          navHidden ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div
          className={`transition-colors duration-150 border-b ${
            scrolled
              ? 'bg-bg border-line'
              : 'bg-bg border-transparent'
          }`}
        >
          <div
            className="mw-load-stagger max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 h-16 sm:h-20 flex items-center justify-between gap-4"
            style={{ '--stagger-delay': '0ms' }}
          >
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-ink font-semibold tracking-tight"
            >
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full bg-accent"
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
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className="w-9 h-9 rounded-[4px] border border-line bg-surface hover:bg-surface-elevated text-ink-secondary hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <Link
                to="/login"
                state={{ fromLanding: true }}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-[4px] bg-surface border border-line hover:bg-surface-elevated hover:border-line-strong text-ink text-xs sm:text-sm font-medium transition-colors"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Flat Paper & Ink Hero Section */}
      <section className="relative min-h-dvh w-full overflow-hidden flex flex-col justify-between pt-20">
        {/* Flat surface-2 geometric backdrop behind the particle shape */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block z-0 absolute top-1/2 left-[74%] -translate-x-1/2 -translate-y-1/2 w-[38vmax] h-[38vmax] rounded-full bg-surface-elevated border border-line"
        />

        <ParticleMorphCanvas
          className="z-[1]"
          onActiveShapeChange={setActiveShape}
        />

        {/* Static sample price tags around the point cloud (desktop) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block z-10">
          {FLOATING_TAGS.map((tag) => (
            <div
              key={tag.label}
              style={{ top: tag.top, right: tag.right }}
              className="absolute rounded-[4px] border border-line bg-surface px-3 py-1 text-[11px] font-mono text-ink-muted"
            >
              {tag.label}
            </div>
          ))}
        </div>

        {/* Main Hero Content */}
        <div className="relative z-10 flex-1 flex items-center">
          <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16">
            <div className="max-w-2xl md:max-w-[52%] space-y-6 text-left">
              <h1
                className="mw-load-stagger font-sans font-medium tracking-[-0.03em] leading-[1.03]"
                style={{ fontSize: 'clamp(2.5rem, 6vw, 5.75rem)', '--stagger-delay': '40ms' }}
              >
                <span className="block text-ink">Track Every Mandi.</span>
                <span className="block text-accent">Predict Every Price.</span>
              </h1>

              <p
                className="mw-load-stagger text-base sm:text-lg text-ink-muted max-w-lg leading-relaxed"
                style={{ '--stagger-delay': '80ms' }}
              >
                Live mandi prices, price alerts and ML-powered 7/14-day forecasts for the
                vegetables you buy and sell.
              </p>

              <div
                className="mw-load-stagger flex flex-wrap items-center gap-3.5 pt-2"
                style={{ '--stagger-delay': '120ms' }}
              >
                <Link
                  to="/login"
                  state={{ fromLanding: true }}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-[4px] bg-accent text-accent-fg hover:bg-accent-hover text-sm font-medium transition-colors"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  to="/register?from=landing"
                  state={{ fromLanding: true }}
                  className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-[4px] border border-line bg-surface text-ink hover:bg-surface-elevated hover:border-line-strong text-sm font-medium transition-colors"
                >
                  Create account
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom caption strip + cross-fading active vegetable sample chip */}
        <div className="relative z-10 w-full">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-7 pt-2 flex flex-wrap items-center justify-between gap-4">
            <p
              className="mw-load-stagger text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted"
              style={{ '--stagger-delay': '120ms' }}
            >
              LIVE MANDI PRICES · ML FORECASTS · PRICE ALERTS
            </p>

            <div
              key={activeShape.id}
              className="inline-flex items-center gap-2.5 rounded-[4px] border border-line bg-surface px-3.5 py-1.5 text-xs font-mono tabular-nums animate-page-in"
            >
              <span className="text-ink font-medium">{activeShape.label}</span>
              <span className="text-ink-muted">·</span>
              <span className="text-ink">{activeShape.samplePrice}</span>
              <span className={activeShape.up ? 'text-up' : 'text-down'}>
                {activeShape.up ? '▲ +' : '▼ -'}
                {activeShape.sampleDelta}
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
        <FaqAndCtaSection showFaq={false} />
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 border-t border-line bg-surface-subtle py-7">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 text-xs font-mono text-ink-muted">
          © 2026 Vignesh Suvarna
        </div>
      </footer>
    </div>
  );
}