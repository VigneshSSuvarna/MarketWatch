import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-accent text-accent-fg hover:bg-accent-hover shadow-sm border border-transparent font-medium',
  secondary:
    'bg-surface-elevated text-ink border border-line-strong hover:bg-surface-subtle font-medium',
  ghost:
    'bg-transparent text-ink-secondary hover:text-ink hover:bg-surface-elevated border border-transparent font-medium',
  danger:
    'bg-down-soft text-down border border-down/30 hover:bg-down/20 font-medium',
};

const SIZES = {
  sm: 'h-9 px-3 text-xs rounded-lg gap-1.5',
  md: 'min-h-[44px] sm:min-h-[38px] px-4 text-sm rounded-xl gap-2',
  lg: 'min-h-[46px] px-5 text-sm rounded-xl gap-2',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center whitespace-nowrap transition duration-150 ease-out cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
