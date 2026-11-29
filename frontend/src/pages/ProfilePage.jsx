import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LogOut, ShieldCheck, Star } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import CommodityCard from '../components/CommodityCard';
import {
  Badge,
  Button,
  Card,
  CommodityCardSkeleton,
  EmptyState,
  ErrorState,
  useToast,
} from '../components/ui';
import { Reveal } from '../components/motion';
import { DURATIONS, EASINGS, SPRINGS } from '../lib/motion';

function getInitials(name) {
  if (!name) return 'MW';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchWatchlist() {
      try {
        const res = await api.get('/auth/watchlist');
        if (active) {
          setItems(res.data.watchlist || []);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load watchlist');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchWatchlist();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const retryLoad = useCallback(() => {
    setLoading(true);
    setError('');
    setReloadTick((t) => t + 1);
  }, []);

  const handleRemove = async (commodityId, market) => {
    try {
      await api.post('/auth/watchlist', { commodityId, market });
      setItems((prev) =>
        prev.filter(
          (x) =>
            !(
              String(x.commodityId) === String(commodityId) &&
              String(x.market || '') === String(market || '')
            )
        )
      );
      toast({ message: 'Removed from watchlist', tone: 'info' });
    } catch {
      toast({ message: 'Could not remove item', tone: 'error' });
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* User Header Card */}
      <Reveal>
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <motion.div
              initial={prefersReduced ? false : { scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={SPRINGS.snappy}
              className="w-14 h-14 rounded-2xl bg-accent-soft border-2 border-accent/40 text-accent text-lg font-semibold flex items-center justify-center shrink-0 shadow-[0_0_0_4px_var(--mw-accent-soft)]"
            >
              {getInitials(user?.name)}
            </motion.div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-semibold text-ink truncate">
                  {user?.name || 'User Profile'}
                </h1>
                <Badge tone={user?.role === 'admin' ? 'accent' : 'neutral'}>
                  {user?.role || 'user'}
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5 truncate">{user?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user?.role === 'admin' && (
              <Link to="/admin">
                <Button variant="secondary" size="sm">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Admin Import
                </Button>
              </Link>
            )}
            <Button variant="danger" size="sm" onClick={logout}>
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Logout
            </Button>
          </div>
        </Card>
      </Reveal>

      {/* Saved Watchlist */}
      <section id="watchlist" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-ink">
              Saved Watchlist ({items.length})
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Commodities and mandis you follow daily.
            </p>
          </div>
          <Link to="/" className="text-xs font-medium text-accent hover:underline">
            Browse Dashboard →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <CommodityCardSkeleton />
            <CommodityCardSkeleton />
            <CommodityCardSkeleton />
          </div>
        ) : error ? (
          <ErrorState
            title="Could not load watchlist"
            message={error}
            onRetry={retryLoad}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Star}
            title="Your watchlist is empty"
            description="Open any commodity detail page and click Watchlist to track its daily modal price here."
            action={
              <Link to="/">
                <Button variant="primary">Explore Mandi Prices</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <AnimatePresence mode="popLayout">
              {items.map((w, idx) => (
                <motion.div
                  key={`${w.commodityId}-${w.market}`}
                  layout={!prefersReduced}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                  transition={{
                    duration: DURATIONS.base,
                    delay: prefersReduced ? 0 : Math.min(idx * 0.04, 0.24),
                    ease: EASINGS.easeOut,
                  }}
                >
                  <CommodityCard
                    item={{
                      _id: w.commodityId,
                      name: w.name,
                      category: w.category,
                      unit: w.unit,
                      currentPrice: w.currentPrice,
                      deltaPercent: w.deltaPercent,
                      activeMarket: w.market || 'Default Market',
                    }}
                    onRemove={handleRemove}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
}
