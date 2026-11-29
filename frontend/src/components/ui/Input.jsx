import { useId, useState } from 'react';

export default function Input({
  label,
  error,
  hint,
  icon: Icon,
  rightElement,
  id: providedId,
  className = '',
  inputClassName = '',
  onFocus,
  onBlur,
  ...props
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  const errorId = error ? `${id}-error` : undefined;
  const hintId = hint && !error ? `${id}-hint` : undefined;
  const [focused, setFocused] = useState(false);

  return (
    <div className={`space-y-1.5 ${className}`}>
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
      <div className="relative flex items-center">
        {Icon && (
          <Icon
            className={`w-4 h-4 absolute left-3 pointer-events-none transition-colors duration-150 ${
              error ? 'text-down' : focused ? 'text-accent' : 'text-ink-muted'
            }`}
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={errorId || hintId}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={`w-full min-h-[44px] sm:min-h-[40px] bg-surface-subtle border ${
            error
              ? 'border-down focus:border-down focus:ring-3 focus:ring-down/15'
              : 'border-line-strong focus:border-accent focus:ring-3 focus:ring-accent/15'
          } rounded-xl text-sm text-ink placeholder:text-ink-muted transition duration-150 focus:outline-none ${
            Icon ? 'pl-9' : 'pl-3.5'
          } ${rightElement ? 'pr-10' : 'pr-3.5'} ${inputClassName}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2 flex items-center">{rightElement}</div>
        )}
      </div>
      {error && (
        <p id={errorId} className="text-xs text-down" role="alert">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
