import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, Sparkline } from './ui';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';

function useCountUp(target, enabled) {
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    if (!enabled || typeof target !== 'number' || !Number.isFinite(target)) {
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      return;
    }

    const start = prevRef.current ?? 0;
    const startNum = typeof start === 'number' && Number.isFinite(start) ? start : 0;
    const duration = 220;
    let rafId = null;
    const t0 = performance.now();

    const step = (now) => {
      const progress = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startNum + (target - startNum) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = target;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, enabled]);

  if (!enabled || typeof target !== 'number' || !Number.isFinite(target)) {
    return target;
  }
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return reduced ? target : display;
}

export default function StatCard({
  icon: Icon,
  label,
  labelSuffix,
  value,
  numericValue,
  formatNumeric,
  subtext,
  deltaLabel,
  trend = 'flat',
  sparklineData,
  to,
}) {
  const animatedNum = useCountUp(numericValue, typeof numericValue === 'number');
  const renderedValue =
    typeof numericValue === 'number' && formatNumeric
      ? formatNumeric(animatedNum)
      : value;

  const trendColor =
    trend === 'up' ? 'text-up' : trend === 'down' ? 'text-down' : 'text-ink-muted';

  const TrendIcon =
    trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;

  const content = (
    <Card
      interactive={Boolean(to)}
      padding="p-4 sm:p-5"
      className="h-full flex flex-col justify-between gap-2.5 text-left"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted truncate">
            {label}
          </span>
          {labelSuffix}
        </div>
        {Icon && (
          <div className="w-7 h-7 rounded-lg bg-surface-elevated border border-line flex items-center justify-center text-ink-muted shrink-0">
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex items-end justify-between gap-3">
        <p className="text-xl sm:text-2xl font-semibold text-ink font-mono tabular-nums tracking-tight truncate">
          {renderedValue}
        </p>
        {sparklineData && sparklineData.length > 1 && (
          <Sparkline data={sparklineData} trend={trend} />
        )}
      </div>

      {(deltaLabel || subtext) && (
        <div className="flex items-center gap-2 text-xs min-w-0">
          {deltaLabel && (
            <span className={`inline-flex items-center gap-1 font-medium font-mono tabular-nums shrink-0 ${trendColor}`}>
              <TrendIcon className="w-3 h-3" aria-hidden="true" />
              {deltaLabel}
            </span>
          )}
          {subtext && (
            <span className={`truncate ${deltaLabel ? 'text-ink-muted' : trendColor}`}>
              {subtext}
            </span>
          )}
        </div>
      )}
    </Card>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full rounded-card focus:outline-none">
        {content}
      </Link>
    );
  }

  return content;
}
