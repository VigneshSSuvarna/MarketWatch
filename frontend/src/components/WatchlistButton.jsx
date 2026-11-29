import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Star } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button, useToast } from './ui';
import { SPRINGS } from '../lib/motion';

const BURST_ANGLES = [0, 60, 120, 180, 240, 300];

export default function WatchlistButton({ commodityId, market = '', onChange }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();
  const [override, setOverride] = useState(null);
  const [busy, setBusy] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const itemKey = `${commodityId}-${market}`;

  const derivedSaved = useMemo(() => {
    const items = user?.watchlist || [];
    return items.some(
      (w) =>
        String(w.commodity?._id || w.commodity) === String(commodityId) &&
        (!market || String(w.market || '').toLowerCase() === String(market).toLowerCase())
    );
  }, [user, commodityId, market]);

  const saved = override?.key === itemKey ? override.saved : derivedSaved;

  const handleToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!commodityId || busy) return;
    setBusy(true);
    try {
      const res = await api.post('/auth/watchlist', { commodityId, market });
      const nextSaved = Boolean(res.data.saved);
      setOverride({ key: itemKey, saved: nextSaved });
      if (nextSaved) {
        setBurstKey((k) => k + 1);
      }
      toast({
        message: nextSaved ? 'Added to your watchlist' : 'Removed from your watchlist',
        tone: nextSaved ? 'success' : 'info',
      });
      if (onChange) onChange(res.data);
    } catch {
      toast({ message: 'Could not update watchlist', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      loading={busy}
      onClick={handleToggle}
      aria-pressed={saved}
      className={`relative overflow-visible ${
        saved
          ? '!bg-accent-soft !border-accent/40 !text-accent hover:!bg-accent/20'
          : ''
      }`}
    >
      <span className="relative inline-flex items-center justify-center">
        <motion.span
          key={saved ? 'saved' : 'unsaved'}
          initial={prefersReduced ? false : { scale: 0.7 }}
          animate={{ scale: 1 }}
          transition={SPRINGS.bouncy}
          className="inline-flex"
        >
          <Star
            className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`}
            aria-hidden="true"
          />
        </motion.span>

        <AnimatePresence>
          {burstKey > 0 && saved && !prefersReduced && (
            <span key={burstKey} aria-hidden="true" className="absolute inset-0 pointer-events-none">
              {BURST_ANGLES.map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const tx = Math.cos(rad) * 14;
                const ty = Math.sin(rad) * 14;
                return (
                  <motion.span
                    key={deg}
                    initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                    animate={{ x: tx, y: ty, scale: 0, opacity: 0 }}
                    transition={{ duration: 0.45, ease: 'easeOut' }}
                    className="absolute left-1/2 top-1/2 -ml-0.5 -mt-0.5 w-1 h-1 rounded-full bg-accent"
                  />
                );
              })}
            </span>
          )}
        </AnimatePresence>
      </span>
      <span>{saved ? 'Watchlisted' : 'Watchlist'}</span>
    </Button>
  );
}
