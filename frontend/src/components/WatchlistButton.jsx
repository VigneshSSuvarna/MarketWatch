import { useMemo, useState } from 'react';
import { Star } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button, useToast } from './ui';

export default function WatchlistButton({ commodityId, market = '', onChange }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [override, setOverride] = useState(null);
  const [busy, setBusy] = useState(false);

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
      className={
        saved
          ? '!bg-accent-soft !border-accent/40 !text-accent hover:!bg-accent/20'
          : ''
      }
    >
      <Star
        className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`}
        aria-hidden="true"
      />
      <span>{saved ? 'Watchlisted' : 'Watchlist'}</span>
    </Button>
  );
}
