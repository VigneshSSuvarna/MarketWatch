import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import Input from './Input';

function getStrength(password = '') {
  if (!password) return { score: 0, label: '', tone: 'bg-surface-elevated' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Za-z]/.test(password) && /[0-9]/.test(password)) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) && password.length >= 10) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', tone: 'bg-down', text: 'text-down' };
  if (score === 2) return { score: 2, label: 'Fair', tone: 'bg-warn', text: 'text-warn' };
  if (score === 3) return { score: 3, label: 'Good', tone: 'bg-accent', text: 'text-accent' };
  return { score: 4, label: 'Strong', tone: 'bg-up', text: 'text-up' };
}

export default function PasswordInput({
  showStrength = false,
  value = '',
  icon = Lock,
  ...props
}) {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? getStrength(value) : null;

  return (
    <div className="space-y-1.5">
      <Input
        icon={icon}
        type={visible ? 'text' : 'password'}
        value={value}
        rightElement={
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink transition-colors cursor-pointer"
          >
            {visible ? (
              <EyeOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Eye className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        }
        {...props}
      />

      {showStrength && value && (
        <div className="space-y-1">
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((step) => (
              <span
                key={step}
                className={`h-1 rounded-full transition-colors duration-200 ${
                  step <= strength.score ? strength.tone : 'bg-surface-elevated'
                }`}
              />
            ))}
          </div>
          <p className={`text-[11px] font-medium ${strength.text}`}>
            Strength: {strength.label}
          </p>
        </div>
      )}
    </div>
  );
}
