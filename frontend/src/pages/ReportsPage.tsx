import { FormEvent, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { AlertItem, BackupDetail, BackupFileItem, Driver, ExportDetail, ExportFileItem, MonthlyDetailReport, MonthlyReportPreview, ReportSettings, RouteRecord, Truck, TruckMonthlyDetailReport, TruckSummary, TripSummary } from '../api/types';
import { DataTable } from '../components/DataTable';
import { ErrorState } from '../components/ErrorState';
import { FormStatus } from '../components/FormStatus';
import { LoadingState } from '../components/LoadingState';
import { StatCard } from '../components/StatCard';
import { subscribeToDataChanges } from '../dataRefresh';
import { driverLabel, formatCurrency, formatDate, formatKm, formatNumber, formatPerKm, routeLabel, truckLabel } from '../formatters';
import { truckColorStyle } from '../truckColors';

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;

const fallbackReportSettings: ReportSettings = {
  business_name: 'Truck Insights',
  business_address: '',
  business_phone: '',
  business_email: '',
  report_footer_note: 'Driver allowances are shown separately from vehicle running costs.',
  report_prepared_by: '',
};

function formatBytes(value: number) {
  if (value < 1024) return `${value} bytes`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function costRows(breakdown: Record<string, number> = {}): Array<[string, number | undefined]> {
  return [
    ['Fuel', breakdown.fuel],
    ['Repairs', breakdown.repairs],
    ['Maintenance', breakdown.maintenance],
    ['Tyres', breakdown.tyres],
    ['Other', breakdown.other],
    ['Insurance', breakdown.insurance],
    ['Finance', breakdown.finance],
    ['License', breakdown.license],
    ['Total running cost', breakdown.total_running_cost],
    ['Total vehicle cost', breakdown.total_vehicle_cost],
  ];
}

function reportSettings(settings?: ReportSettings): ReportSettings {
  return { ...fallbackReportSettings, ...(settings ?? {}) };
}

function businessName(settings?: ReportSettings) {
  const value = reportSettings(settings).business_name.trim();
  return value || 'Truck Insights';
}

function contactLine(settings?: ReportSettings) {
  const current = reportSettings(settings);
  return [current.business_address, current.business_phone, current.business_email].filter(Boolean).join(' / ');
}

function rankingLabel(row: TruckSummary, trucks: Truck[]) {
  return row.truck_label || truckLabel(trucks, row.truck_id);
}

function tripRouteName(row: TripSummary, routes: RouteRecord[]) {
  return row.route_name || routeLabel(routes, row.route_id);
}

function tripTruckName(row: TripSummary, trucks: Truck[]) {
  return row.truck_label || truckLabel(trucks, row.truck_id);
}

function tripDriverName(row: TripSummary, drivers: Driver[]) {
  return row.driver_name || driverLabel(drivers, row.driver_id);
}

function alertLabel(alert: AlertItem) {
  return alert.truck_label ? `${alert.truck_label}: ` : '';
}

function ReportHeader({ settings, title, subtitle }: { settings?: ReportSettings; title: string; subtitle: string }) {
  const current = reportSettings(settings);
  const contact = contactLine(current);
  return (
    <header className="report-header">
      <div>
        <p className="report-business">{businessName(current)}</p>
        <h2>{title}</h2>
        <p>{subtitle}</p>
        {contact ? <p className="report-contact">{contact}</p> : null}
      </div>
      {current.report_prepared_by ? <div className="prepared-by">Prepared by<br /><strong>{current.report_prepared_by}</strong></div> : null}
    </header>
  );
}

function ReportFooter({ settings }: { settings?: ReportSettings }) {
  const current = reportSettings(settings);
  return (
    <footer className="report-footer">
      <span>{current.report_footer_note || fallbackReportSettings.report_footer_note}</span>
      <span>Driver allowances are separate and are not included in vehicle running cost/km.</span>
    </footer>
  );
}

export function ReportsPage() {
  const [year, setYear] = useState(String(currentYear));
  const [month, setMonth] = useState(String(currentMonth));
  const [preview, setPreview] = useState<MonthlyReportPreview | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<MonthlyDetailReport | null>(null);
  const [truckReport, setTruckReport] = useState<TruckMonthlyDetailReport | null>(null);
  const [printPreview, setPrintPreview] = useState(false);
  const [selectedTruckId, setSelectedTruckId] = useState('');
  const [exports, setExports] = useState<ExportFileItem[]>([]);
  const [backups, setBackups] = useState<BackupFileItem[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [exportDetails, setExportDetails] = useState<Record<string, ExportDetail>>({});
  const [backupDetails, setBackupDetails] = useState<Record<string, BackupDetail>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [previewStale, setPreviewStale] = useState(false);

  const loadLists = async () => {
    const [exportRows, backupRows, truckRows, driverRows, routeRows] = await Promise.all([api.listExports(), api.listBackups(), api.trucks.list(), api.drivers.list(), api.routes.list()]);
    setExports(exportRows);
    setBackups(backupRows);
    setTrucks(truckRows);
    setDrivers(driverRows);
    setRoutes(routeRows);
    setSelectedTruckId((current) => current || (truckRows[0] ? String(truckRows[0].id) : ''));
  };

  useEffect(() => {
    let cancelled = false;
    loadLists()
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToDataChanges(() => {
      if (preview) setPreviewStale(true);
    });
    return () => {
      unsubscribe();
    };
  }, [preview]);

  const previewReport = async (event?: FormEvent) => {
    event?.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      setPreview(await api.getMonthlyReportPreview({ year: Number(year), month: Number(month) }));
      setPreviewStale(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const loadMonthlyReport = async () => {
    setError(null);
    setSaving(true);
    try {
      setMonthlyReport(await api.getMonthlyDetailReport({ year: Number(year), month: Number(month) }));
      setSuccess('Monthly printable report loaded.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const loadTruckReport = async () => {
    if (!selectedTruckId) return;
    setError(null);
    setSaving(true);
    try {
      setTruckReport(await api.getTruckMonthlyDetailReport(Number(selectedTruckId), { year: Number(year), month: Number(month) }));
      setSuccess('Truck printable report loaded.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const createExport = async () => {
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const result = await api.createMonthlyExport({ year: Number(year), month: Number(month) });
      setSuccess(`Export created: ${result.file_name}. Download packages the CSV folder as a ZIP.`);
      await loadLists();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const createBackup = async () => {
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const result = await api.createBackup();
      setSuccess(`Backup created: ${result.backup_name}. Database included: ${result.includes_database ? 'yes' : 'no'}. Restore is not implemented yet.`);
      await loadLists();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const toggleExportDetail = async (name: string) => {
    if (exportDetails[name]) {
      setExportDetails((current) => { const next = { ...current }; delete next[name]; return next; });
      return;
    }
    setExportDetails((current) => ({ ...current, [name]: { file_name: name, name, type: 'folder', size_bytes: 0, created_at: '', modified_at: '', contained_files: [], relative_path: 'Loading...' } }));
    try { const detail = await api.getExportDetail(name); setExportDetails((current) => ({ ...current, [name]: detail })); } catch (err) { setError((err as Error).message); }
  };

  const toggleBackupDetail = async (name: string) => {
    if (backupDetails[name]) {
      setBackupDetails((current) => { const next = { ...current }; delete next[name]; return next; });
      return;
    }
    setBackupDetails((current) => ({ ...current, [name]: { backup_name: name, name, type: 'folder', size_bytes: 0, created_at: '', modified_at: '', contained_files: [], relative_path: 'Loading...', includes_database: false, database_size_bytes: 0, docs_included: [] } }));
    try { const detail = await api.getBackupDetail(name); setBackupDetails((current) => ({ ...current, [name]: detail })); } catch (err) { setError((err as Error).message); }
  };

  if (loading) return <LoadingState label="Loading reports..." />;

  const fleet = preview?.fleet_summary ?? {};
  const selectedTruck = trucks.find((truck) => truck.id === Number(selectedTruckId));
  const monthlySubtitle = monthlyReport ? `${monthlyReport.year}-${String(monthlyReport.month).padStart(2, '0')} / Generated ${formatDate(monthlyReport.generated_at)}` : '';
  const truckSubtitle = truckReport ? `${truckReport.truck.truck_label || truckLabel(trucks, truckReport.truck.id)} / ${truckReport.year}-${String(truckReport.month).padStart(2, '0')} / Generated ${formatDate(truckReport.generated_at)}` : '';

  return (
    <div className={printPreview ? 'page-stack reports-page print-preview-mode' : 'page-stack reports-page'}>
      <header className="page-header no-print">
        <div><h2>Reports</h2><p>Use Reports to preview monthly numbers, print owner reports, export CSV files, and create backups.</p><p className="page-reminder">Before entering or cleaning real business data, create a backup.</p></div>
        <div className="summary-chip">{exports.length} exports / {backups.length} backups</div>
      </header>
      {error && !preview ? <ErrorState message={error} /> : null}
      <div className="no-print"><FormStatus error={error} success={success} /></div>

      <section className="content-panel no-print">
        <div className="section-title"><h3>Monthly Report</h3><p>Choose a month, preview the numbers, then export if needed.</p></div>
        <form className="filter-bar" onSubmit={previewReport}>
          <label>Year<input min="2000" max="2100" required type="number" value={year} onChange={(e) => setYear(e.target.value)} /></label>
          <label>Month<select value={month} onChange={(e) => setMonth(e.target.value)}>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label>
          <button className="primary-button" disabled={saving} type="submit">Preview</button>
          <button className="secondary-button" disabled={saving || !preview} onClick={createExport} type="button">Generate monthly export</button>
        </form>
        {previewStale ? <p className="page-reminder">Data changed since the last preview. Preview this month again before printing or exporting.</p> : null}
      </section>

      {preview ? <section className="stat-grid compact no-print"><StatCard label="Running cost/km" value={formatPerKm(fleet.running_cost_per_km)} /><StatCard label="Total cost/km" value={formatPerKm(fleet.total_cost_per_km)} /><StatCard label="Total km" value={formatKm(fleet.total_trip_km)} /><StatCard label="Trips" value={formatNumber(preview.trip_count)} /><StatCard label="Trucks" value={formatNumber(preview.truck_count)} /><StatCard label="Fuel entries" value={formatNumber(preview.fuel_entry_count)} /><StatCard label="Costs" value={formatNumber(preview.cost_entry_count)} /><StatCard label="Allowances" value={formatNumber(preview.allowance_count)} /><StatCard label="Alerts" value={formatNumber(preview.alert_count)} /><StatCard label="Fuel cost" value={formatCurrency(fleet.total_fuel_cost)} /></section> : null}

      <section className="content-panel no-print print-preview-toolbar">
        <div className="section-title"><h3>Printable Reports</h3><p>Print or save owner reports from the browser. Driver allowances stay separate from vehicle costs.</p></div>
        <div className="print-controls">
          <button className="primary-button" disabled={saving} onClick={loadMonthlyReport} type="button">Load monthly report</button>
          <button className="secondary-button" disabled={!monthlyReport} onClick={() => window.print()} type="button">Print monthly report</button>
          <select value={selectedTruckId} onChange={(e) => setSelectedTruckId(e.target.value)}>{trucks.map((truck) => <option key={truck.id} value={truck.id}>{truckLabel(trucks, truck.id)}</option>)}</select>
          <button className="primary-button" disabled={saving || !selectedTruckId} onClick={loadTruckReport} type="button">Load truck report</button>
          <button className="secondary-button" disabled={!truckReport} onClick={() => window.print()} type="button">Print truck report</button>
          <button className="secondary-button" disabled={!monthlyReport && !truckReport} onClick={() => setPrintPreview((value) => !value)} type="button">{printPreview ? 'Exit print preview' : 'Preview print layout'}</button>
        </div>
      </section>

      {monthlyReport ? <section className="printable-report content-panel">
        <ReportHeader settings={monthlyReport.report_settings} title="Monthly Owner Report" subtitle={monthlySubtitle} />
        <p className="report-note">Driver allowances are shown separately and are not included in vehicle running cost/km.</p>
        <h3>Executive Summary</h3>
        <div className="print-metric-grid"><span>Running cost/km <strong>{formatPerKm(monthlyReport.fleet_summary.running_cost_per_km)}</strong></span><span>Total cost/km <strong>{formatPerKm(monthlyReport.fleet_summary.total_cost_per_km)}</strong></span><span>Total kilometers <strong>{formatKm(monthlyReport.fleet_summary.total_trip_km)}</strong></span><span>Total running cost <strong>{formatCurrency(monthlyReport.fleet_summary.running_cost_total)}</strong></span><span>Total vehicle cost <strong>{formatCurrency(monthlyReport.fleet_summary.total_cost_total)}</strong></span><span>Trips <strong>{formatNumber(monthlyReport.counts.trip_count)}</strong></span><span>Trucks <strong>{formatNumber(monthlyReport.counts.truck_count)}</strong></span></div>
        <h3>Truck Ranking</h3>
        <p>Best truck: {monthlyReport.truck_ranking[0] ? rankingLabel(monthlyReport.truck_ranking[0], trucks) : 'N/A'}</p>
        <p>Highest running cost/km: {(() => { const ranked = monthlyReport.truck_ranking.filter((item) => item.running_cost_per_km !== null && item.running_cost_per_km !== undefined); const truck = ranked[ranked.length - 1]; return truck ? rankingLabel(truck, trucks) : 'N/A'; })()}</p>
        <table><thead><tr><th>Rank</th><th>Truck</th><th>Driver</th><th>Running cost/km</th><th>Total cost/km</th><th>Total km</th><th>Trips</th></tr></thead><tbody>{monthlyReport.truck_ranking.map((truck, index) => <tr key={truck.truck_id}><td>{index + 1}</td><td><span className="truck-label" style={truckColorStyle(truck)}><span className="truck-dot" />{rankingLabel(truck, trucks)}</span></td><td>{truck.assigned_driver_name ?? 'N/A'}</td><td>{formatPerKm(truck.running_cost_per_km)}</td><td>{formatPerKm(truck.total_cost_per_km)}</td><td>{formatKm(truck.total_trip_km)}</td><td>{formatNumber(truck.trip_count)}</td></tr>)}</tbody></table>
        <h3>Main Cost Drivers</h3>
        <table><tbody>{costRows(monthlyReport.cost_breakdown).map(([label, value]) => <tr key={label}><th>{label}</th><td>{formatCurrency(value)}</td></tr>)}</tbody></table>
        <h3>Alerts Needing Attention</h3>
        {monthlyReport.alerts.length ? monthlyReport.alerts.map((alert) => <p key={alert.stable_key}><strong>{alert.severity}</strong> / {alertLabel(alert)}{alert.title}: {alert.message}</p>) : <p>No alerts for this month.</p>}
        <h3>Trip Summary</h3>
        <table><thead><tr><th>Trip</th><th>Route</th><th>Truck</th><th>Driver</th><th>Date</th><th>Distance</th><th>Running</th><th>Vehicle</th><th>Allowance</th><th>Grand total</th></tr></thead><tbody>{monthlyReport.trip_summaries.map((trip) => <tr key={trip.trip_id}><td>{trip.trip_id}</td><td>{tripRouteName(trip, routes)}</td><td><span className="truck-label" style={truckColorStyle(trip.truck_id)}><span className="truck-dot" />{tripTruckName(trip, trucks)}</span></td><td>{tripDriverName(trip, drivers)}</td><td>{formatDate(trip.start_date)}</td><td>{formatKm(trip.distance_km)}</td><td>{formatCurrency(trip.running_cost_total)}</td><td>{formatCurrency(trip.total_cost_total)}</td><td>{formatCurrency(trip.allowance_total)}</td><td>{formatCurrency(trip.estimated_grand_total_with_allowance)}</td></tr>)}</tbody></table>
        <ReportFooter settings={monthlyReport.report_settings} />
      </section> : null}

      {truckReport ? <section className="printable-report content-panel">
        <ReportHeader settings={truckReport.report_settings} title="Truck Monthly Report" subtitle={truckSubtitle} />
        <p>VIN: {truckReport.truck.vin_number} / License: {truckReport.truck.license_plate} / Driver: {truckReport.truck_summary.assigned_driver_name || driverLabel(drivers, truckReport.truck.current_driver_id)}</p>
        <p className="report-note">Driver allowances are shown separately and are not included in vehicle running cost/km.</p>
        <h3>Executive Summary</h3>
        <div className="print-metric-grid"><span>Running cost/km <strong>{formatPerKm(truckReport.truck_summary.running_cost_per_km)}</strong></span><span>Total cost/km <strong>{formatPerKm(truckReport.truck_summary.total_cost_per_km)}</strong></span><span>Fuel L/100km <strong>{truckReport.truck_summary.fuel_consumption_l_per_100km?.toFixed(1) ?? 'N/A'}</strong></span><span>Total km <strong>{formatKm(truckReport.truck_summary.total_trip_km)}</strong></span><span>Trips <strong>{formatNumber(truckReport.counts.trip_count)}</strong></span></div>
        <h3>Main Cost Drivers</h3>
        <table><tbody>{costRows(truckReport.cost_breakdown).map(([label, value]) => <tr key={label}><th>{label}</th><td>{formatCurrency(value)}</td></tr>)}</tbody></table>
        <h3>Alerts Needing Attention</h3>
        {truckReport.alerts.length ? truckReport.alerts.map((alert) => <p key={alert.stable_key}><strong>{alert.severity}</strong> / {alertLabel(alert)}{alert.title}: {alert.message}</p>) : <p>No truck-specific alerts for this month.</p>}
        <h3>Trip Summary</h3>
        <table><thead><tr><th>Trip</th><th>Route</th><th>Date</th><th>Distance</th><th>Running</th><th>Vehicle</th><th>Allowance</th><th>Grand total</th></tr></thead><tbody>{truckReport.trip_summaries.map((trip) => <tr key={trip.trip_id}><td>{trip.trip_id}</td><td>{tripRouteName(trip, routes)}</td><td>{formatDate(trip.start_date)}</td><td>{formatKm(trip.distance_km)}</td><td>{formatCurrency(trip.running_cost_total)}</td><td>{formatCurrency(trip.total_cost_total)}</td><td>{formatCurrency(trip.allowance_total)}</td><td>{formatCurrency(trip.estimated_grand_total_with_allowance)}</td></tr>)}</tbody></table>
        <ReportFooter settings={truckReport.report_settings} />
      </section> : null}

      <section className="panel-grid two no-print">
        <div className="content-panel">
          <div className="section-title"><h3>Exports</h3><p>CSV export folders. Download creates a ZIP file.</p></div>
          <DataTable emptyMessage="No exports yet. Generate a monthly export when you need CSV files." rows={exports} columns={[{ key: 'name', header: 'File name', render: (row) => row.file_name }, { key: 'type', header: 'Type', render: (row) => row.file_type }, { key: 'size', header: 'Size', align: 'right', render: (row) => formatBytes(row.size_bytes) }, { key: 'date', header: 'Modified', render: (row) => formatDate(row.modified_at) }, { key: 'actions', header: 'Actions', render: (row) => <div className="table-actions"><button className="small-button" onClick={() => void toggleExportDetail(row.file_name)} type="button">{exportDetails[row.file_name] ? 'Hide details' : 'Details'}</button><a className="small-button link-button" href={api.exportDownloadUrl(row.file_name)}>Download ZIP</a></div> }]} />
          {Object.values(exportDetails).map((detail) => <div className="detail-box" key={detail.file_name}><strong>{detail.file_name}</strong><span>{detail.relative_path}</span><span>{formatBytes(detail.size_bytes)} / {detail.contained_files.length} files</span><small>{detail.contained_files.slice(0, 8).join(', ') || 'No contained files listed.'}</small></div>)}
        </div>
        <div className="content-panel">
          <div className="section-title"><div><h3>Backups</h3><p>Create a local safety copy before real-data testing or cleanup. Restore is intentionally not implemented yet.</p></div><button className="primary-button" disabled={saving} onClick={createBackup} type="button">Create backup now</button></div>
          <DataTable emptyMessage="No backups yet. Create a backup before real testing or major cleanup." rows={backups} columns={[{ key: 'name', header: 'Backup name', render: (row) => row.backup_name }, { key: 'size', header: 'Size', align: 'right', render: (row) => formatBytes(row.size_bytes) }, { key: 'date', header: 'Modified', render: (row) => formatDate(row.modified_at) }, { key: 'actions', header: 'Actions', render: (row) => <div className="table-actions"><button className="small-button" onClick={() => void toggleBackupDetail(row.backup_name)} type="button">{backupDetails[row.backup_name] ? 'Hide details' : 'Details'}</button><a className="small-button link-button" href={api.backupDownloadUrl(row.backup_name)}>Download ZIP</a></div> }]} />
          {Object.values(backupDetails).map((detail) => <div className="detail-box" key={detail.backup_name}><strong>{detail.backup_name}</strong><span>{detail.relative_path}</span><span>Database: {detail.includes_database ? `yes (${formatBytes(detail.database_size_bytes)})` : 'no'}</span><small>Docs: {detail.docs_included.join(', ') || 'none'} / Files: {detail.contained_files.slice(0, 8).join(', ') || 'none listed'}</small></div>)}
        </div>
      </section>
    </div>
  );
}



