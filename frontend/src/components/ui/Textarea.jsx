import { useId, useState } from 'react';

export default function Textarea({
  label,
  error,
  hint,
  maxLength,
  value = '',
  id: providedId,
  className = '',
  rows = 3,
  onFocus,
  onBlur,
  ...props
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = error ? `${id}-error` : undefined;
  const [focused, setFocused] = useState(false);

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        {label && (
          <label
            htmlFor={id}
            className={`block text-xs font-medium uppercase tracking-wide transition-colors duration-150 ${
              error ? 'text-down' : focused ? 'text-accent' : 'text-ink-muted'
            }`}
          >
            {label}
          </label>
        )}
        {maxLength != null && (
          <span className="text-[11px] font-mono text-ink-muted tabular-nums">
            {String(value).length}/{maxLength}
          </span>
        )}
      </div>

      <textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        value={value}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={errorId}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        className={`w-full bg-surface-subtle border ${
          error
            ? 'border-down focus:border-down focus:ring-3 focus:ring-down/15'
            : 'border-line-strong focus:border-accent focus:ring-3 focus:ring-accent/15'
        } rounded-xl px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted transition duration-150 focus:outline-none resize-y`}
        {...props}
      />

      {error && (
        <p id={errorId} className="text-xs text-down" role="alert">
          {error}
        </p>
      )}
      {!error && hint && <p className="text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
