import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { Button, Card, Input } from '../components/ui';
import { profileService } from '../services/profileService';
import { errorShake } from '../lib/motion';

export default function ForgotPasswordPage() {
  const prefersReduced = useReducedMotion();
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldError('');
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setFieldError('Enter a valid email address.');
      setShakeKey((k) => k + 1);
      return;
    }

    setSubmitting(true);
    try {
      const res = await profileService.forgotPassword(email.trim());
      setSentMessage(
        res.message || 'If an account with that email exists, a reset link has been sent.'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to process request right now.');
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your account email and we'll send you a 30-minute reset link."
    >
      <Card padding="p-6 sm:p-7" className="text-left">
        {sentMessage ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-up/30 bg-up-soft p-4 flex items-start gap-3 text-xs sm:text-sm text-ink">
              <CheckCircle2 className="w-5 h-5 text-up shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold">Check your inbox</p>
                <p className="text-ink-secondary">{sentMessage}</p>
              </div>
            </div>
            <Link to="/login" className="block">
              <Button variant="secondary" className="w-full">
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Back to Sign In
              </Button>
            </Link>
          </div>
        ) : (
          <>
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
              key={shakeKey > 0 && fieldError ? `shake-${shakeKey}` : 'form'}
              animate={shakeKey > 0 && fieldError && !prefersReduced ? errorShake : undefined}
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
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldError) setFieldError('');
                }}
                error={fieldError}
              />

              <Button type="submit" loading={submitting} size="lg" className="w-full">
                {submitting ? 'Sending link...' : 'Send Reset Link'}
              </Button>
            </motion.form>

            <p className="mt-5 text-xs text-ink-muted text-center">
              Remembered your password?{' '}
              <Link to="/login" className="text-accent font-medium hover:underline">
                Sign in
              </Link>
            </p>
          </>
        )}
      </Card>
    </AuthShell>
  );
}
