export default function SegmentedControl({
  options = [],
  value,
  onChange,
  ariaLabel = 'Options',
  size = 'md',
  className = '',
}) {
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
            className={`${sizeClass} rounded-lg font-medium transition duration-150 cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              active
                ? 'bg-surface text-ink shadow-sm border border-line'
                : 'text-ink-muted hover:text-ink border border-transparent'
            }`}
          >
            {opt.icon}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
