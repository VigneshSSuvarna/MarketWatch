import { Navigate, useLocation } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Skeleton } from './ui';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, token, loading, authError, manualLogout, retryLoadUser, logout } = useAuth();
  const location = useLocation();
  const hasStoredToken = Boolean(token && localStorage.getItem('token'));

  if (!hasStoredToken) {
    return (
      <Navigate
        to="/login"
        state={manualLogout ? null : { from: location }}
        replace
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-dvh bg-bg flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-3 text-center">
          <Skeleton className="h-8 w-40 mx-auto" />
          <Skeleton className="h-4 w-56 mx-auto" />
        </div>
      </div>
    );
  }

  if (authError && !user) {
    return (
      <div className="min-h-dvh bg-bg flex items-center justify-center p-6">
        <Card className="w-full max-w-md space-y-4 text-center">
          <div className="w-10 h-10 rounded-[4px] bg-warn-soft border border-warn/30 text-warn flex items-center justify-center mx-auto">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-base font-semibold text-ink">Unable to verify session</h1>
            <p className="text-xs text-ink-muted">{authError}</p>
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <Button variant="primary" size="sm" onClick={retryLoadUser}>
              Retry
            </Button>
            <Button variant="secondary" size="sm" onClick={() => logout({ manual: true })}>
              Sign out
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        state={manualLogout ? null : { from: location }}
        replace
      />
    );
  }

  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
