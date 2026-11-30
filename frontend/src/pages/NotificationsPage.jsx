import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import { notificationService } from '../services/notificationService';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
  useToast,
} from '../components/ui';
import { Reveal } from '../components/motion';
import { DURATIONS, EASINGS } from '../lib/motion';
import { formatRelativeTime } from '../utils/formatters';

export default function NotificationsPage() {
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const limit = 15;

  useEffect(() => {
    let active = true;
    async function fetchNotifications() {
      try {
        const res = await notificationService.getAll({ page, limit });
        if (!active) return;
        setItems(res.notifications || []);
        setTotal(res.total || 0);
        setUnreadCount(res.unreadCount || 0);
        setError('');
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load notifications');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchNotifications();
    return () => {
      active = false;
    };
  }, [page, reloadTick]);

  const reload = useCallback(() => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id);
      setItems((prev) =>
        prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      toast({ message: 'Could not mark notification as read', tone: 'error' });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      const now = new Date().toISOString();
      setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || now })));
      setUnreadCount(0);
      toast({ message: 'All notifications marked as read', tone: 'success' });
    } catch {
      toast({ message: 'Failed to mark all read', tone: 'error' });
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.remove(id);
      const removed = items.find((n) => n._id === id);
      setItems((prev) => prev.filter((n) => n._id !== id));
      setTotal((t) => Math.max(0, t - 1));
      if (removed && !removed.readAt) setUnreadCount((c) => Math.max(0, c - 1));
      toast({ message: 'Notification deleted', tone: 'info' });
    } catch {
      toast({ message: 'Could not delete notification', tone: 'error' });
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6 text-left max-w-4xl">
      <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-ink">
              Notifications
            </h1>
            {unreadCount > 0 && <Badge tone="accent">{unreadCount} unread</Badge>}
          </div>
          <p className="text-sm text-ink-muted mt-1">
            Triggered price alerts and account updates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button variant="secondary" size="sm" onClick={handleMarkAllRead}>
              <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Mark all read
            </Button>
          )}
          <Link to="/alerts">
            <Button variant="ghost" size="sm">
              Manage Alerts
            </Button>
          </Link>
        </div>
      </Reveal>

      {loading ? (
        <Card className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </Card>
      ) : error ? (
        <ErrorState title="Could not load notifications" message={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Notifications appear here whenever one of your price alerts triggers."
          action={
            <Link to="/alerts">
              <Button variant="primary">Create a Price Alert</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {items.map((n, idx) => {
              const unread = !n.readAt;
              return (
                <motion.div
                  key={n._id}
                  layout={!prefersReduced}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -16 }}
                  transition={{
                    duration: DURATIONS.base,
                    delay: prefersReduced ? 0 : Math.min(idx * 0.03, 0.2),
                    ease: EASINGS.easeOut,
                  }}
                >
                  <Card
                    padding="p-4"
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      unread ? 'border-accent/40 bg-accent-soft/20' : ''
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {unread && (
                          <span className="w-2 h-2 rounded-full bg-accent shrink-0" aria-label="Unread" />
                        )}
                        <h2 className="text-sm font-semibold text-ink truncate">{n.title}</h2>
                        <span className="text-[11px] text-ink-muted whitespace-nowrap">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-ink-secondary">{n.message}</p>
                      {n.commodity && (
                        <Link
                          to={`/commodities/${n.commodity}`}
                          className="inline-block text-xs font-medium text-accent hover:underline pt-0.5"
                        >
                          View commodity →
                        </Link>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {unread && (
                        <Button variant="secondary" size="sm" onClick={() => handleMarkRead(n._id)}>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Mark read
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(n._id)}
                        aria-label="Delete notification"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-ink-muted hover:text-down" aria-hidden="true" />
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-ink-muted">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => {
                    setLoading(true);
                    setPage((p) => p - 1);
                  }}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setLoading(true);
                    setPage((p) => p + 1);
                  }}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
