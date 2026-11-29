export default function Card({
  children,
  interactive = false,
  padding = 'p-4 sm:p-5',
  className = '',
  ...props
}) {
  const interactiveClasses = interactive
    ? 'transition duration-200 ease-out hover:-translate-y-0.5 hover:border-line-strong hover:shadow-elevated'
    : '';

  return (
    <div
      className={`bg-surface border border-line rounded-card shadow-card ${padding} ${interactiveClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
