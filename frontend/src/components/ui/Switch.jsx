import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SPRINGS } from '../../lib/motion';

export default function Switch({
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  id: providedId,
}) {
  const prefersReduced = useReducedMotion();
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <div className="flex items-start justify-between gap-4 py-2">
      {(label || description) && (
        <div className="min-w-0">
          {label && (
            <label htmlFor={id} className="text-sm font-medium text-ink cursor-pointer block">
              {label}
            </label>
          )}
          {description && <p className="text-xs text-ink-muted mt-0.5">{description}</p>}
        </div>
      )}

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border p-0.5 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
          checked
            ? 'bg-accent border-accent justify-end'
            : 'bg-ink/15 border-line-strong justify-start'
        }`}
      >
        <motion.span
          layout
          transition={prefersReduced ? { duration: 0 } : SPRINGS.snappy}
          className={`h-4.5 w-4.5 rounded-full block shadow-xs border ${
            checked
              ? 'bg-white border-white/80'
              : 'bg-surface border-line-strong'
          }`}
        />
      </button>
    </div>
  );
}