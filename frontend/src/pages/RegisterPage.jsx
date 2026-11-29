import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/AuthShell';
import { Button, Card, Input } from '../components/ui';
import { Stagger } from '../components/motion';
import { errorShake, listItem } from '../lib/motion';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  const validate = () => {
    const errs = {};
    if (!name.trim()) {
      errs.name = 'Enter your full name.';
    }
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      errs.email = 'Enter a valid email address.';
    }
    if (password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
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
      await register({ name: name.trim(), email: email.trim(), password });
      setSubmitting(false);
      setSucceeded(true);
      setTimeout(() => {
        navigate('/', { replace: true });
      }, prefersReduced ? 50 : 320);
    } catch (err) {
      setSubmitting(false);
      setError(err.response?.data?.message || 'Unable to create account');
      setShakeKey((k) => k + 1);
    }
  };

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

            <motion.div variants={prefersReduced ? undefined : listItem}>
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                icon={Lock}
                autoComplete="new-password"
                required
                minLength={6}
                placeholder="At least 6 characters"
                hint="Minimum 6 characters"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                }}
                error={fieldErrors.password}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="p-1.5 rounded-lg text-ink-muted hover:text-ink transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />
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

        <p className="mt-5 text-xs text-ink-muted text-center">
          Already have an account?{' '}
          <Link to="/login" className="text-accent font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
