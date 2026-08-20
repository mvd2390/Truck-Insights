import type { AlertItem, Driver, MonthlyTrendPoint, Truck, TruckSummary } from '../api/types';
import { CostBreakdownChart } from './CostBreakdownChart';
import { TrendChart } from './TrendChart';
import { driverLabel, formatCurrency, formatKm, formatPerKm } from '../formatters';
import { truckColorStyle } from '../truckColors';

interface TruckDetailPanelProps {
  truck: Truck | null;
  summary: TruckSummary | null;
  trends: MonthlyTrendPoint[];
  alerts: AlertItem[];
  drivers: Driver[];
  onClose: () => void;
}

export function TruckDetailPanel({ truck, summary, trends, alerts, drivers, onClose }: TruckDetailPanelProps) {
  if (!truck || !summary) return null;

  return (
    <section className="content-panel detail-panel truck-accent" style={truckColorStyle(truck)}>
      <div className="section-title">
        <div>
          <h3><span className="truck-dot" />{truck.license_plate} details</h3>
          <p>{truck.fleet_number ?? 'No fleet number'} / {driverLabel(drivers, truck.current_driver_id)}</p>
        </div>
        <button className="secondary-button" onClick={onClose} type="button">Close</button>
      </div>
      <div className="detail-grid">
        <span>VIN <strong>{truck.vin_number}</strong></span>
        <span>Running/km <strong>{formatPerKm(summary.running_cost_per_km)}</strong></span>
        <span>Total/km <strong>{formatPerKm(summary.total_cost_per_km)}</strong></span>
        <span>Total km <strong>{formatKm(summary.total_trip_km)}</strong></span>
        <span>Trips <strong>{summary.trip_count ?? 0}</strong></span>
        <span>Fuel liters <strong>{summary.total_fuel_liters ?? 0}</strong></span>
        <span>Fuel cost <strong>{formatCurrency(summary.total_fuel_cost)}</strong></span>
        <span>L/100km <strong>{summary.fuel_consumption_l_per_100km?.toFixed(1) ?? 'N/A'}</strong></span>
        <span>Km/L <strong>{summary.fuel_consumption_km_per_liter?.toFixed(2) ?? 'N/A'}</strong></span>
      </div>
      <div className="panel-grid two">
        <div>
          <div className="section-title compact-title"><h3>Monthly trend</h3></div>
          <TrendChart points={trends} />
        </div>
        <div>
          <div className="section-title compact-title"><h3>Cost breakdown</h3></div>
          <CostBreakdownChart source={summary} />
          <div className="section-title compact-title"><h3>Recent alerts</h3></div>
          {alerts.length ? alerts.map((alert) => <p className="mini-alert" key={alert.stable_key}>{alert.severity}: {alert.title}</p>) : <p className="empty-insight">No truck-specific alerts.</p>}
        </div>
      </div>
    </section>
  );
}
