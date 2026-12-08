import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  Database,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Sprout,
  Users,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import { adminService } from '../services/adminService';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Skeleton,
  StatCardSkeleton,
  useToast,
} from '../components/ui';
import { Reveal } from '../components/motion';
import { formatDeltaPercent, formatINR, formatRelativeTime } from '../utils/formatters';

export default function AdminDashboardPage() {
  const { toast } = useToast();

  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState(null);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const fetchDashboardData = useCallback(async ({ showSpinner = false } = {}) => {
    if (showSpinner) setLoading(true);
    try {
      const [ovRes, usersRes] = await Promise.all([
        adminService.getOverview(),
        adminService.getUsers(),
      ]);
      setOverview(ovRes);
      setUsers(usersRes.users || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin dashboard');
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [ovRes, usersRes] = await Promise.all([
          adminService.getOverview(),
          adminService.getUsers(),
        ]);
        if (!active) return;
        setOverview(ovRes);
        setUsers(usersRes.users || []);
        setError('');
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load admin dashboard');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSyncFeed = async () => {
    setSyncing(true);
    try {
      await adminService.syncLiveFeed();
      setLastSyncAt(new Date().toISOString());
      await fetchDashboardData({ showSpinner: false });
      toast({ message: 'Live feed sync completed', tone: 'success' });
    } catch (err) {
      toast({
        message: err.response?.data?.message || 'Live feed sync failed',
        tone: 'error',
      });
    } finally {
      setSyncing(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'all' && String(u.role || '').toLowerCase() !== roleFilter) {
      return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${u.name || ''} ${u.email || ''} ${u.location || ''} ${u.userType || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const stats = overview?.stats;

  return (
    <div className="space-y-6 text-left">
      <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-ink">
            Admin Control Dashboard
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Dedicated admin view for user checks, mandi snapshots, and live feed operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" loading={syncing} onClick={handleSyncFeed}>
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            {syncing ? 'Syncing...' : 'Sync Live Feed'}
          </Button>
          <Link to="/admin">
            <Button variant="ghost" size="sm">
              <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
              CSV Import
            </Button>
          </Link>
        </div>
      </Reveal>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load admin dashboard"
          message={error}
          onRetry={() => fetchDashboardData({ showSpinner: true })}
        />
      ) : (
        <Reveal delay={0.04}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Users}
              label="Total Users"
              numericValue={stats?.totalUsers ?? 0}
              formatNumeric={(n) => Math.round(n).toLocaleString('en-IN')}
              subtext={`${stats?.adminUsers ?? 0} admin role`}
            />
            <StatCard
              icon={Sprout}
              label="Commodities"
              numericValue={stats?.commoditiesCount ?? 0}
              formatNumeric={(n) => Math.round(n).toLocaleString('en-IN')}
              subtext={`${(stats?.historyPointsCount ?? 0).toLocaleString('en-IN')} records`}
            />
            <StatCard
              icon={Database}
              label="Markets"
              numericValue={stats?.marketsCount ?? 0}
              formatNumeric={(n) => Math.round(n).toLocaleString('en-IN')}
              subtext={overview?.markets?.join(', ') || '—'}
            />
            <StatCard
              icon={Bell}
              label="Active Alerts"
              numericValue={stats?.activeAlerts ?? 0}
              formatNumeric={(n) => Math.round(n).toLocaleString('en-IN')}
              subtext={`${stats?.triggeredAlerts ?? 0} triggered`}
            />
          </div>
        </Reveal>
      )}

      {/* User Check Panel */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">User Check &amp; Directory</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Inspect registered accounts, roles, alert activity, and recent logins.
            </p>
          </div>
          <Badge tone="accent">{filteredUsers.length} matched</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <Input
              label="Search User"
              icon={Search}
              placeholder="Search by name, email, or district..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            label="Role Filter"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">All Roles</option>
            <option value="admin">Admin</option>
            <option value="user">User</option>
          </Select>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No matching users"
            description="Try clearing your search filter or changing the role filter."
            className="!py-8"
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface-subtle border-b border-line text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="py-2.5 px-3 font-medium">User</th>
                  <th className="py-2.5 px-3 font-medium">Role</th>
                  <th className="py-2.5 px-3 font-medium">Type</th>
                  <th className="py-2.5 px-3 font-medium text-right">Watchlist</th>
                  <th className="py-2.5 px-3 font-medium text-right">Active Alerts</th>
                  <th className="py-2.5 px-3 font-medium text-right">Last Login</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredUsers.map((u) => (
                  <tr key={u._id} className="hover:bg-surface-subtle/60 transition-colors">
                    <td className="py-2.5 px-3">
                      <p className="font-medium text-ink">{u.name || '—'}</p>
                      <p className="text-ink-muted">{u.email}</p>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <Badge tone={u.role === 'admin' ? 'accent' : 'neutral'}>{u.role}</Badge>
                    </td>
                    <td className="py-2.5 px-3 text-ink-secondary capitalize whitespace-nowrap">
                      {u.userType}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right tabular-nums whitespace-nowrap">
                      {u.watchlistCount}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right tabular-nums whitespace-nowrap">
                      {u.activeAlerts}
                    </td>
                    <td className="py-2.5 px-3 text-ink-muted text-right whitespace-nowrap">
                      {u.lastLoginAt ? formatRelativeTime(u.lastLoginAt) : 'Never'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Latest Commodities Strip */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-accent" aria-hidden="true" />
            <h2 className="text-base font-semibold text-ink">Latest Commodity Rates</h2>
          </div>
          <span className="text-xs text-ink-muted">
            {lastSyncAt ? `Synced ${formatRelativeTime(lastSyncAt)}` : 'Auto-sync every 6h'}
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-xs text-left">
            <thead className="bg-surface-subtle border-b border-line text-[11px] uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="py-2.5 px-3 font-medium">Commodity</th>
                <th className="py-2.5 px-3 font-medium">Market</th>
                <th className="py-2.5 px-3 font-medium text-right">Price</th>
                <th className="py-2.5 px-3 font-medium text-right">Delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(overview?.recentCommodities || []).slice(0, 6).map((c) => {
                const d = Number(c.deltaPercent || 0);
                return (
                  <tr key={c._id} className="hover:bg-surface-subtle/60">
                    <td className="py-2.5 px-3 font-medium text-ink">
                      <Link to={`/commodities/${c._id}`} className="hover:text-accent hover:underline">
                        {c.name}
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 text-ink-secondary">{c.activeMarket}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-right tabular-nums">
                      {formatINR(c.currentPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <Badge tone={d > 0 ? 'up' : d < 0 ? 'down' : 'flat'}>
                        {formatDeltaPercent(d)}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}