import { FormEvent, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Driver, DriverPayload } from '../api/types';
import { DataTable } from '../components/DataTable';
import { ErrorState } from '../components/ErrorState';
import { FormStatus } from '../components/FormStatus';
import { LoadingState } from '../components/LoadingState';
import { RowActions } from '../components/RowActions';
import { StatCard } from '../components/StatCard';
import { cleanText, numberToInput, requiredNumber, textToInput } from '../formUtils';
import { formatBoolean, formatCurrency, formatNumber } from '../formatters';

const emptyForm = { name: '', phone: '', default_daily_allowance_rate: '0', default_km_allowance_rate: '0', active: true, notes: '' };

type DriverForm = typeof emptyForm;

export function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [form, setForm] = useState<DriverForm>(emptyForm);
  const [editing, setEditing] = useState<Driver | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadDrivers = async () => {
    setLoading(true);
    setError(null);
    try {
      setDrivers(await api.drivers.list());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadDrivers(); }, []);

  const resetForm = () => { setForm(emptyForm); setEditing(null); };
  const payload = (): DriverPayload => ({
    name: form.name.trim(),
    phone: cleanText(form.phone),
    default_daily_allowance_rate: requiredNumber(form.default_daily_allowance_rate),
    default_km_allowance_rate: requiredNumber(form.default_km_allowance_rate),
    active: form.active,
    notes: cleanText(form.notes),
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true); setError(null); setSuccess(null);
    try {
      if (editing) await api.drivers.update(editing.id, payload());
      else await api.drivers.create(payload());
      setSuccess(editing ? 'Driver updated.' : 'Driver created.');
      resetForm();
      await loadDrivers();
    } catch (err) { setError((err as Error).message); }
    finally { setSaving(false); }
  };

  const edit = (driver: Driver) => {
    setEditing(driver);
    setForm({
      name: driver.name,
      phone: textToInput(driver.phone),
      default_daily_allowance_rate: numberToInput(driver.default_daily_allowance_rate),
      default_km_allowance_rate: numberToInput(driver.default_km_allowance_rate),
      active: driver.active,
      notes: textToInput(driver.notes),
    });
  };

  const remove = async (driver: Driver) => {
    if (!confirm(`Delete driver ${driver.name}? This cannot be undone. Make sure you have a backup if this is real business data.`)) return;
    setError(null); setSuccess(null);
    try { await api.drivers.remove(driver.id); setSuccess('Driver deleted.'); await loadDrivers(); }
    catch (err) { setError((err as Error).message); }
  };

  if (loading && drivers.length === 0) return <LoadingState label="Loading drivers..." />;

  return <div className="page-stack">
    <header className="page-header"><div><h2>Drivers</h2><p>Manage driver records and allowance defaults.</p></div><div className="summary-chip">{formatNumber(drivers.length)} drivers</div></header>
    {error && drivers.length === 0 ? <ErrorState message={error} /> : null}
    <section className="stat-grid compact"><StatCard label="Active drivers" value={formatNumber(drivers.filter((d) => d.active).length)} /><StatCard label="Daily allowance total" value={formatCurrency(drivers.reduce((sum, d) => sum + d.default_daily_allowance_rate, 0))} /><StatCard label="Average km rate" value={formatCurrency(drivers.length ? drivers.reduce((sum, d) => sum + d.default_km_allowance_rate, 0) / drivers.length : 0)} /><StatCard label="Records" value={formatNumber(drivers.length)} /></section>
    <section className="content-panel"><div className="section-title"><h3>{editing ? 'Edit driver' : 'Create driver'}</h3><p>Required fields are kept minimal.</p></div><FormStatus error={error} success={success} />
      <form className="entity-form" onSubmit={submit}>
        <label>Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>Phone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
        <label>Daily rate<input min="0" step="0.01" type="number" value={form.default_daily_allowance_rate} onChange={(e) => setForm({ ...form, default_daily_allowance_rate: e.target.value })} /></label>
        <label>Kilometer rate<input min="0" step="0.01" type="number" value={form.default_km_allowance_rate} onChange={(e) => setForm({ ...form, default_km_allowance_rate: e.target.value })} /></label>
        <label className="checkbox-row"><input checked={form.active} type="checkbox" onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active</label>
        <label className="wide-field">Notes<textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
        <div className="form-actions"><button className="primary-button" disabled={saving} type="submit">{saving ? 'Saving...' : editing ? 'Update driver' : 'Create driver'}</button>{editing ? <button className="secondary-button" onClick={resetForm} type="button">Cancel</button> : null}</div>
      </form>
    </section>
    <section className="content-panel"><div className="section-title"><h3>Driver list</h3><p>Edit or delete records directly from the table. Before major data cleanup, create a backup from Reports.</p></div><DataTable emptyMessage="No drivers yet. Add drivers before assigning trucks or allowances." rows={drivers} columns={[{ key: 'name', header: 'Name', render: (row) => row.name }, { key: 'phone', header: 'Phone', render: (row) => row.phone ?? 'N/A' }, { key: 'daily', header: 'Daily rate', align: 'right', render: (row) => formatCurrency(row.default_daily_allowance_rate) }, { key: 'km', header: 'Km rate', align: 'right', render: (row) => formatCurrency(row.default_km_allowance_rate) }, { key: 'active', header: 'Active', render: (row) => formatBoolean(row.active) }, { key: 'actions', header: 'Actions', render: (row) => <RowActions onEdit={() => edit(row)} onDelete={() => void remove(row)} /> }]} /></section>
  </div>;
}


