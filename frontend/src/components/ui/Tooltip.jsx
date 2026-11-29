import { useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { HelpCircle } from 'lucide-react';
import { DURATIONS, EASINGS } from '../../lib/motion';

export default function Tooltip({ content, label = 'More information', children }) {
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);
  const tooltipId = useId();

  const handleEnter = () => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setOpen(true), 110);
  };

  const handleLeave = () => {
    clearTimeout(timerRef.current);
    setOpen(false);
  };

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? tooltipId : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center justify-center text-ink-muted hover:text-ink transition-colors cursor-pointer rounded-full focus:outline-none"
      >
        {children || <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.span
            id={tooltipId}
            role="tooltip"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
            transition={{ duration: DURATIONS.fast, ease: EASINGS.easeOut }}
            className="absolute z-30 bottom-full left-1/2 -translate-x-1/2 mb-2 w-60 rounded-xl border border-line-strong bg-surface-elevated px-3 py-2 text-xs text-ink-secondary shadow-elevated pointer-events-none text-left leading-relaxed"
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
