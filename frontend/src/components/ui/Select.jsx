import { ChevronDown } from 'lucide-react';
import { useId } from 'react';

export default function Select({
  label,
  id: providedId,
  className = '',
  selectClassName = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium uppercase tracking-wide text-ink-muted"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          className={`w-full appearance-none min-h-[44px] sm:min-h-[40px] bg-surface-subtle border border-line-strong hover:border-ink-muted/40 focus:border-accent rounded-xl pl-3.5 pr-9 text-sm text-ink transition duration-150 focus:outline-none cursor-pointer ${selectClassName}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="w-4 h-4 text-ink-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
