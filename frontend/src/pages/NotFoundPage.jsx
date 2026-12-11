import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button, Card } from '../components/ui';
import { Reveal } from '../components/motion';

export default function NotFoundPage() {
  return (
    <div className="min-h-dvh bg-bg text-ink flex items-center justify-center p-4">
      <Reveal className="w-full max-w-md">
        <Card className="text-center py-10 px-6 space-y-5">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-accent-soft border border-accent/25 text-accent flex items-center justify-center">
            <Compass className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-mono uppercase tracking-widest text-accent">404</p>
            <h1 className="text-2xl font-semibold text-ink">Page not found</h1>
            <p className="text-sm text-ink-muted">
              The mandi route you requested doesn&apos;t exist or may have moved.
            </p>
          </div>
          <div className="flex justify-center">
            <Link to="/dashboard">
              <Button variant="primary">
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </Card>
      </Reveal>
    </div>
  );
}