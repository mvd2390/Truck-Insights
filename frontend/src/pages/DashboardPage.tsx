import { FormEvent, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import type { AlertListResponse, Driver, FleetSummary, MonthlyTrendPoint, Truck, TruckSummary } from '../api/types';
import { AlertList } from '../components/AlertList';
import { CostBreakdownChart } from '../components/CostBreakdownChart';
import { DataTable } from '../components/DataTable';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { StatCard } from '../components/StatCard';
import { TrendChart } from '../components/TrendChart';
import { TruckDetailPanel } from '../components/TruckDetailPanel';
import { markDashboardRefreshed, subscribeToDataChanges } from '../dataRefresh';
import { formatCurrency, formatKm, formatNumber, formatPerKm } from '../formatters';
import { truckColorStyle } from '../truckColors';
import type { OperationsTab } from './OperationsPage';

interface DashboardPageProps {
  onNavigate?: (page: 'dashboard' | 'operations' | 'reports' | 'settings' | 'audit-log', tab?: OperationsTab) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const [data, setData] = useState<FleetSummary | null>(null);
  const [trends, setTrends] = useState<MonthlyTrendPoint[]>([]);
  const [alerts, setAlerts] = useState<AlertListResponse | null>(null);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [selectedTruckId, setSelectedTruckId] = useState<number | null>(null);
  const [selectedTruckSummary, setSelectedTruckSummary] = useState<TruckSummary | null>(null);
  const [selectedTruckTrends, setSelectedTruckTrends] = useState<MonthlyTrendPoint[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({ date_from: '', date_to: '' });
  const [appliedFilters, setAppliedFilters] = useState({ date_from: '', date_to: '' });
  const [refreshTick, setRefreshTick] = useState(0);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const filterPayload = {
      date_from: appliedFilters.date_from || undefined,
      date_to: appliedFilters.date_to || undefined,
    };
    Promise.all([
      api.getFleetSummary(filterPayload),
      api.getFleetMonthlyTrends({ months: 6, date_to: appliedFilters.date_to || undefined }),
      api.getAlerts(filterPayload),
      api.trucks.list(),
      api.drivers.list(),
    ])
      .then(([summary, trendRows, alertRows, truckRows, driverRows]) => {
        if (cancelled) return;
        setData(summary);
        setTrends(trendRows);
        setAlerts(alertRows);
        setTrucks(truckRows);
        setDrivers(driverRows);
        const refreshedAt = Date.now();
        setLastUpdatedAt(refreshedAt);
        markDashboardRefreshed(refreshedAt);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [appliedFilters, refreshTick]);

  useEffect(() => {
    const unsubscribe = subscribeToDataChanges(() => setRefreshTick((current) => current + 1));
    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (!document.hidden) setRefreshTick((current) => current + 1);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  useEffect(() => {
    if (selectedTruckId === null) return;
    let cancelled = false;
    setDetailLoading(true);
    const filterPayload = {
      date_from: appliedFilters.date_from || undefined,
      date_to: appliedFilters.date_to || undefined,
    };
    Promise.all([
      api.getTruckSummary(selectedTruckId, filterPayload),
      api.getTruckMonthlyTrends(selectedTruckId, { months: 6, date_to: appliedFilters.date_to || undefined }),
    ])
      .then(([summary, trendRows]) => {
        if (cancelled) return;
        setSelectedTruckSummary(summary);
        setSelectedTruckTrends(trendRows);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTruckId, appliedFilters]);

  const ranking = data?.ranking_by_running_cost_per_km ?? [];
  const bestTruck = ranking[0];
  const worstTruck = useMemo(() => {
    const rankedWithCost = ranking.filter((truck) => truck.running_cost_per_km !== null && truck.running_cost_per_km !== undefined);
    return rankedWithCost[rankedWithCost.length - 1];
  }, [ranking]);

  const applyFilters = (event: FormEvent) => {
    event.preventDefault();
    setSelectedTruckId(null);
    setSelectedTruckSummary(null);
    setAppliedFilters(filters);
  };

  const clearFilters = () => {
    setFilters({ date_from: '', date_to: '' });
    setSelectedTruckId(null);
    setSelectedTruckSummary(null);
    setAppliedFilters({ date_from: '', date_to: '' });
  };

  const refreshDashboard = () => {
    setRefreshTick((current) => current + 1);
  };

  if (loading) return <LoadingState label="Loading dashboard..." />;
  if (error && !data) return <ErrorState message={error} />;

  const totals = data?.fleet_totals ?? {};
  const timeframe = appliedFilters.date_from || appliedFilters.date_to
    ? `${appliedFilters.date_from || 'Start'} to ${appliedFilters.date_to || 'Today'}`
    : 'All time';
  const selectedTruck = trucks.find((truck) => truck.id === selectedTruckId) ?? null;
  const truckAlerts = alerts?.alerts.filter((alert) => alert.truck_id === selectedTruckId) ?? [];
  const needsGettingStarted = trucks.length === 0 || (totals.trip_count ?? 0) === 0;

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <h2>Dashboard</h2>
          <p>This period: fleet cost, alerts, and truck performance in one place.</p>
        </div>
        <div className="header-actions">
          <div className="summary-chip">{timeframe} / {formatNumber(data?.truck_summaries?.length ?? 0)} trucks</div>
          <button className="secondary-button" onClick={refreshDashboard} type="button">Refresh now</button>
          <span className="muted-meta">Last updated: {lastUpdatedAt ? new Date(lastUpdatedAt).toLocaleTimeString() : 'N/A'}</span>
        </div>
      </header>

      {error ? <ErrorState message={error} /> : null}

      <section className="content-panel">
        <form className="filter-bar" onSubmit={applyFilters}>
          <label>Date from<input type="date" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} /></label>
          <label>Date to<input type="date" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} /></label>
          <button className="primary-button" type="submit">Apply filters</button>
          <button className="secondary-button" onClick={clearFilters} type="button">Clear filters</button>
        </form>
      </section>

      <section className="stat-grid">
        <StatCard label="Fleet running cost/km" value={formatPerKm(totals.running_cost_per_km)} detail="Fuel, repairs, tyres, maintenance, and other running costs" tone="blue" />
        <StatCard label="Fleet total cost/km" value={formatPerKm(totals.total_cost_per_km)} detail="Includes insurance, license, and active finance" tone="purple" />
        <StatCard label="Total km" value={formatKm(totals.total_trip_km)} />
        <StatCard label="Total vehicle cost" value={formatCurrency(totals.total_cost_total)} />
        <StatCard label="Running total" value={formatCurrency(totals.running_cost_total)} />
        <StatCard label="Fuel cost" value={formatCurrency(totals.total_fuel_cost)} />
        <StatCard label="Trips" value={formatNumber(totals.trip_count)} />
        <StatCard label="Alerts needing attention" value={formatNumber(alerts?.count)} detail={`${alerts?.severity_counts.critical ?? 0} critical`} />
      </section>

      <section className="insight-row">
        <div className="insight-panel truck-accent" style={truckColorStyle(bestTruck)}><span>Best truck by running cost/km</span><strong>{bestTruck ? `${bestTruck.license_plate ?? bestTruck.truck_id}` : 'N/A'}</strong><small>{formatPerKm(bestTruck?.running_cost_per_km)}</small></div>
        <div className="insight-panel truck-accent" style={truckColorStyle(worstTruck)}><span>Highest cost truck</span><strong>{worstTruck ? `${worstTruck.license_plate ?? worstTruck.truck_id}` : 'N/A'}</strong><small>{formatPerKm(worstTruck?.running_cost_per_km)}</small></div>
      </section>

      <section className="content-panel quick-actions-panel">
        <div className="section-title"><h3>Quick Actions</h3><p>Jump straight into the daily work.</p></div>
        <div className="quick-actions">
          <button className="primary-button" onClick={() => onNavigate?.('operations', 'trips')} type="button">Add Trip</button>
          <button className="secondary-button" onClick={() => onNavigate?.('operations', 'fuel')} type="button">Add Fuel</button>
          <button className="secondary-button" onClick={() => onNavigate?.('operations', 'costs')} type="button">Add Cost</button>
          <button className="secondary-button" onClick={() => onNavigate?.('operations', 'allowances')} type="button">Add Allowance</button>
          <button className="secondary-button" onClick={() => onNavigate?.('operations', 'trucks')} type="button">Manage Trucks</button>
          <button className="secondary-button" onClick={() => onNavigate?.('reports')} type="button">Create Monthly Report</button>
        </div>
      </section>

      {needsGettingStarted ? <section className="content-panel getting-started-card"><div className="section-title"><h3>Getting started</h3><p>Start by adding trucks, drivers, and routes. Then add trips, fuel, and costs. The dashboard will calculate cost per kilometer automatically.</p></div></section> : null}

      <section className="panel-grid two">
        <div className="content-panel">
          <div className="section-title"><h3>Monthly fleet trend</h3><p>Running cost, total cost, and distance over time.</p></div>
          <TrendChart points={trends} />
        </div>
        <div className="content-panel">
          <div className="section-title"><h3>Main cost drivers</h3><p>This period: where the money went.</p></div>
          <CostBreakdownChart source={totals} />
        </div>
      </section>

      <section className="content-panel">
        <div className="section-title"><h3>Alerts needing attention</h3><p>Items to review before trusting this period.</p></div>
        <AlertList alerts={alerts?.alerts ?? []} trucks={data?.truck_summaries ?? []} />
      </section>

      {detailLoading ? <LoadingState label="Loading truck detail..." /> : null}
      <TruckDetailPanel
        truck={selectedTruck}
        summary={selectedTruckSummary}
        trends={selectedTruckTrends}
        alerts={truckAlerts}
        drivers={drivers}
        onClose={() => {
          setSelectedTruckId(null);
          setSelectedTruckSummary(null);
        }}
      />

      <section className="content-panel">
        <div className="section-title"><h3>Truck ranking</h3><p>Best running cost/km first. Trucks with no data appear last.</p></div>
        <DataTable emptyMessage="No truck ranking yet. Add trips, fuel, and costs to calculate ranking." rows={ranking} columns={[{ key: 'truck', header: 'Truck', render: (row) => <span className="truck-label" style={truckColorStyle(row)}><span className="truck-dot" />{row.license_plate ?? `Truck ${row.truck_id}`}</span> }, { key: 'vin', header: 'VIN', render: (row) => row.vin_number ?? 'N/A' }, { key: 'km', header: 'Distance', align: 'right', render: (row) => formatKm(row.total_trip_km) }, { key: 'running', header: 'Running N$/km', align: 'right', render: (row) => formatPerKm(row.running_cost_per_km) }, { key: 'total', header: 'Total N$/km', align: 'right', render: (row) => formatPerKm(row.total_cost_per_km) }, { key: 'fuel', header: 'Fuel L/100km', align: 'right', render: (row) => row.fuel_consumption_l_per_100km?.toFixed(1) ?? 'N/A' }, { key: 'trips', header: 'Trips', align: 'right', render: (row) => formatNumber(row.trip_count) }, { key: 'action', header: 'Action', render: (row) => <button className="small-button" onClick={() => setSelectedTruckId(row.truck_id)} type="button">View details</button> }]} />
      </section>
    </div>
  );
}
