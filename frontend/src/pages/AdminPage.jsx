import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  Bell,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  RefreshCw,
  Sprout,
  Upload,
  Users,
  X,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import { adminService } from '../services/adminService';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
  StatCardSkeleton,
  Tabs,
  useToast,
} from '../components/ui';
import { Reveal } from '../components/motion';
import { DURATIONS, EASINGS, SPRINGS, fadeUp } from '../lib/motion';
import { formatDeltaPercent, formatINR, formatRelativeTime } from '../utils/formatters';

function getNextSixHourRunLabel() {
  const now = new Date();
  const next = new Date(now);
  const nextHour = (Math.floor(now.getHours() / 6) + 1) * 6;
  next.setHours(nextHour, 0, 0, 0);
  return next.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function AdminPage() {
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();
  const inputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [overviewError, setOverviewError] = useState('');
  const [syncingFeed, setSyncingFeed] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState(null);

  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [retrainModels, setRetrainModels] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [result, setResult] = useState(null);

  const refreshOverview = useCallback(async () => {
    try {
      const data = await adminService.getOverview();
      setOverview(data);
      setOverviewError('');
    } catch (err) {
      setOverviewError(err.response?.data?.message || 'Failed to load admin overview');
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await adminService.getOverview();
        if (!active) return;
        setOverview(data);
        setOverviewError('');
      } catch (err) {
        if (!active) return;
        setOverviewError(err.response?.data?.message || 'Failed to load admin overview');
      } finally {
        if (active) setLoadingOverview(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleRetryOverview = async () => {
    setLoadingOverview(true);
    await refreshOverview();
    setLoadingOverview(false);
  };

  const handleSyncFeed = async () => {
    setSyncingFeed(true);
    try {
      await adminService.syncLiveFeed();
      setLastSyncAt(new Date().toISOString());
      await refreshOverview();
      toast({ message: 'Live mandi feed sync completed', tone: 'success' });
    } catch (err) {
      toast({
        message: err.response?.data?.message || 'Live feed sync failed',
        tone: 'error',
      });
    } finally {
      setSyncingFeed(false);
    }
  };

  const selectFile = (selected) => {
    setUploadError('');
    setResult(null);
    if (!selected) {
      setFile(null);
      return;
    }
    if (!selected.name.toLowerCase().endsWith('.csv')) {
      setUploadError('Please select a valid .csv file.');
      setFile(null);
      return;
    }
    setFile(selected);
  };

  const handleFileChange = (e) => {
    selectFile(e.target.files?.[0] || null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) selectFile(dropped);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setUploadError('Choose a .csv file first.');
      return;
    }

    setUploading(true);
    setUploadError('');
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await adminService.importCsv(formData, { retrain: retrainModels });
      setResult(res);
      await refreshOverview();
      toast({ message: 'CSV import completed', tone: 'success' });
    } catch (err) {
      setUploadError(err.response?.data?.message || 'CSV upload failed');
    } finally {
      setUploading(false);
    }
  };

  const stats = overview?.stats;
  const summary = result?.summary;
  const nextRunLabel = getNextSixHourRunLabel();

  return (
    <div className="space-y-6 text-left">
      {/* Header Strip */}
      <Reveal className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-ink">
              Admin Dashboard
            </h1>
            <Badge tone="accent">{stats?.commoditiesCount ?? 0} Crops</Badge>
          </div>
          <p className="text-xs sm:text-sm text-ink-muted">
            Monitor commodities, mandis, active alerts, live feed syncs, and bulk CSV imports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            loading={syncingFeed}
            onClick={handleSyncFeed}
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            {syncingFeed ? 'Syncing...' : 'Sync Live Feed'}
          </Button>
          <Link to="/dashboard" className="relative z-10">
            <Button variant="ghost" size="sm">
              View Dashboard →
            </Button>
          </Link>
        </div>
      </Reveal>

      {loadingOverview ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>
      ) : overviewError ? (
        <ErrorState
          title="Could not load admin stats"
          message={overviewError}
          onRetry={handleRetryOverview}
        />
      ) : (
        <Reveal delay={0.04}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Sprout}
              label="Commodities"
              numericValue={stats?.commoditiesCount ?? 0}
              formatNumeric={(n) => Math.round(n).toLocaleString('en-IN')}
              subtext={`${(stats?.historyPointsCount ?? 0).toLocaleString('en-IN')} history points`}
            />
            <StatCard
              icon={Database}
              label="Active Mandis"
              numericValue={stats?.marketsCount ?? 0}
              formatNumeric={(n) => Math.round(n).toLocaleString('en-IN')}
              subtext={overview?.markets?.slice(0, 3).join(', ') || 'No markets'}
            />
            <StatCard
              icon={Users}
              label="Registered Users"
              numericValue={stats?.totalUsers ?? 0}
              formatNumeric={(n) => Math.round(n).toLocaleString('en-IN')}
              subtext={`${stats?.adminUsers ?? 0} admin account(s)`}
            />
            <StatCard
              icon={Bell}
              label="Active Alerts"
              numericValue={stats?.activeAlerts ?? 0}
              formatNumeric={(n) => Math.round(n).toLocaleString('en-IN')}
              subtext={`${stats?.triggeredAlerts ?? 0} triggered total`}
            />
          </div>
        </Reveal>
      )}

      <Reveal delay={0.07}>
        <Card padding="p-4" className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <Activity className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
            <span className="font-medium text-ink">Feed &amp; Ingestion Status:</span>
            <Badge tone={syncingFeed ? 'warn' : 'up'}>
              {syncingFeed ? 'Syncing Now' : 'Cron Active · Every 6h'}
            </Badge>
            <span className="font-mono text-[11px] text-ink-muted">0 */6 * * *</span>
            <span className="text-ink-muted">· Next run ~{nextRunLabel}</span>
            {lastSyncAt && (
              <span className="text-ink-secondary">
                · Last manual sync {formatRelativeTime(lastSyncAt)}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(overview?.markets || []).map((mkt) => (
              <Badge key={mkt} tone="neutral">
                {mkt}
              </Badge>
            ))}
          </div>
        </Card>
      </Reveal>

      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        ariaLabel="Admin Dashboard Sections"
        tabs={[
          { value: 'overview', label: 'Overview & Users', icon: LayoutDashboard },
          {
            value: 'import',
            label: 'Bulk CSV Import',
            icon: FileSpreadsheet,
            badge: summary ? `${summary.importedRows}` : null,
          },
        ]}
      />

      {activeTab === 'overview' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-ink">Commodity Snapshots</h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Latest modal prices and update timestamps across tracked crops.
                </p>
              </div>
              <Badge tone="accent">{overview?.recentCommodities?.length || 0} tracked</Badge>
            </div>

            {loadingOverview ? (
              <div className="space-y-2.5">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : !(overview?.recentCommodities?.length) ? (
              <EmptyState
                icon={Sprout}
                title="No commodities yet"
                description="Import a mandi CSV file or run a live feed sync to populate commodities."
                className="!py-8"
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-xs text-left">
                  <thead className="bg-surface-subtle border-b border-line text-[11px] uppercase tracking-wider text-ink-muted">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Commodity</th>
                      <th className="py-2.5 px-3 font-medium">Market</th>
                      <th className="py-2.5 px-3 font-medium text-right">Current</th>
                      <th className="py-2.5 px-3 font-medium text-right">Change</th>
                      <th className="py-2.5 px-3 font-medium text-right">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {overview.recentCommodities.map((c) => {
                      const d = Number(c.deltaPercent || 0);
                      const tone = d > 0 ? 'up' : d < 0 ? 'down' : 'flat';
                      return (
                        <tr key={c._id} className="hover:bg-surface-subtle/60 transition-colors">
                          <td className="py-2.5 px-3 font-medium text-ink whitespace-nowrap">
                            <Link
                              to={`/commodities/${c._id}`}
                              className="hover:text-accent hover:underline"
                            >
                              {c.name}
                            </Link>
                          </td>
                          <td className="py-2.5 px-3 text-ink-secondary whitespace-nowrap">
                            {c.activeMarket}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-semibold text-ink text-right tabular-nums whitespace-nowrap">
                            {formatINR(c.currentPrice)}
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <Badge tone={tone}>{formatDeltaPercent(d)}</Badge>
                          </td>
                          <td className="py-2.5 px-3 text-ink-muted text-right whitespace-nowrap">
                            {c.updatedAt ? formatRelativeTime(c.updatedAt) : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-ink">Recent Users</h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Latest accounts registered on MarketWatch.
                </p>
              </div>
              <Badge tone="neutral">{stats?.totalUsers ?? 0} total</Badge>
            </div>

            {loadingOverview ? (
              <div className="space-y-2.5">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : !(overview?.recentUsers?.length) ? (
              <EmptyState
                icon={Users}
                title="No users found"
                description="Registered accounts will appear here."
                className="!py-8"
              />
            ) : (
              <div className="divide-y divide-line rounded-xl border border-line bg-surface-subtle/40">
                {overview.recentUsers.map((u) => (
                  <div
                    key={u._id}
                    className="p-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-ink truncate">{u.name || u.email}</p>
                      <p className="text-ink-muted truncate">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge tone={u.role === 'admin' ? 'accent' : 'neutral'}>{u.role}</Badge>
                      <span className="text-[11px] text-ink-muted">
                        {u.createdAt ? formatRelativeTime(u.createdAt) : '—'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          <Card>
            <form onSubmit={handleUpload} className="space-y-5">
              <motion.div
                animate={dragActive && !prefersReduced ? { scale: 1.01 } : { scale: 1 }}
                transition={SPRINGS.snappy}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    inputRef.current?.click();
                  }
                }}
                aria-label="Upload mandi CSV file"
                className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors cursor-pointer ${
                  dragActive
                    ? 'border-accent bg-accent-soft'
                    : 'border-line-strong bg-surface-subtle/60 hover:border-accent/60'
                }`}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <motion.div
                  animate={dragActive && !prefersReduced ? { y: -3 } : { y: 0 }}
                  transition={SPRINGS.snappy}
                  className="mx-auto w-11 h-11 rounded-2xl bg-accent-soft border border-accent/25 text-accent flex items-center justify-center mb-3"
                >
                  <Upload className="w-5 h-5" aria-hidden="true" />
                </motion.div>
                <p className="text-sm font-medium text-ink">
                  Drop your mandi CSV file here, or <span className="text-accent">browse</span>
                </p>
                <p className="text-xs text-ink-muted mt-1">
                  Supports .csv files up to standard AGMARKNET format
                </p>
              </motion.div>

              <AnimatePresence>
                {file && (
                  <motion.div
                    variants={fadeUp}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-elevated px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileSpreadsheet className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                      <span className="text-xs font-medium text-ink truncate">{file.name}</span>
                      <Badge tone="neutral">{(file.size / 1024).toFixed(1)} KB</Badge>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectFile(null)}
                      aria-label="Remove selected CSV file"
                      className="p-1 rounded-md text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {uploading && (
                <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden">
                  <motion.div
                    initial={{ x: '-100%' }}
                    animate={prefersReduced ? { x: '0%' } : { x: ['-100%', '100%'] }}
                    transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                    className="h-full w-1/2 rounded-full bg-accent"
                  />
                </div>
              )}

              <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-ink-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={retrainModels}
                  onChange={(e) => setRetrainModels(e.target.checked)}
                  className="w-4 h-4 rounded border-line-strong accent-accent cursor-pointer"
                />
                <span>
                  Trigger ML service model retrain after import (
                  <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-surface-elevated">
                    POST /train
                  </code>
                  )
                </span>
              </label>

              <div className="pt-1">
                <Button type="submit" loading={uploading} disabled={!file}>
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  {uploading ? 'Importing CSV...' : 'Upload & Import CSV'}
                </Button>
              </div>
            </form>
          </Card>

          {uploadError && <ErrorState title="Import failed" message={uploadError} />}

          <AnimatePresence>
            {summary && (
              <motion.div variants={fadeUp} initial="hidden" animate="visible" exit="exit">
                <Card className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <motion.span
                        initial={prefersReduced ? false : { scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={SPRINGS.bouncy}
                        className="inline-flex"
                      >
                        <CheckCircle2 className="w-5 h-5 text-up shrink-0" aria-hidden="true" />
                      </motion.span>
                      <h2 className="text-base font-semibold text-ink">{result.message}</h2>
                    </div>
                    <Badge tone="up">
                      {summary.commoditiesUpdated} commodity document(s) updated
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                      <p className="text-[11px] uppercase tracking-wider text-ink-muted">Total Rows</p>
                      <p className="text-xl font-semibold font-mono text-ink mt-1 tabular-nums">
                        {summary.totalRows}
                      </p>
                    </div>
                    <div className="rounded-xl border border-up/25 bg-up-soft p-3.5">
                      <p className="text-[11px] uppercase tracking-wider text-up">Imported</p>
                      <p className="text-xl font-semibold font-mono text-up mt-1 tabular-nums">
                        {summary.importedRows}
                      </p>
                    </div>
                    <div className="rounded-xl border border-warn/25 bg-warn-soft p-3.5">
                      <p className="text-[11px] uppercase tracking-wider text-warn">Skipped</p>
                      <p className="text-xl font-semibold font-mono text-warn mt-1 tabular-nums">
                        {summary.skippedRows}
                      </p>
                    </div>
                    <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                      <p className="text-[11px] uppercase tracking-wider text-ink-muted">Markets</p>
                      <p className="text-xl font-semibold font-mono text-ink mt-1 tabular-nums">
                        {summary.affectedMarkets?.length || 0}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                      <p className="text-ink-muted font-medium uppercase tracking-wider text-[11px] mb-1.5">
                        Affected Commodities
                      </p>
                      <p className="text-ink-secondary leading-relaxed">
                        {summary.affectedCommodities?.length
                          ? summary.affectedCommodities.join(', ')
                          : 'None'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                      <p className="text-ink-muted font-medium uppercase tracking-wider text-[11px] mb-1.5">
                        Affected Markets
                      </p>
                      <p className="text-ink-secondary leading-relaxed">
                        {summary.affectedMarkets?.length ? summary.affectedMarkets.join(', ') : 'None'}
                      </p>
                    </div>
                  </div>

                  {summary.errors?.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-warn">
                        Row Warnings / Skipped Entries ({summary.errors.length} shown)
                      </p>
                      <div className="overflow-x-auto rounded-xl border border-warn/30 bg-warn-soft/50 max-h-56 overflow-y-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="border-b border-warn/25 text-[11px] uppercase tracking-wider text-warn">
                            <tr>
                              <th className="py-2 px-3 font-medium">Row</th>
                              <th className="py-2 px-3 font-medium">Reason</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-warn/15">
                            {summary.errors.map((errItem, i) => (
                              <motion.tr
                                key={`${errItem.row}-${i}`}
                                initial={prefersReduced ? false : { opacity: 0, x: -6 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{
                                  duration: DURATIONS.fast,
                                  delay: prefersReduced ? 0 : Math.min(i * 0.025, 0.2),
                                  ease: EASINGS.easeOut,
                                }}
                              >
                                <td className="py-2 px-3 font-mono text-ink whitespace-nowrap">
                                  #{errItem.row}
                                </td>
                                <td className="py-2 px-3 text-ink-secondary">{errItem.reason}</td>
                              </motion.tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}