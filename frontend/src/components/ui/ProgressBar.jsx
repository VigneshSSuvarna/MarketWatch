import { motion, useReducedMotion } from 'motion/react';
import { DURATIONS, EASINGS } from '../../lib/motion';

export default function ProgressBar({
  value = 0,
  label,
  hint,
  className = '',
}) {
  const prefersReduced = useReducedMotion();
  const pct = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || hint) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {label && <span className="font-medium text-ink-secondary">{label}</span>}
          <span className="font-mono font-semibold text-accent tabular-nums">{Math.round(pct)}%</span>
        </div>
      )}
      <div className="h-2 w-full rounded-full bg-surface-elevated overflow-hidden">
        <motion.div
          initial={prefersReduced ? false : { scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: DURATIONS.slow, ease: EASINGS.easeOut }}
          style={{ width: `${pct}%`, transformOrigin: 'left center' }}
          className="h-full rounded-full bg-accent"
        />
      </div>
      {hint && <p className="text-[11px] text-ink-muted">{hint}</p>}
    </div>
  );
}
