import { Minus, TrendingDown, TrendingUp, AlertTriangle } from 'lucide-react';

const TONES = {
  up: 'bg-up-soft text-up border-up/30',
  down: 'bg-down-soft text-down border-down/30',
  flat: 'bg-surface-elevated text-ink-muted border-line',
  warning: 'bg-warn-soft text-warn border-warn/30',
  accent: 'bg-accent-soft text-accent border-line-strong',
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
  const Icon = showIcon ? ICONS[tone] : null;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border text-xs font-medium leading-tight tabular-nums ${TONES[tone] || TONES.neutral} ${className}`}
    >
      {Icon && <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}
