import { Link } from 'react-router-dom';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import ParticleMorphCanvas from '../components/hero/ParticleMorphCanvas';
import { Reveal, Stagger } from '../components/motion';
import { useTheme } from '../context/ThemeContext';

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="relative min-h-dvh w-full overflow-hidden bg-bg text-ink theme-transition flex flex-col justify-between selection:bg-accent/30">
      {/* Particle Morph Canvas Background */}
      <ParticleMorphCanvas />

      {/* Faint teal radial glow behind the right-side shape area (centered on mobile) */}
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

      {/* Minimal Top Navbar */}
      <header className="relative z-20 w-full">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 h-20 flex items-center justify-between gap-4">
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
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-surface/80 backdrop-blur-md border border-line-strong hover:border-accent/50 hover:bg-surface-elevated text-ink text-xs sm:text-sm font-medium transition-colors"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Hero Content */}
      <main className="relative z-10 flex-1 flex items-center">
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
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-full bg-ink text-bg dark:bg-white dark:text-[#090d11] hover:opacity-90 text-sm font-medium shadow-sm transition-all"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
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
      </main>

      {/* Bottom-left tiny uppercase tag line */}
      <footer className="relative z-10 w-full">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-7 pt-2">
          <Reveal delay={0.24}>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-muted/85">
              LIVE MANDI PRICES · ML FORECASTS · PRICE ALERTS
            </p>
          </Reveal>
        </div>
      </footer>
    </div>
  );
}
