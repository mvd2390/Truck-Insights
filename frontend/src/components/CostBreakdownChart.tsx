import type { FleetTotals, TruckSummary } from '../api/types';
import { formatCurrency } from '../formatters';

type BreakdownSource = FleetTotals | TruckSummary;

const rows = [
  ['Fuel', 'total_fuel_cost'],
  ['Repairs', 'allocated_repair_cost'],
  ['Maintenance', 'allocated_maintenance_cost'],
  ['Tyres', 'allocated_tyre_cost'],
  ['Other', 'allocated_other_cost'],
  ['Insurance', 'allocated_insurance_cost'],
  ['Finance', 'allocated_finance_cost'],
  ['License', 'allocated_license_cost'],
] as const;

export function CostBreakdownChart({ source }: { source: BreakdownSource }) {
  const values = rows.map(([label, key]) => ({ label, value: Number(source[key] ?? 0) }));
  const max = Math.max(...values.map((item) => item.value), 1);

  return (
    <div className="breakdown-list">
      {values.map((item) => (
        <div className="breakdown-row" key={item.label}>
          <span>{item.label}</span>
          <div className="breakdown-track"><div style={{ width: `${Math.max((item.value / max) * 100, item.value > 0 ? 3 : 0)}%` }} /></div>
          <strong>{formatCurrency(item.value)}</strong>
        </div>
      ))}
    </div>
  );
}
