import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { Card, Sparkline } from './ui';
import { AnimatedNumber, PressableCard } from './motion';
import { DURATIONS, EASINGS } from '../lib/motion';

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
  const prefersReduced = useReducedMotion();

  const trendColor =
    trend === 'up' ? 'text-up' : trend === 'down' ? 'text-down' : 'text-ink-muted';

  const TrendIcon =
    trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;

  const nudgeY = trend === 'up' ? 3 : trend === 'down' ? -3 : 0;

  const content = (
    <PressableCard interactive={Boolean(to)} className="h-full">
      <Card
        padding="p-4 sm:p-5"
        className={`h-full flex flex-col justify-between gap-2.5 text-left theme-transition ${
          to
            ? 'transition-all duration-200 hover:border-accent/45 hover:shadow-elevated'
            : ''
        }`}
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
            {typeof numericValue === 'number' && formatNumeric ? (
              <AnimatedNumber value={numericValue} format={formatNumeric} />
            ) : (
              value
            )}
          </p>
          {sparklineData && sparklineData.length > 1 && (
            <Sparkline data={sparklineData} trend={trend} />
          )}
        </div>

        {(deltaLabel || subtext) && (
          <div className="flex items-center gap-2 text-xs min-w-0">
            {deltaLabel && (
              <span
                className={`inline-flex items-center gap-1 font-medium font-mono tabular-nums shrink-0 ${trendColor}`}
              >
                <motion.span
                  initial={prefersReduced ? false : { y: nudgeY, opacity: 0.4 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: DURATIONS.base, ease: EASINGS.easeOut }}
                  className="inline-flex"
                >
                  <TrendIcon className="w-3 h-3" aria-hidden="true" />
                </motion.span>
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
    </PressableCard>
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
