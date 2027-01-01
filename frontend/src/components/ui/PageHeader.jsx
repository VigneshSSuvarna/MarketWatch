import { Reveal } from '../motion';

export default function PageHeader({
  title,
  subtitle,
  badge,
  breadcrumb,
  actions,
  meta,
}) {
  return (
    <Reveal className="space-y-3 border-b border-line pb-4">
      {breadcrumb}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink leading-tight">
              {title}
            </h1>
            {badge}
          </div>
          {subtitle && (
            <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{subtitle}</p>
          )}
          {meta}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
        )}
      </div>
    </Reveal>
  );
}
