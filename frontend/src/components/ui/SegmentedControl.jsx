import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SPRINGS } from '../../lib/motion';

export default function SegmentedControl({
  options = [],
  value,
  onChange,
  ariaLabel = 'Options',
  size = 'md',
  className = '',
}) {
  const prefersReduced = useReducedMotion();
  const groupId = useId();

  const handleKeyDown = (e, index) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (index + dir + options.length) % options.length;
    onChange(options[nextIndex].value);
  };

  const sizeClass =
    size === 'sm' ? 'min-h-[34px] px-2.5 text-xs' : 'min-h-[40px] sm:min-h-[36px] px-3.5 text-xs';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center rounded-xl border border-line bg-surface-subtle p-1 gap-0.5 ${className}`}
    >
      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative ${sizeClass} rounded-lg font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              active ? 'text-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`mw-seg-${groupId}`}
                transition={prefersReduced ? { duration: 0 } : SPRINGS.snappy}
                aria-hidden="true"
                className="absolute inset-0 rounded-lg bg-surface shadow-sm border border-line"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.icon}
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
