import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { MapPin, Sprout, Trash2 } from 'lucide-react';
import { Badge, Card } from './ui';
import { PressableCard } from './motion';
import { DURATIONS, EASINGS } from '../lib/motion';
import { formatDeltaPercent, formatINR, formatRelativeTime } from '../utils/formatters';

export default function CommodityCard({ item, onRemove, removing = false }) {
  const prefersReduced = useReducedMotion();
  const [failedUrl, setFailedUrl] = useState('');

  const delta = Number(item.deltaPercent || 0);
  const tone = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const imageUrl = String(item.imageUrl || '').trim();
  const hasImage = Boolean(imageUrl) && failedUrl !== imageUrl;

  const low = Number(item.periodLow);
  const high = Number(item.periodHigh);
  const current = Number(item.currentPrice);
  const hasRange =
    Number.isFinite(low) && Number.isFinite(high) && high > low && Number.isFinite(current);
  const markerPct = hasRange
    ? Math.max(0, Math.min(100, ((current - low) / (high - low)) * 100))
    : 50;

  const marketLabel = item.activeMarket || item.market || '';
  const targetId = item.commodityId || item._id;

  const prevPriceRef = useRef(current);
  const [flashTone, setFlashTone] = useState(null);

  useEffect(() => {
    if (!Number.isFinite(current) || !Number.isFinite(prevPriceRef.current)) {
      prevPriceRef.current = current;
      return;
    }
    if (current !== prevPriceRef.current) {
      const nextTone = current > prevPriceRef.current ? 'up' : 'down';
      prevPriceRef.current = current;
      const startTimer = setTimeout(() => setFlashTone(nextTone), 0);
      const endTimer = setTimeout(() => setFlashTone(null), 600);
      return () => {
        clearTimeout(startTimer);
        clearTimeout(endTimer);
      };
    }
  }, [current]);

  const priceFlashClass =
    flashTone === 'up'
      ? 'text-up'
      : flashTone === 'down'
        ? 'text-down'
        : 'text-ink group-hover:text-accent';

  const handleRemoveClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onRemove || !targetId || removing) return;
    onRemove(targetId, marketLabel);
  };

  return (
    <PressableCard interactive className="h-full">
      <Card
        padding="p-3.5 sm:p-4"
        className="group flex flex-col justify-between gap-2.5 h-full theme-transition transition-colors duration-150 hover:border-line-strong"
      >
        <Link
          to={`/commodities/${targetId}`}
          aria-label={`${item.name}${marketLabel ? ` in ${marketLabel}` : ''} — ${formatINR(item.currentPrice)} (${formatDeltaPercent(delta)})`}
          className="block space-y-2.5 flex-1 focus:outline-none"
        >
          {/* Price & Daily Change first */}
          <div className="flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <span
                className={`text-xl sm:text-2xl font-semibold font-mono tabular-nums tracking-tight transition-colors duration-200 ${priceFlashClass}`}
              >
                {formatINR(item.currentPrice)}
              </span>
              {item.unit && (
                <span className="ml-1 text-[11px] font-mono text-ink-muted">/ {item.unit}</span>
              )}
            </div>
            <div className="shrink-0">
              <Badge tone={tone} showIcon>
                {formatDeltaPercent(delta)}
              </Badge>
            </div>
          </div>

          {/* Compact Crop Identity Row */}
          <div className="flex items-center gap-2.5 min-w-0">
            {hasImage ? (
              <img
                src={imageUrl}
                alt={item.name}
                loading="lazy"
                onError={() => setFailedUrl(imageUrl)}
                className="w-9 h-9 rounded-[4px] object-cover border border-line bg-surface-elevated shrink-0"
              />
            ) : (
              <span className="w-9 h-9 rounded-[4px] bg-accent-soft border border-line text-accent flex items-center justify-center shrink-0">
                <Sprout className="w-4 h-4" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <h2
                title={item.name}
                className="text-sm font-semibold text-ink truncate"
              >
                {item.name}
              </h2>
              <p className="text-xs text-ink-muted flex items-center gap-1 truncate">
                <span className="truncate">{item.category}</span>
                {marketLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      title={marketLabel}
                      className="inline-flex items-center gap-0.5 truncate"
                    >
                      <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{marketLabel}</span>
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Period High/Low Range Bar or Explicit Empty State */}
          {hasRange ? (
            <div className="space-y-1 pt-0.5">
              <div className="flex items-center justify-between text-[11px] text-ink-muted font-mono tabular-nums">
                <span>{formatINR(low)}</span>
                <span>{formatINR(high)}</span>
              </div>
              <div className="relative h-1.5 w-full rounded-[4px] bg-surface-elevated overflow-visible">
                <motion.div
                  initial={prefersReduced ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: DURATIONS.base, ease: EASINGS.easeOut }}
                  style={{ width: `${markerPct}%`, transformOrigin: 'left center' }}
                  className="absolute inset-y-0 left-0 rounded-[4px] bg-accent/50"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-accent border border-surface"
                  style={{ left: `${markerPct}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-ink-muted pt-0.5">No range data yet</p>
          )}
        </Link>

        {/* Footer */}
        <div className="pt-2 border-t border-line flex items-center justify-between gap-2 text-[11px] text-ink-muted">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {item.marketCount != null && (
              <span>
                {item.marketCount} {item.marketCount === 1 ? 'mandi' : 'mandis'}
              </span>
            )}
            {item.updatedAt && (
              <>
                {item.marketCount != null && <span aria-hidden="true">·</span>}
                <span className="truncate">Updated {formatRelativeTime(item.updatedAt)}</span>
              </>
            )}
          </div>

          {onRemove && (
            <button
              type="button"
              disabled={removing || !targetId}
              onClick={handleRemoveClick}
              aria-label={`Remove ${item.name} from dashboard`}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] text-[11px] font-normal text-ink-muted hover:text-down hover:bg-down-soft focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" />
              {removing ? 'Removing...' : 'Remove'}
            </button>
          )}
        </div>
      </Card>
    </PressableCard>
  );
}
