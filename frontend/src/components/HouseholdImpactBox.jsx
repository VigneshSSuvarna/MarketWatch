import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Calculator } from 'lucide-react';
import { Card, Input, Select } from './ui';
import { AnimatedNumber } from './motion';
import { useAuth } from '../context/AuthContext';
import { DURATIONS, EASINGS } from '../lib/motion';
import { formatINR } from '../utils/formatters';

export default function HouseholdImpactBox({
  commodityName,
  unit = 'Quintal',
  currentPrice = 0,
  projectedPrice = null,
  horizon = 7,
}) {
  const { user } = useAuth();
  const prefersReduced = useReducedMotion();
  const [quantity, setQuantity] = useState('10');
  const [inputUnit, setInputUnit] = useState(() =>
    user?.preferences?.unitPreference === 'quintal' ? 'quintal' : 'kg'
  );

  const estimate = useMemo(() => {
    const qty = Number(quantity);
    const curr = Number(currentPrice);
    const proj = projectedPrice != null ? Number(projectedPrice) : NaN;

    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(curr) || !Number.isFinite(proj)) {
      return null;
    }

    const isQuintalBase = String(unit).toLowerCase() === 'quintal';
    let factor = 1;
    if (isQuintalBase && inputUnit === 'kg') factor = 0.01;
    if (!isQuintalBase && inputUnit === 'quintal') factor = 100;

    const qtyInBaseUnit = qty * factor;
    const currentSpend = qtyInBaseUnit * curr;
    const projectedSpend = qtyInBaseUnit * proj;
    const diff = projectedSpend - currentSpend;
    const maxSpend = Math.max(currentSpend, projectedSpend, 1);

    return {
      currentSpend,
      projectedSpend,
      diff,
      currentPct: (currentSpend / maxSpend) * 100,
      projectedPct: (projectedSpend / maxSpend) * 100,
    };
  }, [quantity, inputUnit, unit, currentPrice, projectedPrice]);

  return (
    <div className="rounded-card p-[1px] bg-gradient-to-br from-accent/35 via-line to-up/30">
      <Card className="space-y-4 !border-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-ink">Household Impact Estimator</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Estimate monthly spend impact for {commodityName} based on the {horizon}-day forecast.
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-accent-soft border border-accent/20 text-accent flex items-center justify-center shrink-0">
            <Calculator className="w-4 h-4" aria-hidden="true" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Monthly Consumption"
            type="number"
            min="0.1"
            step="0.5"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
          <Select
            label="Quantity Unit"
            value={inputUnit}
            onChange={(e) => setInputUnit(e.target.value)}
          >
            <option value="kg">Kilograms (kg)</option>
            <option value="quintal">Quintals (100 kg)</option>
          </Select>
        </div>

        {projectedPrice == null ? (
          <p className="text-xs text-ink-muted">
            Forecast price is needed to calculate projected monthly spend difference.
          </p>
        ) : estimate ? (
          <div className="rounded-xl border border-line bg-surface-subtle p-3.5 space-y-3 text-xs">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Current Monthly Cost</span>
                <AnimatedNumber
                  value={estimate.currentSpend}
                  format={(n) => formatINR(n, { decimals: true })}
                  className="font-semibold text-ink"
                />
              </div>
              <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden">
                <motion.div
                  initial={prefersReduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: DURATIONS.slow, ease: EASINGS.easeOut }}
                  style={{ width: `${estimate.currentPct}%`, transformOrigin: 'left center' }}
                  className="h-full rounded-full bg-ink-muted/60"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Projected Monthly Cost</span>
                <AnimatedNumber
                  value={estimate.projectedSpend}
                  format={(n) => formatINR(n, { decimals: true })}
                  className="font-semibold text-ink"
                />
              </div>
              <div className="h-1.5 w-full rounded-full bg-surface-elevated overflow-hidden">
                <motion.div
                  initial={prefersReduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: DURATIONS.slow, ease: EASINGS.easeOut }}
                  style={{ width: `${estimate.projectedPct}%`, transformOrigin: 'left center' }}
                  className="h-full rounded-full bg-accent"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-line">
              <span className="font-medium text-ink-secondary">Est. Monthly Difference</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  estimate.diff > 0 ? 'text-down' : estimate.diff < 0 ? 'text-up' : 'text-ink'
                }`}
              >
                {estimate.diff > 0 ? '+' : ''}
                <AnimatedNumber
                  value={estimate.diff}
                  format={(n) => formatINR(n, { decimals: true })}
                />
              </span>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
