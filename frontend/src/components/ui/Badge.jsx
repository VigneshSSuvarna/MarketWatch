import { motion, useReducedMotion } from 'motion/react';
import { Minus, TrendingDown, TrendingUp, AlertTriangle } from 'lucide-react';
import { SPRINGS } from '../../lib/motion';

const TONES = {
  up: 'bg-up-soft text-up border-up/25',
  down: 'bg-down-soft text-down border-down/25',
  flat: 'bg-surface-elevated text-ink-muted border-line',
  warning: 'bg-warn-soft text-warn border-warn/30',
  accent: 'bg-accent-soft text-accent border-accent/25',
  neutral: 'bg-surface-elevated text-ink-secondary border-line',
};

const ICONS = {
  up: TrendingUp,
  down: TrendingDown,
  flat: Minus,
  warning: AlertTriangle,
};

export default function Badge({
  tone = 'neutral',
  showIcon = false,
  className = '',
  children,
}) {
  const prefersReduced = useReducedMotion();
  const Icon = showIcon ? ICONS[tone] : null;
  const popKey = typeof children === 'string' || typeof children === 'number' ? String(children) : undefined;

  return (
    <motion.span
      key={popKey}
      initial={prefersReduced ? false : { scale: 0.94 }}
      animate={{ scale: 1 }}
      transition={SPRINGS.snappy}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-medium leading-tight tabular-nums ${TONES[tone] || TONES.neutral} ${className}`}
    >
      {Icon && <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />}
      {children}
    </motion.span>
  );
}
