import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function WatchlistButton({ commodityId, market = '', onChange }) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const items = user?.watchlist || [];
    const exists = items.some(
      (w) =>
        String(w.commodity?._id || w.commodity) === String(commodityId) &&
        (!market || String(w.market || '').toLowerCase() === String(market).toLowerCase())
    );
    setSaved(exists);
  }, [user, commodityId, market]);

  const handleToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!commodityId || busy) return;
    setBusy(true);
    try {
      const res = await api.post('/auth/watchlist', { commodityId, market });
      setSaved(Boolean(res.data.saved));
      if (onChange) onChange(res.data);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      className={`text-xs px-3 py-1.5 rounded border transition cursor-pointer ${
        saved
          ? 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
          : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
      }`}
    >
      {busy ? 'Saving...' : saved ? '★ Watchlisted' : '☆ Watchlist'}
    </button>
  );
}