import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SPRINGS } from '../../lib/motion';

export default function Tabs({ tabs = [], value, onChange, ariaLabel = 'Sections', className = '' }) {
  const prefersReduced = useReducedMotion();
  const groupId = useId();

  const handleKeyDown = (e, index) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (index + dir + tabs.length) % tabs.length;
    onChange(tabs[nextIdx].value);
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex items-center gap-1 overflow-x-auto border-b border-line pb-px ${className}`}
    >
      {tabs.map((tab, idx) => {
        const active = tab.value === value;
        const Icon = tab.icon;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 transition-colors cursor-pointer ${
              active ? 'text-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {Icon && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
            <span>{tab.label}</span>
            {tab.badge != null && (
              <span className="px-1.5 py-0.5 rounded-md bg-surface-elevated text-[11px] font-mono text-ink-secondary tabular-nums">
                {tab.badge}
              </span>
            )}
            {active && (
              <motion.span
                layoutId={`mw-tabs-${groupId}`}
                transition={prefersReduced ? { duration: 0 } : SPRINGS.snappy}
                aria-hidden="true"
                className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-accent"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
