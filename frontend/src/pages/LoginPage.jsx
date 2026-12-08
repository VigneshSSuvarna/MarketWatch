import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, Mail, ShieldCheck, User } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { Button, Card, Input, PasswordInput, useToast } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { SPRINGS, errorShake } from '../lib/motion';

const DASHBOARD_OPTIONS = [
  {
    value: 'user',
    label: 'User Dashboard',
    icon: User,
    redirectTo: '/',
  },
  {
    value: 'admin',
    label: 'Admin Dashboard',
    icon: ShieldCheck,
    redirectTo: '/admin/dashboard', // Match the route for AdminDashboardPage in App.jsx
  },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, logout } = useAuth();
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();

  const [selectedDashboard, setSelectedDashboard] = useState('user');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const isAdminPortal = selectedDashboard === 'admin';

  const validate = () => {
    const errs = {};
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      errs.email = 'Enter a valid email address.';
    }
    if (!password) {
      errs.password = 'Password is required.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setShakeKey((k) => k + 1);
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      // Adjust arguments if your AuthContext.login expects (email, password) instead of an object
      const res = await login({ email: email.trim(), password });
      const loggedInUser = res?.user || res;

      if (isAdminPortal) {
        if (loggedInUser?.role !== 'admin') {
          logout?.();
          setError('This account does not have admin access. Switch to User Dashboard to sign in.');
          setShakeKey((k) => k + 1);
          return;
        }
        toast({ message: 'Signed in to Admin Dashboard', tone: 'success' });
        navigate('/admin/dashboard', { replace: true });
        return;
      }

      toast({ message: 'Signed in successfully', tone: 'success' });
      const from = location.state?.from?.pathname;
      const target = from && !from.startsWith('/admin') ? from : '/';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.');
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={isAdminPortal ? 'Admin Sign In' : 'Welcome back'}
      subtitle={
        isAdminPortal
          ? 'Sign in to manage users, live feeds, and mandi datasets.'
          : 'Sign in to track daily mandi prices and ML forecasts.'
      }
    >
      <Card padding="p-6 sm:p-7" className="text-left">
        {/* User / Admin Dashboard Switcher */}
        <div className="mb-5 space-y-1.5">
          <span className="block text-xs font-medium uppercase tracking-wide text-ink-muted">
            Select Dashboard
          </span>
          <div
            role="tablist"
            aria-label="Select login dashboard"
            className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface-subtle p-1"
          >
            {DASHBOARD_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = selectedDashboard === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedDashboard(opt.value);
                    setError('');
                  }}
                  className={`relative min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                    active ? 'text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="login-dashboard-pill"
                      transition={prefersReduced ? { duration: 0 } : SPRINGS.snappy}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-surface border border-line shadow-sm"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <Icon
                      className={`w-3.5 h-3.5 ${active ? 'text-accent' : ''}`}
                      aria-hidden="true"
                    />
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <motion.div
            key={`err-${shakeKey}`}
            animate={prefersReduced ? undefined : errorShake}
            role="alert"
            className="mb-5 rounded-xl border border-down/30 bg-down-soft px-3.5 py-2.5 text-xs text-down flex items-center gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </motion.div>
        )}

        <motion.form
          key={shakeKey > 0 && Object.keys(fieldErrors).length > 0 ? `shake-${shakeKey}` : 'form'}
          animate={
            shakeKey > 0 && Object.keys(fieldErrors).length > 0 && !prefersReduced
              ? errorShake
              : undefined
          }
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4"
        >
          <Input
            label="Email"
            type="email"
            icon={Mail}
            autoComplete="email"
            required
            placeholder={isAdminPortal ? 'admin@example.com' : 'you@example.com'}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
            }}
            error={fieldErrors.email}
          />

          <div className="space-y-1.5">
            <PasswordInput
              label="Password"
              autoComplete="current-password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
              }}
              error={fieldErrors.password}
            />
            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs text-accent hover:underline">
                Forgot password?
              </Link>
            </div>
          </div>

          <Button type="submit" loading={submitting} size="lg" className="w-full">
            {submitting
              ? 'Signing in...'
              : isAdminPortal
                ? 'Sign In to Admin Dashboard'
                : 'Sign In to User Dashboard'}
          </Button>
        </motion.form>

        {!isAdminPortal && (
          <p className="mt-5 text-xs text-ink-muted text-center">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-accent font-medium hover:underline">
              Create an account
            </Link>
          </p>
        )}
      </Card>
    </AuthShell>
  );
}