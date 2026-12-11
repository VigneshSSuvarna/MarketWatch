import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import ParticleMorphCanvas from '../hero/ParticleMorphCanvas';
import ScrollRevealHeading from './ScrollRevealHeading';
import { ScrollReveal } from './MotionPrimitives';

const FAQS = [
  {
    q: 'Where does the mandi price data come from?',
    a: 'MarketWatch ingests AGMARKNET-style daily wholesale reports and admin CSV batches with automated validation and daily deduplication. <!-- TODO: note live scheduled AGMARKNET feed status when automated ingestion is enabled -->',
  },
  {
    q: 'How are the 7 and 14-day forecasts made?',
    a: 'Each commodity-and-market pair uses a trained scikit-learn RandomForest regressor rolled forward day by day with a 90% prediction interval. If no trained model exists for a pair yet, the service falls back to a moving-average and seasonal-lag blend.',
  },
  {
    q: 'How accurate are the forecasts?',
    a: 'Every forecast surfaces holdout MAE and RMSE alongside the 90% confidence band so you can judge uncertainty directly. Forecasts are statistical estimates based on historical prices and are not guaranteed market outcomes.',
  },
  {
    q: 'How do price alerts work?',
    a: 'You set above or below target prices per commodity and mandi. Alerts are evaluated against newly fetched prices and via a 15-minute background evaluator, delivering in-app notifications and optional SMTP email.',
  },
  {
    q: 'Is MarketWatch free to use?',
    a: 'MarketWatch is an open-source workspace you can self-host with Node.js, MongoDB, and FastAPI. <!-- TODO: confirm public hosted tier or pricing if deployed as a managed service -->',
  },
];

export default function FaqAndCtaSection({ showFaq = true }) {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <>
      {/* FAQ Accordion */}
      {showFaq && (
        <section id="faq" className="relative py-20 sm:py-28 border-b border-line">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
            <div className="space-y-4">
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent">
                07 · Questions
              </p>
              <ScrollRevealHeading
                primary="Clear answers,"
                accent="no guesswork."
                className="text-3xl sm:text-5xl text-ink"
              />
            </div>

            <div className="divide-y divide-line border-y border-line">
              {FAQS.map((item, idx) => {
                const isOpen = openIdx === idx;
                const panelId = `faq-panel-${idx}`;
                const btnId = `faq-btn-${idx}`;
                const cleanAnswer = item.a.replace(/<!--[\s\S]*?-->/g, '').trim();

                return (
                  <div key={item.q} className="py-1">
                    <button
                      id={btnId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <span className="text-base sm:text-lg font-medium text-ink group-hover:text-accent transition-colors">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-ink-muted shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-accent' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={btnId}
                      hidden={!isOpen}
                      className="pb-5 pr-8 text-sm sm:text-base text-ink-muted leading-relaxed"
                    >
                      {cleanAnswer}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Closing CTA with calm compact point cloud */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <ScrollReveal className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
          <div className="md:col-span-7 space-y-6 relative z-10">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-accent">
              Ready when you are
            </p>
            <ScrollRevealHeading
              primary="Start tracking your"
              accent="mandis today."
              className="text-3xl sm:text-5xl text-ink"
            />
            <p className="text-sm sm:text-base text-ink-muted max-w-lg leading-relaxed">
              Sign in to your workspace account to explore live mandi dashboards, ML forecast bands,
              and automated price alerts.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/login"
                state={{ fromLanding: true }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-[4px] bg-accent text-accent-fg hover:bg-accent-hover text-sm font-medium transition-colors"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <Link
                to="/register"
                state={{ fromLanding: true }}
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-[4px] border border-line bg-surface text-ink hover:bg-surface-elevated hover:border-line-strong text-sm font-medium transition-colors"
              >
                Create account
              </Link>
            </div>
          </div>

          <div className="md:col-span-5 relative h-56 sm:h-64">
            <ParticleMorphCanvas compact />
          </div>
        </ScrollReveal>
      </section>
    </>
  );
}