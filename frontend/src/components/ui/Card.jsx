export default function Card({
  children,
  interactive = false,
  padding = 'p-4 sm:p-5',
  className = '',
  ...props
}) {
  const interactiveClasses = interactive
    ? 'transition-colors duration-150 hover:border-line-strong hover:bg-surface-elevated'
    : '';

  return (
    <div
      className={`bg-surface border border-line rounded-[6px] ${padding} ${interactiveClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
