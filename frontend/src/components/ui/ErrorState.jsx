import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import Button from './Button';
import { errorShake } from '../../lib/motion';

export default function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  className = '',
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      role="alert"
      aria-live="polite"
      animate={prefersReduced ? undefined : errorShake}
      className={`rounded-card border border-down/30 bg-down-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-down/15 text-down flex items-center justify-center shrink-0 mt-0.5">
          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          {message && <p className="text-xs text-ink-secondary mt-0.5">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="self-start sm:self-center shrink-0">
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Retry
        </Button>
      )}
    </motion.div>
  );
}
