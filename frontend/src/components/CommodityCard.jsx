import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { MapPin, Sprout, Trash2, Wheat } from 'lucide-react';
import { Badge, Card } from './ui';
import { PressableCard } from './motion';
import { DURATIONS, EASINGS, SPRINGS } from '../lib/motion';
import { formatDeltaPercent, formatINR, formatRelativeTime } from '../utils/formatters';

function isGrainCategory(category = '') {
  const lower = category.toLowerCase();
  return (
    lower.includes('grain') ||
    lower.includes('cereal') ||
    lower.includes('wheat') ||
    lower.includes('rice')
  );
}

export default function CommodityCard({ item, onRemove, removing = false }) {
  const prefersReduced = useReducedMotion();
  const [failedUrl, setFailedUrl] = useState('');

  const delta = Number(item.deltaPercent || 0);
  const tone = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const grain = isGrainCategory(item.category);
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

  // Flash price green/rose for 600ms if currentPrice changes after refetch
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
        padding="p-4 sm:p-5"
        className="group flex flex-col justify-between gap-4 h-full theme-transition transition-all duration-200 hover:border-accent/40 hover:shadow-elevated"
      >
        <Link to={`/commodities/${targetId}`} className="block space-y-4 flex-1 focus:outline-none">
          {/* Top row: Image/Icon + Name + Category + Delta */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              {hasImage ? (
                <img
                  src={imageUrl}
                  alt={item.name}
                  loading="lazy"
                  onError={() => setFailedUrl(imageUrl)}
                  className="w-14 h-14 rounded-xl object-cover border border-line-strong bg-surface-elevated shrink-0 transition-transform duration-200 group-hover:scale-105"
                />
              ) : (
                <span className="w-14 h-14 rounded-xl bg-accent-soft border border-accent/20 text-accent flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                  {grain ? (
                    <Wheat className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Sprout className="w-5 h-5" aria-hidden="true" />
                  )}
                </span>
              )}
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-ink truncate">{item.name}</h2>
                <p className="text-xs text-ink-muted flex items-center gap-1.5 mt-0.5 truncate">
                  <span>{item.category}</span>
                  {marketLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5 truncate">
                        <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {marketLabel}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <motion.div
              initial={prefersReduced ? false : { scale: 0.92, opacity: 0.8 }}
              animate={{ scale: [1, 1.06, 1], opacity: 1 }}
              transition={{ duration: 0.45, ease: EASINGS.easeOut }}
              className="shrink-0"
            >
              <Badge tone={tone} showIcon>
                {formatDeltaPercent(delta)}
              </Badge>
            </motion.div>
          </div>

          {/* Price row */}
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-ink-muted block">
                Modal Price {item.unit ? `/ ${item.unit}` : ''}
              </span>
              <span
                className={`text-2xl font-semibold font-mono tabular-nums tracking-tight transition-colors duration-300 ${priceFlashClass}`}
              >
                {formatINR(item.currentPrice)}
              </span>
            </div>
            {hasRange && (
              <div className="text-right text-[11px] text-ink-muted font-mono tabular-nums">
                <span>{formatINR(low)}</span>
                <span className="mx-1">–</span>
                <span>{formatINR(high)}</span>
              </div>
            )}
          </div>

          {/* Period High/Low Range Bar */}
          {hasRange && (
            <div className="space-y-1">
              <div className="relative h-1.5 w-full rounded-full bg-surface-elevated overflow-visible">
                <motion.div
                  initial={prefersReduced ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: DURATIONS.slow, ease: EASINGS.easeOut }}
                  style={{ width: `${markerPct}%`, transformOrigin: 'left center' }}
                  className="absolute inset-y-0 left-0 rounded-full bg-accent/45"
                />
                <motion.span
                  aria-hidden="true"
                  initial={prefersReduced ? false : { scale: 0 }}
                  whileInView={{ scale: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ delay: 0.15, ...SPRINGS.snappy }}
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-accent border-2 border-surface shadow-sm"
                  style={{ left: `${markerPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] uppercase tracking-wider text-ink-muted">
                <span>Period Low</span>
                <span>Period High</span>
              </div>
            </div>
          )}
        </Link>

        {/* Footer */}
        <div className="pt-3 border-t border-line flex items-center justify-between gap-2 text-[11px] text-ink-muted">
          <div className="flex items-center gap-2 min-w-0 truncate">
            {item.marketCount != null && (
              <span>
                {item.marketCount} {item.marketCount === 1 ? 'mandi' : 'mandis'}
              </span>
            )}
            {item.updatedAt && (
              <>
                {item.marketCount != null && <span aria-hidden="true">·</span>}
                <span>Updated {formatRelativeTime(item.updatedAt)}</span>
              </>
            )}
          </div>

          {onRemove && (
            <button
              type="button"
              disabled={removing || !targetId}
              onClick={handleRemoveClick}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-ink-muted hover:text-down hover:bg-down-soft transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              {removing ? 'Removing...' : 'Remove'}
            </button>
          )}
        </div>
      </Card>
    </PressableCard>
  );
}
