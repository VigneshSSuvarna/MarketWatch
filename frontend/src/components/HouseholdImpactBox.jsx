import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { Card, Input, Select } from './ui';
import { formatINR } from '../utils/formatters';

export default function HouseholdImpactBox({
  commodityName,
  unit = 'Quintal',
  currentPrice = 0,
  projectedPrice = null,
  horizon = 7,
}) {
  const [quantity, setQuantity] = useState('10');
  const [inputUnit, setInputUnit] = useState('kg');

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

    return {
      currentSpend,
      projectedSpend,
      diff,
    };
  }, [quantity, inputUnit, unit, currentPrice, projectedPrice]);

  return (
    <Card className="space-y-4">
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
        <div className="rounded-xl border border-line bg-surface-subtle p-3.5 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-ink-muted">Current Monthly Cost</span>
            <span className="font-mono font-semibold text-ink tabular-nums">
              {formatINR(estimate.currentSpend, { decimals: true })}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink-muted">Projected Monthly Cost</span>
            <span className="font-mono font-semibold text-ink tabular-nums">
              {formatINR(estimate.projectedSpend, { decimals: true })}
            </span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-line">
            <span className="font-medium text-ink-secondary">Est. Monthly Difference</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                estimate.diff > 0 ? 'text-down' : estimate.diff < 0 ? 'text-up' : 'text-ink'
              }`}
            >
              {estimate.diff > 0 ? '+' : ''}
              {formatINR(estimate.diff, { decimals: true })}
            </span>
          </div>
        </div>
      ) : null}
    </Card>
  );
}