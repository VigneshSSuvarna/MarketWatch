import { HelpCircle } from 'lucide-react';
import { useId, useState } from 'react';

export default function Tooltip({ content, label = 'More information', children }) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? tooltipId : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center justify-center text-ink-muted hover:text-ink transition cursor-pointer rounded-full focus:outline-none"
      >
        {children || <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />}
      </button>
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute z-30 bottom-full left-1/2 -translate-x-1/2 mb-2 w-60 rounded-xl border border-line-strong bg-surface-elevated px-3 py-2 text-xs text-ink-secondary shadow-elevated pointer-events-none text-left leading-relaxed"
        >
          {content}
        </span>
      )}
    </span>
  );
}
