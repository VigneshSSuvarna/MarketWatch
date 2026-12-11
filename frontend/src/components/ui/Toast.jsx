import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { SPRINGS } from '../../lib/motion';

const ToastContext = createContext(null);

const TONE_STYLES = {
  success: 'border-up/30 bg-surface-elevated text-ink',
  error: 'border-down/30 bg-surface-elevated text-ink',
  info: 'border-line-strong bg-surface-elevated text-ink',
};

const TONE_BAR = {
  success: 'bg-up',
  error: 'bg-down',
  info: 'bg-accent',
};

const TONE_ICONS = {
  success: <CheckCircle2 className="w-4 h-4 text-up shrink-0" aria-hidden="true" />,
  error: <AlertTriangle className="w-4 h-4 text-down shrink-0" aria-hidden="true" />,
  info: <Info className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const prefersReduced = useReducedMotion();

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    ({ message, tone = 'info', duration = 3600, actionLabel, onAction }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone, duration, actionLabel, onAction }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed top-16 sm:top-5 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout={!prefersReduced}
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.96 }}
              animate={prefersReduced ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.96 }}
              transition={prefersReduced ? { duration: 0.1 } : SPRINGS.snappy}
              className={`pointer-events-auto relative overflow-hidden flex items-center justify-between gap-3 rounded-[6px] border px-3.5 py-2.5 text-xs font-medium shadow-elevated ${
                TONE_STYLES[t.tone] || TONE_STYLES.info
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {TONE_ICONS[t.tone] || TONE_ICONS.info}
                <span className="truncate">{t.message}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {t.actionLabel && t.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      t.onAction();
                      dismiss(t.id);
                    }}
                    className="text-accent font-semibold hover:underline cursor-pointer"
                  >
                    {t.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  aria-label="Dismiss notification"
                  className="text-ink-muted hover:text-ink cursor-pointer p-0.5"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              {t.duration > 0 && !prefersReduced && (
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: t.duration / 1000, ease: 'linear' }}
                  style={{ transformOrigin: 'left center' }}
                  className={`absolute bottom-0 inset-x-0 h-0.5 ${TONE_BAR[t.tone] || TONE_BAR.info}`}
                />
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { toast: () => {}, dismiss: () => {} };
  }
  return ctx;
}
