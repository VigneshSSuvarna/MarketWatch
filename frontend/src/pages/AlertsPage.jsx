import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { alertService } from '../services/alertService';
import { commodityService } from '../services/commodityService';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Skeleton,
  useToast,
} from '../components/ui';
import { formatDate, formatINR } from '../utils/formatters';

function getAlertStatus(alert) {
  if (alert.triggeredAt) {
    return { label: 'Triggered', tone: 'warning' };
  }
  if (alert.isActive) {
    return { label: 'Active', tone: 'up' };
  }
  return { label: 'Paused', tone: 'flat' };
}

export default function AlertsPage() {
  const { toast } = useToast();

  const [alerts, setAlerts] = useState([]);
  const [commodities, setCommodities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCommodityId, setSelectedCommodityId] = useState('');
  const [selectedMarket, setSelectedMarket] = useState('');
  const [condition, setCondition] = useState('above');
  const [targetPrice, setTargetPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [alertsRes, commRes] = await Promise.all([
        alertService.getAll(),
        commodityService.getAll(),
      ]);
      const list = alertsRes.alerts || [];
      const commList = commRes.commodities || [];

      setAlerts(list);
      setCommodities(commList);

      if (commList.length > 0) {
        setSelectedCommodityId((prev) => {
          const exists = commList.some((c) => String(c._id) === String(prev));
          return exists ? prev : String(commList[0]._id);
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load price alerts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedCommodity = useMemo(
    () => commodities.find((c) => String(c._id) === String(selectedCommodityId)) || null,
    [commodities, selectedCommodityId]
  );

  const availableMarkets = useMemo(() => {
    const list = selectedCommodity?.markets || [];
    return list.map((m) => m.marketName).filter(Boolean);
  }, [selectedCommodity]);

  useEffect(() => {
    if (!availableMarkets.length) {
      setSelectedMarket('');
      return;
    }
    if (!availableMarkets.includes(selectedMarket)) {
      setSelectedMarket(availableMarkets[0]);
    }
  }, [availableMarkets, selectedMarket]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');

    const numericTarget = Number(targetPrice);
    if (!selectedCommodityId) {
      setFormError('Please select a commodity.');
      return;
    }
    if (!selectedMarket) {
      setFormError('Please select a mandi market.');
      return;
    }
    if (!Number.isFinite(numericTarget) || numericTarget <= 0) {
      setFormError('Enter a valid target price greater than ₹0.');
      return;
    }

    setSubmitting(true);
    try {
      await alertService.create({
        commodityId: selectedCommodityId,
        marketName: selectedMarket,
        condition,
        targetPrice: numericTarget,
      });
      setTargetPrice('');
      toast({ message: 'Price alert created', tone: 'success' });
      await loadData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create alert');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (alert) => {
    setBusyId(alert._id);
    try {
      await alertService.update(alert._id, { isActive: !alert.isActive });
      toast({
        message: !alert.isActive ? 'Alert resumed' : 'Alert paused',
        tone: 'info',
      });
      await loadData();
    } catch (err) {
      toast({
        message: err.response?.data?.message || 'Failed to update alert',
        tone: 'error',
      });
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (alertId) => {
    setBusyId(alertId);
    try {
      await alertService.remove(alertId);
      setAlerts((prev) => prev.filter((a) => String(a._id) !== String(alertId)));
      toast({ message: 'Alert deleted', tone: 'info' });
    } catch (err) {
      toast({
        message: err.response?.data?.message || 'Failed to delete alert',
        tone: 'error',
      });
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6 text-left">
      <div>
        <h1 className="text-2xl sm:text-[30px] font-semibold tracking-tight text-ink leading-tight">
          Price Alerts
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Set target modal price thresholds per mandi and track triggered alerts.
        </p>
      </div>

      {/* Create Alert Form */}
      <Card>
        <form onSubmit={handleCreate} className="space-y-4">
          <h2 className="text-base font-semibold text-ink">Create New Alert</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Select
              label="Commodity"
              value={selectedCommodityId}
              onChange={(e) => setSelectedCommodityId(e.target.value)}
            >
              {commodities.length === 0 ? (
                <option value="">No commodities available</option>
              ) : (
                commodities.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.category})
                  </option>
                ))
              )}
            </Select>

            <Select
              label="Mandi Market"
              value={selectedMarket}
              onChange={(e) => setSelectedMarket(e.target.value)}
              disabled={availableMarkets.length === 0}
            >
              {availableMarkets.length === 0 ? (
                <option value="">No markets</option>
              ) : (
                availableMarkets.map((mkt) => (
                  <option key={mkt} value={mkt}>
                    {mkt}
                  </option>
                ))
              )}
            </Select>

            <Select
              label="Condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            >
              <option value="above">Above target</option>
              <option value="below">Below target</option>
            </Select>

            <Input
              label="Target Price (₹ / Quintal)"
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 2500"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
            />
          </div>

          {formError && (
            <p className="text-xs text-down" role="alert">
              {formError}
            </p>
          )}

          <div className="pt-1">
            <Button type="submit" loading={submitting} disabled={!commodities.length}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Create Alert
            </Button>
          </div>
        </form>
      </Card>

      {/* Alerts List / Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-semibold text-ink">
            Your Alerts ({alerts.length})
          </h2>
          <Button variant="secondary" size="sm" onClick={loadData} disabled={loading}>
            Refresh Prices
          </Button>
        </div>

        {loading ? (
          <Card className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </Card>
        ) : error ? (
          <ErrorState title="Could not load alerts" message={error} onRetry={loadData} />
        ) : alerts.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No price alerts yet"
            description="Create an alert above to monitor when a commodity crosses your target price in a mandi."
          />
        ) : (
          <Card padding="p-0" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[680px]">
                <thead className="bg-surface-subtle border-b border-line text-[11px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    <th className="py-3 px-4 font-medium">Commodity &amp; Mandi</th>
                    <th className="py-3 px-4 font-medium">Condition</th>
                    <th className="py-3 px-4 font-medium text-right">Current Price</th>
                    <th className="py-3 px-4 font-medium text-right">Target Price</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {alerts.map((alert) => {
                    const status = getAlertStatus(alert);
                    const isBusy = busyId === alert._id;
                    return (
                      <tr key={alert._id} className="hover:bg-surface-elevated/60 transition">
                        <td className="py-3 px-4">
                          <span className="font-semibold text-ink block">
                            {alert.commodityName || 'Commodity'}
                          </span>
                          <span className="text-xs text-ink-muted">{alert.marketName}</span>
                        </td>
                        <td className="py-3 px-4 text-xs text-ink-secondary capitalize">
                          {alert.condition} target
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-ink tabular-nums">
                          {alert.currentPrice != null ? formatINR(alert.currentPrice) : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-accent tabular-nums">
                          {formatINR(alert.targetPrice)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col items-start gap-1">
                            <Badge tone={status.tone}>{status.label}</Badge>
                            {alert.triggeredAt && (
                              <span className="text-[11px] text-ink-muted">
                                {formatDate(alert.triggeredAt, {
                                  day: '2-digit',
                                  month: 'short',
                                })}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleToggleActive(alert)}
                            >
                              {alert.isActive ? (
                                <>
                                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                                  Pause
                                </>
                              ) : (
                                <>
                                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                                  Activate
                                </>
                              )}
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleDelete(alert._id)}
                              aria-label={`Delete alert for ${alert.commodityName || 'commodity'}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}