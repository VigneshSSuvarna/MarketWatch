import { Link } from 'react-router-dom';
import { Bell, Lock, Sparkles } from 'lucide-react';
import { Badge, Button, Card } from '../components/ui';

export default function AlertsPage() {
  return (
    <div className="space-y-6 text-left max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-ink">
              Price Alerts
            </h1>
            <Badge tone="accent">Coming Soon</Badge>
          </div>
          <p className="text-sm text-ink-muted mt-1">
            Automated threshold notifications when mandi prices cross your target levels.
          </p>
        </div>
        <Link to="/">
          <Button variant="secondary" size="sm">
            Back to Dashboard
          </Button>
        </Link>
      </div>

      <Card className="space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-accent-soft border border-accent/25 text-accent flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ink">
              Target Price &amp; Anomaly Notifications
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">
              Soon you&apos;ll be able to set custom INR/quintal price thresholds for any watchlisted
              commodity and receive instant alerts when a mandi updates or an ML anomaly is flagged.
            </p>
          </div>
        </div>

        {/* Disabled UI Preview */}
        <div
          aria-disabled="true"
          className="rounded-xl border border-line bg-surface-subtle p-4 sm:p-5 opacity-65 select-none pointer-events-none space-y-4"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-muted">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              Rule Builder Preview
            </span>
            <Badge tone="neutral">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Preview
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-line bg-surface px-3.5 py-2.5">
              <span className="block text-[10px] uppercase tracking-wider text-ink-muted">
                Commodity
              </span>
              <span className="text-sm text-ink-secondary">Select from Watchlist</span>
            </div>
            <div className="rounded-xl border border-line bg-surface px-3.5 py-2.5">
              <span className="block text-[10px] uppercase tracking-wider text-ink-muted">
                Condition
              </span>
              <span className="text-sm text-ink-secondary">Modal price rises above</span>
            </div>
            <div className="rounded-xl border border-line bg-surface px-3.5 py-2.5">
              <span className="block text-[10px] uppercase tracking-wider text-ink-muted">
                Target (INR / qtl)
              </span>
              <span className="text-sm font-mono text-ink-secondary">₹ —</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
