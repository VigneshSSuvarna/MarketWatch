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
import { MagneticLink } from '../components/landing/MotionPrimitives';
import '../components/landing/landing-motion.css';

const FLOATING_TAGS = [
  { label: 'Bangalore · ₹32/kg', top: '24%', right: '8%', depth: 18 },
  { label: 'Hyderabad · ▲ 3.2%', top: '68%', right: '11%', depth: 26 },
  { label: '7d Band · 90% CI', top: '34%', right: '34%', depth: 12 },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const [activeShape, setActiveShape] = useState(SHAPES[0]);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const lastScrollY = useRef(0);
  const heroTagsRef = useRef([]);
  const heroGlowRef = useRef(null);
  const heroCanvasWrapRef = useRef(null);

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
      if (heroGlowRef.current) {
        heroGlowRef.current.style.transform = `translate3d(${(nx * 12).toFixed(1)}px, ${(ny * 9).toFixed(1)}px, 0)`;
      }
      if (heroCanvasWrapRef.current) {
        heroCanvasWrapRef.current.style.transform = `translate3d(${(nx * 10).toFixed(1)}px, ${(ny * 8).toFixed(1)}px, 0)`;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  return (
    <div className="landing-theme relative min-h-dvh w-full bg-bg text-ink theme-transition flex flex-col selection:bg-accent/25">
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
        <div
          className={`transition-colors duration-200 border-b ${
            scrolled
              ? 'bg-bg/85 backdrop-blur-lg border-line shadow-sm'
              : 'bg-bg/60 backdrop-blur-md border-line/50'
          }`}
        >
          <div className="mw-load-stagger max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 h-16 sm:h-20 flex items-center justify-between gap-4">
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
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className="w-9 h-9 rounded-full border border-line bg-surface/75 backdrop-blur-md hover:bg-surface-elevated text-ink-secondary hover:text-ink active:scale-95 flex items-center justify-center transition-all cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <MagneticLink
                to="/register"
                className="mw-pill-btn inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-surface/85 backdrop-blur-md border border-line-strong hover:border-accent/60 hover:bg-surface-elevated text-ink text-xs sm:text-sm font-medium"
              >
                <span>Get Started</span>
                <ArrowRight className="mw-pill-arrow w-3.5 h-3.5 text-accent" aria-hidden="true" />
              </MagneticLink>
            </div>
          </div>
        </div>
      </header>

      {/* Approved Hero Section */}
      <section className="relative min-h-dvh w-full overflow-hidden flex flex-col justify-between pt-20">
        <div
          ref={heroCanvasWrapRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-transform duration-200 ease-out"
        >
          <div className="mw-hero-float absolute inset-0">
            <ParticleMorphCanvas onActiveShapeChange={setActiveShape} />
          </div>
        </div>

        {/* Slowly drifting warm gradient blob behind the hero */}
        <div
          aria-hidden="true"
          className="mw-landing-blob pointer-events-none absolute -top-24 right-[-10%] w-[52vmax] h-[52vmax] rounded-full blur-3xl opacity-55"
          style={{
            background: isDark
              ? 'radial-gradient(circle, rgba(255, 122, 77, 0.14) 0%, rgba(247, 178, 103, 0.08) 45%, transparent 72%)'
              : 'radial-gradient(circle, rgba(228, 87, 46, 0.13) 0%, rgba(244, 162, 89, 0.1) 45%, transparent 72%)',
          }}
        />

        {/* Soft radial glow behind the right-side shape area with mouse parallax */}
        <div
          ref={heroGlowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-transform duration-200 ease-out"
          style={{
            background: isDark
              ? 'radial-gradient(circle 44vmax at 74% 50%, rgba(255, 122, 77, 0.16), rgba(142, 146, 255, 0.06) 45%, transparent 70%)'
              : 'radial-gradient(circle 44vmax at 74% 50%, rgba(228, 87, 46, 0.13), rgba(43, 45, 110, 0.06) 45%, transparent 70%)',
          }}
        />

        {/* Left-to-right gradient scrim for text readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden md:block"
          style={{
            background:
              'linear-gradient(90deg, var(--mw-bg) 0%, color-mix(in srgb, var(--mw-bg) 90%, transparent) 38%, color-mix(in srgb, var(--mw-bg) 45%, transparent) 54%, transparent 68%)',
          }}
        />

        {/* Soft vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 90% 85% at 50% 50%, transparent 55%, rgba(12, 9, 8, 0.6) 100%)'
              : 'radial-gradient(ellipse 90% 85% at 50% 50%, transparent 60%, rgba(31, 26, 23, 0.06) 100%)',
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
              className="absolute rounded-full border border-line bg-surface/75 backdrop-blur-md px-3 py-1 text-[11px] font-mono text-ink-secondary shadow-card transition-transform duration-150 ease-out"
            >
              {tag.label}
            </div>
          ))}
        </div>

        {/* Main Hero Content */}
        <div className="relative z-10 flex-1 flex items-center">
          <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16">
            <Stagger className="max-w-2xl md:max-w-[52%] space-y-6 text-left" stagger={0.08}>
              <Reveal delay={0.08}>
                <h1
                  className="mw-load-stagger font-sans font-medium tracking-[-0.03em] leading-[1.03]"
                  style={{ fontSize: 'clamp(2.5rem, 6vw, 5.75rem)', '--stagger-delay': '80ms' }}
                >
                  <span className="block text-ink">Track Every Mandi.</span>
                  <span className="block text-[var(--mw-accent-hover)]">Predict Every Price.</span>
                </h1>
              </Reveal>

              <Reveal delay={0.16}>
                <p
                  className="mw-load-stagger text-base sm:text-lg text-ink-muted max-w-lg leading-relaxed"
                  style={{ '--stagger-delay': '160ms' }}
                >
                  Live mandi prices, price alerts and ML-powered 7/14-day forecasts for the
                  vegetables you buy and sell.
                </p>
              </Reveal>

              <Reveal delay={0.24}>
                <div
                  className="mw-load-stagger flex flex-wrap items-center gap-3.5 pt-2"
                  style={{ '--stagger-delay': '240ms' }}
                >
                  <MagneticLink
                    to="/register"
                    className="mw-pill-btn inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-full bg-accent text-accent-fg hover:bg-accent-hover text-sm font-medium shadow-sm"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="mw-pill-arrow w-4 h-4" aria-hidden="true" />
                  </MagneticLink>

                  <MagneticLink
                    to="/login"
                    className="inline-flex items-center justify-center min-h-[46px] px-6 py-2.5 rounded-full border border-line-strong bg-surface/60 backdrop-blur-sm text-ink hover:bg-surface-elevated text-sm font-medium"
                  >
                    Sign in
                  </MagneticLink>
                </div>
              </Reveal>
            </Stagger>
          </div>
        </div>

        {/* Bottom caption strip + cross-fading active vegetable sample chip */}
        <div className="relative z-10 w-full">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-7 pt-2 flex flex-wrap items-center justify-between gap-4">
            <Reveal delay={0.32}>
              <p
                className="mw-load-stagger text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted/90"
                style={{ '--stagger-delay': '320ms' }}
              >
                LIVE MANDI PRICES · ML FORECASTS · PRICE ALERTS
              </p>
            </Reveal>

            <div
              key={activeShape.id}
              className="inline-flex items-center gap-2.5 rounded-full border border-line bg-surface/80 backdrop-blur-md px-3.5 py-1.5 text-xs font-mono tabular-nums animate-page-in"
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
        <FaqAndCtaSection showFaq={false} />
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-10 border-t border-line bg-surface-subtle/60 py-7">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 text-xs font-mono text-ink-muted">
          © 2026 Vignesh Suvarna
        </div>
      </footer>
    </div>
  );
}
