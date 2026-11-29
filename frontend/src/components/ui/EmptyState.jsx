import { Sprout } from 'lucide-react';
import Card from './Card';

export default function EmptyState({
  icon: Icon = Sprout,
  title = 'No data available',
  description,
  action,
  className = '',
}) {
  return (
    <Card className={`text-center py-12 px-6 ${className}`}>
      <div className="mx-auto w-12 h-12 rounded-2xl bg-accent-soft border border-accent/20 flex items-center justify-center text-accent mb-4">
        <Icon className="w-6 h-6" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && (
        <p className="text-sm text-ink-muted mt-1.5 max-w-md mx-auto">{description}</p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </Card>
  );
}
