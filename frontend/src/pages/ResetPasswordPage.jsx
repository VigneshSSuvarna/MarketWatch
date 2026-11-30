import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { Button, Card, PasswordInput, useToast } from '../components/ui';
import { profileService } from '../services/profileService';
import { errorShake } from '../lib/motion';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const validate = () => {
    const errs = {};
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      errs.password = 'Use at least 8 characters with a letter and a number.';
    }
    if (confirm !== password) {
      errs.confirm = 'Passwords do not match.';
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
      await profileService.resetPassword({ token, password });
      setDone(true);
      toast({ message: 'Password reset! Please sign in.', tone: 'success' });
      setTimeout(() => navigate('/login', { replace: true }), prefersReduced ? 100 : 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Reset link is invalid or expired.');
      setShakeKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password (at least 8 characters with letters and numbers)."
    >
      <Card padding="p-6 sm:p-7" className="text-left">
        {done ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-up/30 bg-up-soft p-4 flex items-start gap-3 text-xs sm:text-sm text-ink">
              <CheckCircle2 className="w-5 h-5 text-up shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Password updated</p>
                <p className="text-ink-secondary mt-0.5">Redirecting you to Sign In...</p>
              </div>
            </div>
            <Link to="/login" className="block">
              <Button variant="primary" className="w-full">
                Continue to Sign In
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
              <PasswordInput
                label="New Password"
                showStrength
                autoComplete="new-password"
                required
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                }}
                error={fieldErrors.password}
              />

              <PasswordInput
                label="Confirm Password"
                autoComplete="new-password"
                required
                placeholder="Repeat new password"
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value);
                  if (fieldErrors.confirm) setFieldErrors((p) => ({ ...p, confirm: '' }));
                }}
                error={fieldErrors.confirm}
              />

              <Button type="submit" loading={submitting} size="lg" className="w-full">
                {submitting ? 'Updating password...' : 'Reset Password'}
              </Button>
            </motion.form>
          </>
        )}
      </Card>
    </AuthShell>
  );
}
