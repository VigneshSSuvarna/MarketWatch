import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Lock, Mail, ShieldAlert, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/AuthShell';
import { Button, Card, Input, PasswordInput } from '../components/ui';
import { Stagger } from '../components/motion';
import { errorShake, listItem } from '../lib/motion';

export default function RegisterPage() {
  const { user, loading: authLoading, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReduced = useReducedMotion();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  const searchParams = new URLSearchParams(location.search);
  const allowLandingView =
    Boolean(location.state?.fromLanding) || searchParams.get('from') === 'landing';

  // Redirect already-authenticated users away from /register unless explicitly opened from landing
  useEffect(() => {
    if (authLoading || !user || submitting || succeeded || allowLandingView) return;
    const defaultDest = user.role === 'admin' ? '/admin/dashboard' : '/dashboard';
    navigate(defaultDest, { replace: true, state: null });
  }, [user, authLoading, submitting, succeeded, allowLandingView, navigate]);

  const handlePasswordKeyEvent = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const validate = () => {
    const errs = {};
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      errs.name = 'Enter your full name.';
    } else if (cleanName.length < 2 || cleanName.length > 80) {
      errs.name = 'Name must be between 2 and 80 characters.';
    }

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254) {
      errs.email = 'Enter a valid email address.';
    }

    if (!password || password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    } else if (password.length > 128) {
      errs.password = 'Password must be 128 characters or fewer.';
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
    if (submitting || succeeded) return;
    setError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      setSubmitting(false);
      setSucceeded(true);
      setTimeout(() => {
        navigate('/dashboard', { replace: true, state: null });
      }, prefersReduced ? 50 : 320);
    } catch (err) {
      setSubmitting(false);
      const status = err.response?.status;
      if (status === 429) {
        setError('Too many registration attempts. Please wait a moment and try again.');
      } else {
        setError(err.response?.data?.message || 'Unable to create account.');
      }
      setShakeKey((k) => k + 1);
    }
  };

  if (authLoading || (user && !succeeded && !allowLandingView)) {
    return null;
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Get daily mandi prices, watchlists, and ML price forecasts."
    >
      <Card padding="p-6 sm:p-7" className="text-left">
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
        >
          <Stagger className="space-y-4" stagger={0.06}>
            <motion.div variants={prefersReduced ? undefined : listItem}>
              <Input
                label="Full Name"
                type="text"
                icon={User}
                autoComplete="name"
                maxLength={80}
                required
                placeholder="Ramesh Patil"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
                }}
                error={fieldErrors.name}
              />
            </motion.div>

            <motion.div variants={prefersReduced ? undefined : listItem}>
              <Input
                label="Email"
                type="email"
                icon={Mail}
                autoComplete="email"
                maxLength={254}
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                }}
                error={fieldErrors.email}
              />
            </motion.div>

            <motion.div variants={prefersReduced ? undefined : listItem} className="space-y-1.5">
              <PasswordInput
                label="Password"
                showStrength
                autoComplete="new-password"
                required
                minLength={6}
                maxLength={128}
                placeholder="At least 6 characters"
                hint="Use 8+ characters with letters and numbers for stronger security"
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
              {capsLockOn && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-warn">
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  Caps Lock is on
                </span>
              )}
            </motion.div>

            <motion.div variants={prefersReduced ? undefined : listItem}>
              <Button
                type="submit"
                loading={submitting}
                disabled={succeeded}
                size="lg"
                className="w-full mt-2"
              >
                {succeeded ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Account Created
                  </>
                ) : submitting ? (
                  'Creating account...'
                ) : (
                  'Create Account'
                )}
              </Button>
            </motion.div>
          </Stagger>
        </motion.form>

        <div className="mt-4 pt-3.5 border-t border-line flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
          <Lock className="w-3 h-3 text-accent shrink-0" aria-hidden="true" />
          <span>Protected registration · Input &amp; session safeguards active</span>
        </div>

        <p className="mt-4 text-xs text-ink-muted text-center">
          Already have an account?{' '}
          <Link
            to={allowLandingView ? '/login?from=landing' : '/login'}
            state={allowLandingView ? { fromLanding: true } : undefined}
            className="text-accent font-medium hover:underline"
          >
            Sign in
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}