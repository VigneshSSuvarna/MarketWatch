function getInitials(name) {
  if (!name) return 'MW';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const SIZES = {
  sm: 'w-7 h-7 text-[11px] rounded-lg',
  md: 'w-10 h-10 text-sm rounded-xl',
  lg: 'w-14 h-14 text-lg rounded-2xl',
  xl: 'w-16 h-16 text-xl rounded-2xl',
};

const NEUTRAL_DEFAULT = '#52525b';

export default function Avatar({
  name = '',
  src = '',
  color = '',
  fallbackColor = 'currentColor',
  size = 'md',
  className = '',
}) {
  const sizeClass = SIZES[size] || SIZES.md;

  if (src) {
    return (
      <img
        src={src}
        alt={name ? `${name} avatar` : 'User avatar'}
        className={`${sizeClass} object-cover border border-line-strong shrink-0 ${className}`}
      />
    );
  }

  const resolvedColor = String(color || '').trim() || fallbackColor;

  return (
    <span
      aria-label={name ? `${name} initials` : 'User initials'}
      style={{
        backgroundColor: `${resolvedColor}18`,
        borderColor: `${resolvedColor}40`,
        color: resolvedColor,
      }}
      className={`${sizeClass} border font-semibold inline-flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
  