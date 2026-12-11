import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Bell,
  Calendar,
  Download,
  Edit3,
  LayoutGrid,
  List,
  LogOut,
  MapPin,
  Plus,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  TrendingDown,
  TrendingUp,
  User as UserIcon,
} from 'lucide-react';
import api from '../services/api';
import { alertService } from '../services/alertService';
import { notificationService } from '../services/notificationService';
import { profileService } from '../services/profileService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import CommodityCard from '../components/CommodityCard';
import StatCard from '../components/StatCard';
import EditProfileModal from '../components/profile/EditProfileModal';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CommodityCardSkeleton,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  PasswordInput,
  ProgressBar,
  SegmentedControl,
  Select,
  Sparkline,
  Switch,
  Tabs,
  useToast,
} from '../components/ui';
import { Reveal, Stagger } from '../components/motion';
import { DURATIONS, EASINGS, fadeIn, listItem } from '../lib/motion';
import {
  downloadCsv,
  formatDate,
  formatDeltaPercent,
  formatINR,
  formatRelativeTime,
} from '../utils/formatters';

const VALID_TABS = ['overview', 'watchlist', 'alerts', 'preferences', 'security'];

function getTabFromHash(hash) {
  const clean = String(hash || '').replace(/^#/, '').toLowerCase();
  return VALID_TABS.includes(clean) ? clean : 'overview';
}

export default function ProfilePage() {
  const { user, logout, updateUser, setSession } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const activeTab = getTabFromHash(location.hash);
  const setActiveTab = (tab) => {
    navigate(`/profile#${tab}`, { replace: true });
  };

  const [editOpen, setEditOpen] = useState(false);

  // Overview + Watchlist + Alerts + Notifications data
  const [watchlist, setWatchlist] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  // Watchlist controls
  const [wlSearch, setWlSearch] = useState('');
  const [wlCategory, setWlCategory] = useState('All');
  const [wlSort, setWlSort] = useState('name');
  const [wlView, setWlView] = useState('grid');
  const [selectedKeys, setSelectedKeys] = useState([]);

  // Preferences form
  const [prefState, setPrefState] = useState(() => ({
    defaultMarket: user?.preferences?.defaultMarket || '',
    defaultHorizon: user?.preferences?.defaultHorizon || 7,
    unitPreference: user?.preferences?.unitPreference || 'kg',
    compactTables: Boolean(user?.preferences?.compactTables),
    inApp: user?.preferences?.notifications?.inApp !== false,
    email: Boolean(user?.preferences?.notifications?.email),
    priceAlerts: user?.preferences?.notifications?.priceAlerts !== false,
    weeklyDigest: Boolean(user?.preferences?.notifications?.weeklyDigest),
  }));
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Security forms
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [changingPw, setChangingPw] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadHub() {
      const results = await Promise.allSettled([
        api.get('/auth/watchlist'),
        alertService.getAll(),
        notificationService.getAll({ page: 1, limit: 5 }),
        profileService.getStats(),
      ]);
      if (!active) return;

      const [wlRes, alRes, notRes, stRes] = results;

      if (wlRes.status === 'fulfilled') setWatchlist(wlRes.value.data.watchlist || []);
      if (alRes.status === 'fulfilled') setAlerts(alRes.value.alerts || []);
      if (notRes.status === 'fulfilled') setNotifications(notRes.value.notifications || []);
      if (stRes.status === 'fulfilled') setStats(stRes.value);

      const allFailed = results.every((r) => r.status === 'rejected');
      if (allFailed) {
        const firstErr = wlRes.reason || alRes.reason;
        setError(firstErr?.response?.data?.message || 'Failed to load account hub');
      } else {
        setError('');
      }
      setLoading(false);
    }
    loadHub();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const retryLoad = useCallback(() => {
    setLoading(true);
    setError('');
    setReloadTick((t) => t + 1);
  }, []);

  // Profile completeness
  const completeness = useMemo(() => {
    const checks = [
      { label: 'Name', done: Boolean(user?.name) },
      { label: 'Phone', done: Boolean(user?.phone) },
      { label: 'Location', done: Boolean(user?.state || user?.district) },
      { label: 'Role/Type', done: Boolean(user?.userType) },
      { label: 'Photo', done: Boolean(user?.avatar) },
      { label: 'Bio', done: Boolean(user?.bio) },
    ];
    const doneCount = checks.filter((c) => c.done).length;
    const missing = checks.filter((c) => !c.done).map((c) => c.label);
    return {
      pct: Math.round((doneCount / checks.length) * 100),
      hint: missing.length ? `Add ${missing.join(', ')} to reach 100%` : 'Profile complete!',
    };
  }, [user]);

  const trackedMandisCount = useMemo(() => {
    const unique = new Set(watchlist.map((w) => w.market).filter(Boolean));
    return unique.size;
  }, [watchlist]);

  const movers = useMemo(() => {
    if (!watchlist.length) return { gainer: null, loser: null };
    const sorted = [...watchlist].sort(
      (a, b) => Number(b.deltaPercent || 0) - Number(a.deltaPercent || 0)
    );
    return {
      gainer: sorted[0],
      loser: sorted[sorted.length - 1],
    };
  }, [watchlist]);

  const wlCategories = useMemo(() => {
    const cats = [...new Set(watchlist.map((w) => w.category).filter(Boolean))];
    return ['All', ...cats];
  }, [watchlist]);

  const filteredWatchlist = useMemo(() => {
    const q = wlSearch.trim().toLowerCase();
    const list = watchlist.filter((w) => {
      if (wlCategory !== 'All' && w.category !== wlCategory) return false;
      if (q && !`${w.name} ${w.market}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (wlSort === 'price-desc') return Number(b.currentPrice || 0) - Number(a.currentPrice || 0);
      if (wlSort === 'delta') return Number(b.deltaPercent || 0) - Number(a.deltaPercent || 0);
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }, [watchlist, wlSearch, wlCategory, wlSort]);

  const handleRemoveWatchlist = async (commodityId, market) => {
    try {
      await api.post('/auth/watchlist', { commodityId, market });
      setWatchlist((prev) =>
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

  const itemKey = (w) => `${w.commodityId}::${w.market || ''}`;

  const toggleSelectItem = (w) => {
    const key = itemKey(w);
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleBulkRemove = async () => {
    if (!selectedKeys.length) return;
    const toRemove = watchlist.filter((w) => selectedKeys.includes(itemKey(w)));
    try {
      await Promise.all(
        toRemove.map((w) =>
          api.post('/auth/watchlist', { commodityId: w.commodityId, market: w.market || '' })
        )
      );
      setWatchlist((prev) => prev.filter((w) => !selectedKeys.includes(itemKey(w))));
      setSelectedKeys([]);
      toast({
        message: `Removed ${toRemove.length} item(s)`,
        tone: 'info',
        actionLabel: 'Undo',
        onAction: async () => {
          try {
            await Promise.all(
              toRemove.map((w) =>
                api.post('/auth/watchlist', { commodityId: w.commodityId, market: w.market || '' })
              )
            );
            setWatchlist((prev) => [...toRemove, ...prev]);
          } catch {
            toast({ message: 'Undo failed', tone: 'error' });
          }
        },
      });
    } catch {
      toast({ message: 'Bulk remove failed', tone: 'error' });
    }
  };

  const handleExportWatchlistCsv = () => {
    const rows = [
      ['Commodity', 'Category', 'Mandi', 'Unit', 'Modal Price (INR)', 'Change %'],
      ...filteredWatchlist.map((w) => [
        w.name,
        w.category,
        w.market || '',
        w.unit || 'Quintal',
        w.currentPrice,
        w.deltaPercent,
      ]),
    ];
    downloadCsv('marketwatch-watchlist.csv', rows);
    toast({ message: 'Watchlist CSV exported', tone: 'success' });
  };

  const handleToggleAlert = async (alert) => {
    try {
      const res = await alertService.update(alert._id, { isActive: !alert.isActive });
      setAlerts((prev) => prev.map((a) => (a._id === alert._id ? { ...a, ...res.alert } : a)));
      toast({ message: !alert.isActive ? 'Alert resumed' : 'Alert paused', tone: 'info' });
    } catch {
      toast({ message: 'Failed to update alert', tone: 'error' });
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await profileService.updatePreferences({
        defaultMarket: prefState.defaultMarket.trim(),
        defaultHorizon: Number(prefState.defaultHorizon) === 14 ? 14 : 7,
        unitPreference: prefState.unitPreference === 'quintal' ? 'quintal' : 'kg',
        compactTables: Boolean(prefState.compactTables),
        notifications: {
          inApp: Boolean(prefState.inApp),
          email: Boolean(prefState.email),
          priceAlerts: Boolean(prefState.priceAlerts),
          weeklyDigest: Boolean(prefState.weeklyDigest),
        },
      });
      updateUser(res.user);
      toast({ message: 'Preferences saved', tone: 'success' });
    } catch (err) {
      toast({
        message: err.response?.data?.message || 'Failed to save preferences',
        tone: 'error',
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!currentPassword) {
      setPwError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setPwError('New password must be at least 8 characters with a letter and a number.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    setChangingPw(true);
    try {
      const res = await profileService.changePassword({ currentPassword, newPassword });
      setSession(res.token, res.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      toast({ message: 'Password updated and old sessions revoked', tone: 'success' });
    } catch (err) {
      setPwError(err.response?.data?.message || 'Could not change password');
    } finally {
      setChangingPw(false);
    }
  };

  const handleExportJson = async () => {
    try {
      const blob = await profileService.exportData();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.setAttribute('download', 'marketwatch-account-export.json');
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ message: 'Account data exported', tone: 'success' });
    } catch {
      toast({ message: 'Failed to export data', tone: 'error' });
    }
  };

  const handleLogoutAll = async () => {
    try {
      await profileService.logoutAll();
      logout();
      toast({ message: 'Logged out of all devices', tone: 'info' });
    } catch {
      toast({ message: 'Failed to log out of all devices', tone: 'error' });
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      toast({ message: 'Enter your password to confirm deletion', tone: 'error' });
      return;
    }
    setDeletingAccount(true);
    try {
      await profileService.deleteAccount(deletePassword);
      setDeleteOpen(false);
      logout();
      toast({ message: 'Account permanently deleted', tone: 'info' });
    } catch (err) {
      toast({
        message: err.response?.data?.message || 'Could not delete account',
        tone: 'error',
      });
    } finally {
      setDeletingAccount(false);
    }
  };

  const locationStr = [user?.district, user?.state].filter(Boolean).join(', ');
  const activeAlertsCount = alerts.filter((a) => a.isActive).length;
  const triggeredAlertsCount = alerts.filter((a) => Boolean(a.triggeredAt)).length;

  return (
    <div className="space-y-6 text-left">
      {/* Top Page Strip (Matches Dashboard Header Rhythm) */}
      <Reveal className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-ink">
              Account &amp; Profile
            </h1>
            <Badge tone={user?.role === 'admin' ? 'accent' : 'neutral'}>
              {user?.role || 'user'}
            </Badge>
            <Badge tone="neutral" className="capitalize">
              {user?.userType || 'farmer'}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-ink-muted">
            Manage your profile identity, saved watchlist, price alerts, and mandi preferences.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            Edit Profile
          </Button>
          {user?.role === 'admin' && (
            <Link to="/admin">
              <Button variant="secondary" size="sm">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Admin
              </Button>
            </Link>
          )}
          <Button variant="danger" size="sm" onClick={logout}>
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Logout
          </Button>
        </div>
      </Reveal>

      {/* Identity & Completeness Card */}
      <Reveal delay={0.03}>
        <Card className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <Avatar
                name={user?.name}
                src={user?.avatar}
                color={user?.avatarColor || '#23395B'}
                size="xl"
              />
              <div className="min-w-0 space-y-1">
                <h2 className="text-lg sm:text-xl font-semibold text-ink truncate">
                  {user?.name || 'User Profile'}
                </h2>
                <p className="text-xs sm:text-sm text-ink-muted truncate">{user?.email}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary pt-0.5">
                  {locationStr && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      {locationStr}
                    </span>
                  )}
                  {user?.createdAt && (
                    <span className="inline-flex items-center gap-1 text-ink-muted">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      Member since {formatDate(user.createdAt, { month: 'short', year: 'numeric' })}
                    </span>
                  )}
                </div>
                {user?.bio && (
                  <p className="text-xs text-ink-secondary pt-1 max-w-2xl">{user.bio}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link to="/">
                <Button variant="ghost" size="sm">
                  Back to Dashboard
                </Button>
              </Link>
            </div>
          </div>

          <ProgressBar
            value={completeness.pct}
            label="Profile completeness"
            hint={completeness.hint}
          />
        </Card>
      </Reveal>

      {/* Account Hub Tabs */}
      <Tabs
        ariaLabel="Account sections"
        value={activeTab}
        onChange={setActiveTab}
        tabs={[
          { value: 'overview', label: 'Overview', icon: UserIcon },
          { value: 'watchlist', label: 'Watchlist', icon: Star, badge: watchlist.length },
          { value: 'alerts', label: 'Alerts', icon: Bell, badge: alerts.length },
          { value: 'preferences', label: 'Preferences', icon: Settings },
          { value: 'security', label: 'Security', icon: Shield },
        ]}
      />

      {error && <ErrorState title="Could not load account data" message={error} onRetry={retryLoad} />}

      <AnimatePresence mode="wait">
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <motion.div
            key="tab-overview"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="space-y-6"
          >
            <Stagger className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" stagger={0.05}>
              <motion.div variants={prefersReduced ? undefined : listItem}>
                <StatCard
                  icon={Star}
                  label="Watchlist Items"
                  value={watchlist.length}
                  numericValue={watchlist.length}
                  formatNumeric={(n) => Math.round(n).toString()}
                  subtext="Saved commodities"
                />
              </motion.div>
              <motion.div variants={prefersReduced ? undefined : listItem}>
                <StatCard
                  icon={Bell}
                  label="Active Alerts"
                  value={stats?.activeAlerts ?? activeAlertsCount}
                  numericValue={stats?.activeAlerts ?? activeAlertsCount}
                  formatNumeric={(n) => Math.round(n).toString()}
                  subtext="Monitoring live prices"
                />
              </motion.div>
              <motion.div variants={prefersReduced ? undefined : listItem}>
                <StatCard
                  icon={ShieldAlert}
                  label="Triggered Alerts"
                  value={stats?.triggeredAlerts ?? triggeredAlertsCount}
                  numericValue={stats?.triggeredAlerts ?? triggeredAlertsCount}
                  formatNumeric={(n) => String(Math.round(n))}
                  subtext="Target reached"
                  trend={(stats?.triggeredAlerts ?? triggeredAlertsCount) > 0 ? 'up' : 'flat'}
                />
              </motion.div>
              <motion.div variants={prefersReduced ? undefined : listItem}>
                <StatCard
                  icon={MapPin}
                  label="Tracked Mandis"
                  value={trackedMandisCount}
                  numericValue={trackedMandisCount}
                  formatNumeric={(n) => Math.round(n).toString()}
                  subtext="Unique markets in watchlist"
                />
              </motion.div>
            </Stagger>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Watchlist Movers */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-ink">Watchlist Movers</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('watchlist')}
                    className="text-xs font-medium text-accent hover:underline cursor-pointer"
                  >
                    View all →
                  </button>
                </div>

                {!watchlist.length ? (
                  <p className="text-xs text-ink-muted py-4">
                    Add commodities to your watchlist to see daily gainers and dips.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {[
                      { label: 'Top Gainer', item: movers.gainer, trend: 'up' },
                      { label: 'Biggest Dip', item: movers.loser, trend: 'down' },
                    ].map(({ label, item, trend }) => {
                      if (!item) return null;
                      const curr = Number(item.currentPrice || 0);
                      const d = Number(item.deltaPercent || 0);
                      const prev = d !== -100 ? curr / (1 + d / 100) : curr;
                      const spark = [prev * 0.99, prev, (prev + curr) / 2, curr];
                      return (
                        <Link
                          key={`${label}-${item.commodityId}`}
                          to={`/commodities/${item.commodityId}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-subtle p-3 hover:border-line-strong transition-colors"
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] uppercase tracking-wider text-ink-muted block">
                              {label}
                            </span>
                            <span className="text-sm font-semibold text-ink truncate block">
                              {item.name}
                            </span>
                            <span className="text-xs text-ink-muted">{item.market}</span>
                          </div>
                          <Sparkline data={spark} trend={trend} />
                          <div className="text-right shrink-0">
                            <span className="text-sm font-mono font-semibold text-ink block tabular-nums">
                              {formatINR(curr)}
                            </span>
                            <span
                              className={`inline-flex items-center gap-0.5 text-xs font-mono tabular-nums ${
                                d > 0 ? 'text-up' : d < 0 ? 'text-down' : 'text-ink-muted'
                              }`}
                            >
                              {d > 0 ? (
                                <TrendingUp className="w-3 h-3" />
                              ) : d < 0 ? (
                                <TrendingDown className="w-3 h-3" />
                              ) : null}
                              {formatDeltaPercent(d)}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Recent Notifications + Quick Actions */}
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-ink">Recent Notifications</h2>
                  <Link to="/notifications" className="text-xs font-medium text-accent hover:underline">
                    View all →
                  </Link>
                </div>

                {!notifications.length ? (
                  <p className="text-xs text-ink-muted py-2">No recent notifications.</p>
                ) : (
                  <div className="space-y-2">
                    {notifications.slice(0, 3).map((n) => (
                      <div
                        key={n._id}
                        className="rounded-xl border border-line bg-surface-subtle px-3 py-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink truncate">{n.title}</span>
                          <span className="text-[11px] text-ink-muted whitespace-nowrap">
                            {formatRelativeTime(n.createdAt)}
                          </span>
                        </div>
                        <p className="text-ink-secondary mt-0.5 line-clamp-1">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2 border-t border-line flex flex-wrap gap-2">
                  <Link to="/alerts">
                    <Button variant="primary" size="sm">
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Create Alert
                    </Button>
                  </Link>
                  <Link to="/">
                    <Button variant="secondary" size="sm">
                      Browse Dashboard
                    </Button>
                  </Link>
                  <Button variant="ghost" size="sm" onClick={handleExportJson}>
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Export My Data
                  </Button>
                </div>
              </Card>
            </div>
          </motion.div>
        )}

        {/* WATCHLIST TAB */}
        {activeTab === 'watchlist' && (
          <motion.div
            key="tab-watchlist"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="space-y-4"
          >
            <Card padding="p-3 sm:p-4" className="space-y-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <Input
                    icon={Search}
                    placeholder="Filter watchlist by commodity or mandi..."
                    value={wlSearch}
                    onChange={(e) => setWlSearch(e.target.value)}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={wlCategory} onChange={(e) => setWlCategory(e.target.value)}>
                    {wlCategories.map((c) => (
                      <option key={c} value={c}>
                        {c === 'All' ? 'All Categories' : c}
                      </option>
                    ))}
                  </Select>
                  <Select value={wlSort} onChange={(e) => setWlSort(e.target.value)}>
                    <option value="name">Sort: A–Z</option>
                    <option value="price-desc">Price: High–Low</option>
                    <option value="delta">Change %</option>
                  </Select>
                  <SegmentedControl
                    ariaLabel="Watchlist view mode"
                    value={wlView}
                    onChange={setWlView}
                    options={[
                      { value: 'grid', label: 'Grid', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
                      { value: 'list', label: 'List', icon: <List className="w-3.5 h-3.5" /> },
                    ]}
                  />
                  {filteredWatchlist.length > 0 && (
                    <Button variant="secondary" size="sm" onClick={handleExportWatchlistCsv}>
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Export CSV
                    </Button>
                  )}
                </div>
              </div>

              {selectedKeys.length > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-down/30 bg-down-soft px-3.5 py-2 text-xs">
                  <span className="font-medium text-ink">
                    {selectedKeys.length} item(s) selected
                  </span>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setSelectedKeys([])}>
                      Clear
                    </Button>
                    <Button variant="danger" size="sm" onClick={handleBulkRemove}>
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Remove Selected
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <CommodityCardSkeleton />
                <CommodityCardSkeleton />
                <CommodityCardSkeleton />
              </div>
            ) : filteredWatchlist.length === 0 ? (
              <EmptyState
                icon={Star}
                title={watchlist.length ? 'No watchlist matches' : 'Your watchlist is empty'}
                description={
                  watchlist.length
                    ? 'Try clearing your search or category filter.'
                    : 'Open any commodity detail page and click Watchlist to track its daily modal price here.'
                }
                action={
                  <Link to="/">
                    <Button variant="primary">Explore Mandi Prices</Button>
                  </Link>
                }
              />
            ) : wlView === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence mode="popLayout">
                  {filteredWatchlist.map((w, idx) => {
                    const key = itemKey(w);
                    const checked = selectedKeys.includes(key);
                    return (
                      <motion.div
                        key={key}
                        layout={!prefersReduced}
                        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                        transition={{
                          duration: DURATIONS.base,
                          delay: prefersReduced ? 0 : Math.min(idx * 0.03, 0.2),
                          ease: EASINGS.easeOut,
                        }}
                        className="relative"
                      >
                        <div className="mb-2 flex items-center justify-between px-1 text-xs">
                          <label className="inline-flex items-center gap-2 text-ink-muted cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectItem(w)}
                              className="w-4 h-4 rounded accent-accent cursor-pointer"
                            />
                            <span>Select</span>
                          </label>
                          <Link
                            to={`/alerts?commodityId=${w.commodityId}&market=${encodeURIComponent(w.market || '')}`}
                            className="inline-flex items-center gap-1 text-accent hover:underline font-medium"
                          >
                            <Bell className="w-3 h-3" aria-hidden="true" />
                            Create alert
                          </Link>
                        </div>
                        <CommodityCard
                          item={{
                            _id: w.commodityId,
                            name: w.name,
                            category: w.category,
                            unit: w.unit,
                            imageUrl: w.imageUrl,
                            currentPrice: w.currentPrice,
                            deltaPercent: w.deltaPercent,
                            activeMarket: w.market || 'Default Market',
                          }}
                          onRemove={handleRemoveWatchlist}
                        />
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            ) : (
              <Card padding="p-0" className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm min-w-[580px]">
                    <thead className="bg-surface-subtle border-b border-line text-[11px] uppercase tracking-wider text-ink-muted">
                      <tr>
                        <th className="py-3 px-4 w-10"></th>
                        <th className="py-3 px-4 font-medium">Commodity</th>
                        <th className="py-3 px-4 font-medium">Mandi</th>
                        <th className="py-3 px-4 font-medium text-right">Modal Price</th>
                        <th className="py-3 px-4 font-medium text-right">Change</th>
                        <th className="py-3 px-4 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filteredWatchlist.map((w) => {
                        const key = itemKey(w);
                        const d = Number(w.deltaPercent || 0);
                        return (
                          <tr key={key} className="hover:bg-surface-elevated/60">
                            <td className="py-3 px-4">
                              <input
                                type="checkbox"
                                checked={selectedKeys.includes(key)}
                                onChange={() => toggleSelectItem(w)}
                                aria-label={`Select ${w.name}`}
                                className="w-4 h-4 rounded accent-accent cursor-pointer"
                              />
                            </td>
                            <td className="py-3 px-4">
                              <Link
                                to={`/commodities/${w.commodityId}`}
                                className="font-semibold text-ink hover:text-accent"
                              >
                                {w.name}
                              </Link>
                              <span className="block text-xs text-ink-muted">{w.category}</span>
                            </td>
                            <td className="py-3 px-4 text-xs text-ink-secondary">{w.market}</td>
                            <td className="py-3 px-4 text-right font-mono font-semibold text-ink tabular-nums">
                              {formatINR(w.currentPrice)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <Badge tone={d > 0 ? 'up' : d < 0 ? 'down' : 'flat'} showIcon>
                                {formatDeltaPercent(d)}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                              <Link
                                to={`/alerts?commodityId=${w.commodityId}&market=${encodeURIComponent(w.market || '')}`}
                                className="text-xs text-accent hover:underline"
                              >
                                Alert
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleRemoveWatchlist(w.commodityId, w.market)}
                                className="text-xs text-down hover:underline cursor-pointer"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </motion.div>
        )}

        {/* ALERTS TAB */}
        {activeTab === 'alerts' && (
          <motion.div
            key="tab-alerts"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="up">{activeAlertsCount} Active</Badge>
                <Badge tone="flat">{alerts.length - activeAlertsCount} Paused</Badge>
                <Badge tone="warning">{triggeredAlertsCount} Triggered</Badge>
              </div>
              <Link to="/alerts">
                <Button variant="primary" size="sm">
                  Open Full Alerts Manager →
                </Button>
              </Link>
            </div>

            {!alerts.length ? (
              <EmptyState
                icon={Bell}
                title="No alerts configured"
                description="Create price alerts to get notified when a mandi crosses your target."
                action={
                  <Link to="/alerts">
                    <Button variant="primary">Create Price Alert</Button>
                  </Link>
                }
              />
            ) : (
              <Card padding="p-0" className="divide-y divide-line">
                {alerts.map((a) => (
                  <div
                    key={a._id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-ink">
                          {a.commodityName || 'Commodity'}
                        </span>
                        <Badge tone={a.triggeredAt ? 'warning' : a.isActive ? 'up' : 'flat'}>
                          {a.triggeredAt ? 'Triggered' : a.isActive ? 'Active' : 'Paused'}
                        </Badge>
                      </div>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {a.marketName} · {a.condition} {formatINR(a.targetPrice)}
                      </p>
                    </div>
                    <Switch
                      checked={Boolean(a.isActive)}
                      onChange={() => handleToggleAlert(a)}
                      label={a.isActive ? 'Active' : 'Paused'}
                    />
                  </div>
                ))}
              </Card>
            )}
          </motion.div>
        )}

        {/* PREFERENCES TAB */}
        {activeTab === 'preferences' && (
          <motion.div
            key="tab-preferences"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <Card className="max-w-2xl">
              <form onSubmit={handleSavePreferences} className="space-y-5">
                <div className="flex items-center justify-between border-b border-line pb-4">
                  <div>
                    <h2 className="text-base font-semibold text-ink">Appearance</h2>
                    <p className="text-xs text-ink-muted">Switch between dark and light theme.</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={toggleTheme}>
                    Theme: {theme === 'dark' ? 'Dark' : 'Light'}
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Default Market Filter"
                    placeholder="e.g. Bengaluru (leave blank for All)"
                    value={prefState.defaultMarket}
                    onChange={(e) =>
                      setPrefState((p) => ({ ...p, defaultMarket: e.target.value }))
                    }
                  />
                  <Select
                    label="Default Forecast Horizon"
                    value={prefState.defaultHorizon}
                    onChange={(e) =>
                      setPrefState((p) => ({ ...p, defaultHorizon: Number(e.target.value) }))
                    }
                  >
                    <option value={7}>7 Days</option>
                    <option value={14}>14 Days</option>
                  </Select>
                  <Select
                    label="Default Unit (Household Impact)"
                    value={prefState.unitPreference}
                    onChange={(e) =>
                      setPrefState((p) => ({ ...p, unitPreference: e.target.value }))
                    }
                  >
                    <option value="kg">Kilograms (kg)</option>
                    <option value="quintal">Quintals (100 kg)</option>
                  </Select>
                </div>

                <div className="border-t border-line pt-4 divide-y divide-line">
                  <Switch
                    label="Compact Table View"
                    description="Default Dashboard to table view instead of cards."
                    checked={prefState.compactTables}
                    onChange={(v) => setPrefState((p) => ({ ...p, compactTables: v }))}
                  />
                  <Switch
                    label="In-App Notifications"
                    description="Show bell badge notifications when price alerts trigger."
                    checked={prefState.inApp}
                    onChange={(v) => setPrefState((p) => ({ ...p, inApp: v }))}
                  />
                  <Switch
                    label="Email Notifications"
                    description="Send email alerts when SMTP is configured."
                    checked={prefState.email}
                    onChange={(v) => setPrefState((p) => ({ ...p, email: v }))}
                  />
                  <Switch
                    label="Price Alert Triggers"
                    description="Receive notifications for target-price alerts."
                    checked={prefState.priceAlerts}
                    onChange={(v) => setPrefState((p) => ({ ...p, priceAlerts: v }))}
                  />
                  <Switch
                    label="Weekly Digest"
                    description="Opt in to weekly market summary updates."
                    checked={prefState.weeklyDigest}
                    onChange={(v) => setPrefState((p) => ({ ...p, weeklyDigest: v }))}
                  />
                </div>

                <Button type="submit" loading={savingPrefs}>
                  Save Preferences
                </Button>
              </form>
            </Card>
          </motion.div>
        )}

        {/* SECURITY TAB */}
        {activeTab === 'security' && (
          <motion.div
            key="tab-security"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="space-y-6 max-w-2xl"
          >
            <Card className="space-y-4">
              <h2 className="text-base font-semibold text-ink">Change Password</h2>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <PasswordInput
                  label="Current Password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
                <PasswordInput
                  label="New Password"
                  showStrength
                  hint="Minimum 8 characters with at least one letter and one number"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <PasswordInput
                  label="Confirm New Password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                />
                {pwError && (
                  <p className="text-xs text-down" role="alert">
                    {pwError}
                  </p>
                )}
                <Button type="submit" loading={changingPw}>
                  Update Password
                </Button>
              </form>
            </Card>

            <Card className="space-y-4">
              <h2 className="text-base font-semibold text-ink">Sessions &amp; Data</h2>
              <div className="flex flex-wrap gap-3">
                <Button variant="secondary" size="sm" onClick={handleLogoutAll}>
                  Log out of all devices
                </Button>
                <Button variant="secondary" size="sm" onClick={handleExportJson}>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Export My Data (JSON)
                </Button>
              </div>
            </Card>

            <Card className="border-down/35 bg-down-soft/30 space-y-3">
              <h2 className="text-base font-semibold text-down">Danger Zone</h2>
              <p className="text-xs text-ink-secondary">
                Permanently delete your account, watchlist, alerts, and notifications. This cannot
                be undone.
              </p>
              <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                Delete Account
              </Button>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <EditProfileModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        user={user}
        onSaved={(updatedUser) => updateUser(updatedUser)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setDeletePassword('');
        }}
        onConfirm={handleDeleteAccount}
        title="Delete your account?"
        description="This permanently removes your profile, watchlist, alerts, and notifications."
        confirmLabel="Delete Account"
        requireText="DELETE"
        loading={deletingAccount}
      >
        <PasswordInput
          label="Confirm Password"
          placeholder="Enter your current password"
          value={deletePassword}
          onChange={(e) => setDeletePassword(e.target.value)}
        />
      </ConfirmDialog>
    </div>
  );
}