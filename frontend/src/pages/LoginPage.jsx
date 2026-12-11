import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Clock,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { Button, Card, Input, PasswordInput, useToast } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { SPRINGS, errorShake } from '../lib/motion';

const DASHBOARD_OPTIONS = [
  {
    value: 'user',
    label: 'User Dashboard',
    icon: User,
    redirectTo: '/dashboard',
  },
  {
    value: 'admin',
    label: 'Admin Dashboard',
    icon: ShieldCheck,
    redirectTo: '/admin/dashboard',
  },
];

const MAX_FAILED_ATTEMPTS = 5;
const CAPTCHA_THRESHOLD = 2;
const LOCKOUT_SECONDS = 30;
const LOCKOUT_STORAGE_KEY = 'mw_login_security_state';

function createChallenge() {
  const a = Math.floor(Math.random() * 8) + 2; // 2..9
  const b = Math.floor(Math.random() * 8) + 1; // 1..8
  return { a, b, answer: a + b };
}

function readSecurityState() {
  try {
    const raw = sessionStorage.getItem(LOCKOUT_STORAGE_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw);
    return {
      attempts: Number(parsed?.attempts) || 0,
      lockedUntil: Number(parsed?.lockedUntil) || 0,
    };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

function writeSecurityState(state) {
  try {
    sessionStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage restrictions
  }
}

function isSafeInternalPath(path) {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading: authLoading, login, logout } = useAuth();
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();

  const [selectedDashboard, setSelectedDashboard] = useState('user');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [capsLockOn, setCapsLockOn] = useState(false);

  const [securityState, setSecurityState] = useState(() => readSecurityState());
  const [secondsLeft, setSecondsLeft] = useState(() => {
    const { lockedUntil } = readSecurityState();
    return lockedUntil > Date.now() ? Math.ceil((lockedUntil - Date.now()) / 1000) : 0;
  });

  const [challenge, setChallenge] = useState(() => createChallenge());
  const [captchaInput, setCaptchaInput] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const isAdminPortal = selectedDashboard === 'admin';
  const isLockedOut = secondsLeft > 0;
  const requiresCaptcha = securityState.attempts >= CAPTCHA_THRESHOLD;

  // If already signed in, never show /login—replace history entry with dashboard
  useEffect(() => {
    if (authLoading || !user || submitting) return;
    const defaultDest = user.role === 'admin' ? '/admin/dashboard' : '/dashboard';
    navigate(defaultDest, { replace: true });
  }, [user, authLoading, submitting, navigate]);

  // Countdown timer for temporary brute-force lockout
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      const remaining = Math.ceil((securityState.lockedUntil - Date.now()) / 1000);
      if (remaining <= 0) {
        const reset = { attempts: 0, lockedUntil: 0 };
        setSecurityState(reset);
        writeSecurityState(reset);
        setSecondsLeft(0);
        setCaptchaInput('');
        setChallenge(createChallenge());
      } else {
        setSecondsLeft(remaining);
      }
    }, 500);
    return () => clearInterval(timer);
  }, [secondsLeft, securityState.lockedUntil]);

  const recordFailedAttempt = (customMessage) => {
    const nextAttempts = securityState.attempts + 1;
    if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
      const lockedUntil = Date.now() + LOCKOUT_SECONDS * 1000;
      const nextState = { attempts: nextAttempts, lockedUntil };
      setSecurityState(nextState);
      writeSecurityState(nextState);
      setSecondsLeft(LOCKOUT_SECONDS);
      setError(`Too many failed attempts. Sign-in is locked for ${LOCKOUT_SECONDS} seconds.`);
    } else {
      const nextState = { attempts: nextAttempts, lockedUntil: 0 };
      setSecurityState(nextState);
      writeSecurityState(nextState);
      const remainingTries = MAX_FAILED_ATTEMPTS - nextAttempts;
      setError(
        `${customMessage} (${remainingTries} ${remainingTries === 1 ? 'attempt' : 'attempts'} remaining before temporary lockout.)`
      );
      if (nextAttempts >= CAPTCHA_THRESHOLD) {
        setChallenge(createChallenge());
        setCaptchaInput('');
      }
    }
    setShakeKey((k) => k + 1);
  };

  const clearSecurityState = () => {
    const clean = { attempts: 0, lockedUntil: 0 };
    setSecurityState(clean);
    writeSecurityState(clean);
    setSecondsLeft(0);
    setCaptchaInput('');
  };

  const handlePasswordKeyEvent = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const validate = () => {
    const errs = {};
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254) {
      errs.email = 'Enter a valid email address.';
    }
    if (!password) {
      errs.password = 'Password is required.';
    } else if (password.length < 6 || password.length > 128) {
      errs.password = 'Password must be between 6 and 128 characters.';
    }
    if (requiresCaptcha) {
      const parsed = Number(captchaInput.trim());
      if (!captchaInput.trim() || !Number.isFinite(parsed) || parsed !== challenge.answer) {
        errs.captcha = 'Incorrect security check answer.';
        setChallenge(createChallenge());
        setCaptchaInput('');
      }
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
    if (isLockedOut || submitting) return;

    setError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await login({ email: normalizedEmail, password });
      const loggedInUser = res?.user || res;

      if (isAdminPortal) {
        if (loggedInUser?.role !== 'admin') {
          logout?.();
          recordFailedAttempt('Access denied for Admin Dashboard.');
          return;
        }
        clearSecurityState();
        toast({ message: 'Signed in to Admin Dashboard', tone: 'success' });
        navigate('/admin/dashboard', { replace: true });
        return;
      }

      clearSecurityState();
      toast({ message: 'Signed in successfully', tone: 'success' });
      const from = location.state?.from?.pathname;
      const target =
        isSafeInternalPath(from) &&
        from !== '/' &&
        from !== '/welcome' &&
        from !== '/login' &&
        !from.startsWith('/admin')
          ? from
          : '/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      const status = err.response?.status;
      if (status === 429) {
        setError('Server rate limit reached. Please wait a moment and try again.');
        setShakeKey((k) => k + 1);
      } else {
        recordFailedAttempt('Invalid email or password.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || user) {
    return null;
  }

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

        {/* Lockout Banner */}
        {isLockedOut && (
          <div
            role="status"
            aria-live="polite"
            className="mb-5 rounded-xl border border-warn/40 bg-warn-soft px-3.5 py-3 text-xs text-warn flex items-center gap-2.5"
          >
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Account sign-in temporarily locked for security. Try again in{' '}
              <strong className="font-mono tabular-nums">{secondsLeft}s</strong>.
            </span>
          </div>
        )}

        {/* Error Banner */}
        {error && !isLockedOut && (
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
            maxLength={254}
            required
            disabled={isLockedOut}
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
              maxLength={128}
              required
              disabled={isLockedOut}
              placeholder="Enter your password"
              value={password}
              onKeyDown={handlePasswordKeyEvent}
              onKeyUp={handlePasswordKeyEvent}
              onBlur={() => setCapsLockOn(false)}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
              }}
              error={fieldErrors.password}
            />

            <div className="flex items-center justify-between gap-2">
              {capsLockOn ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-warn">
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  Caps Lock is on
                </span>
              ) : (
                <span />
              )}
              <Link to="/forgot-password" className="text-xs text-accent hover:underline">
                Forgot password?
              </Link>
            </div>
          </div>

          {/* Human Verification Challenge after repeated failed attempts */}
          {requiresCaptcha && !isLockedOut && (
            <div className="rounded-xl border border-line-strong bg-surface-subtle p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                  Security Check · Solve {challenge.a} + {challenge.b}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setChallenge(createChallenge());
                    setCaptchaInput('');
                  }}
                  aria-label="Refresh security challenge"
                  className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <Input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder={`What is ${challenge.a} + ${challenge.b}?`}
                value={captchaInput}
                onChange={(e) => {
                  setCaptchaInput(e.target.value);
                  if (fieldErrors.captcha) setFieldErrors((p) => ({ ...p, captcha: '' }));
                }}
                error={fieldErrors.captcha}
              />
            </div>
          )}

          <Button
            type="submit"
            loading={submitting}
            disabled={isLockedOut}
            size="lg"
            className="w-full"
          >
            {isLockedOut
              ? `Locked (${secondsLeft}s)`
              : submitting
                ? 'Signing in...'
                : isAdminPortal
                  ? 'Sign In to Admin Dashboard'
                  : 'Sign In to User Dashboard'}
          </Button>
        </motion.form>

        <div className="mt-4 pt-3.5 border-t border-line flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
          <Lock className="w-3 h-3 text-accent shrink-0" aria-hidden="true" />
          <span>Protected session · Brute-force &amp; redirect safeguards active</span>
        </div>

        {!isAdminPortal && (
          <p className="mt-4 text-xs text-ink-muted text-center">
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