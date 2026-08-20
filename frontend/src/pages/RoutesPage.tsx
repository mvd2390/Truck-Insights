import { FormEvent, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { RoutePayload, RouteRecord } from '../api/types';
import { DataTable } from '../components/DataTable';
import { ErrorState } from '../components/ErrorState';
import { FormStatus } from '../components/FormStatus';
import { LoadingState } from '../components/LoadingState';
import { RowActions } from '../components/RowActions';
import { StatCard } from '../components/StatCard';
import { cleanText, numberToInput, requiredNumber, textToInput } from '../formUtils';
import { formatBoolean, formatKm, formatNumber } from '../formatters';

const emptyForm = { name: '', origin: '', destination: '', default_distance_km: '0', active: true, notes: '' };
type RouteForm = typeof emptyForm;

export function RoutesPage() {
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [form, setForm] = useState<RouteForm>(emptyForm);
  const [editing, setEditing] = useState<RouteRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadRoutes = async () => { setLoading(true); setError(null); try { setRoutes(await api.routes.list()); } catch (err) { setError((err as Error).message); } finally { setLoading(false); } };
  useEffect(() => { void loadRoutes(); }, []);
  const resetForm = () => { setForm(emptyForm); setEditing(null); };
  const payload = (): RoutePayload => ({ name: form.name.trim(), origin: cleanText(form.origin), destination: cleanText(form.destination), default_distance_km: requiredNumber(form.default_distance_km), active: form.active, notes: cleanText(form.notes) });
  const submit = async (event: FormEvent) => { event.preventDefault(); setSaving(true); setError(null); setSuccess(null); try { if (editing) await api.routes.update(editing.id, payload()); else await api.routes.create(payload()); setSuccess(editing ? 'Route updated.' : 'Route created.'); resetForm(); await loadRoutes(); } catch (err) { setError((err as Error).message); } finally { setSaving(false); } };
  const edit = (route: RouteRecord) => { setEditing(route); setForm({ name: route.name, origin: textToInput(route.origin), destination: textToInput(route.destination), default_distance_km: numberToInput(route.default_distance_km), active: route.active, notes: textToInput(route.notes) }); };
  const remove = async (route: RouteRecord) => { if (!confirm(`Delete route ${route.name}? This cannot be undone. Make sure you have a backup if this is real business data.`)) return; setError(null); setSuccess(null); try { await api.routes.remove(route.id); setSuccess('Route deleted.'); await loadRoutes(); } catch (err) { setError((err as Error).message); } };
  if (loading && routes.length === 0) return <LoadingState label="Loading routes..." />;

  return <div className="page-stack"><header className="page-header"><div><h2>Routes</h2><p>Manage saved delivery routes and default distances.</p></div><div className="summary-chip">{formatNumber(routes.length)} routes</div></header>{error && routes.length === 0 ? <ErrorState message={error} /> : null}<section className="stat-grid compact"><StatCard label="Active routes" value={formatNumber(routes.filter((r) => r.active).length)} /><StatCard label="Total default km" value={formatKm(routes.reduce((sum, r) => sum + r.default_distance_km, 0))} /><StatCard label="Longest route" value={formatKm(Math.max(0, ...routes.map((r) => r.default_distance_km)))} /><StatCard label="Records" value={formatNumber(routes.length)} /></section><section className="content-panel"><div className="section-title"><h3>{editing ? 'Edit route' : 'Create route'}</h3><p>Default distance is used when trips do not override kilometers.</p></div><FormStatus error={error} success={success} /><form className="entity-form" onSubmit={submit}><label>Name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label>Origin<input value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} /></label><label>Destination<input value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} /></label><label>Default distance km<span className="field-help">Used by trips unless manual or odometer distance is entered.</span><input min="0" required step="0.1" type="number" value={form.default_distance_km} onChange={(e) => setForm({ ...form, default_distance_km: e.target.value })} /></label><label className="checkbox-row"><input checked={form.active} type="checkbox" onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active</label><label className="wide-field">Notes<textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label><div className="form-actions"><button className="primary-button" disabled={saving} type="submit">{saving ? 'Saving...' : editing ? 'Update route' : 'Create route'}</button>{editing ? <button className="secondary-button" onClick={resetForm} type="button">Cancel</button> : null}</div></form></section><section className="content-panel"><div className="section-title"><h3>Route list</h3><p>Saved route records for trip entry. Before major data cleanup, create a backup from Reports.</p></div><DataTable emptyMessage="No routes yet. Add saved routes before creating trips." rows={routes} columns={[{ key: 'name', header: 'Name', render: (row) => row.name }, { key: 'origin', header: 'Origin', render: (row) => row.origin ?? 'N/A' }, { key: 'destination', header: 'Destination', render: (row) => row.destination ?? 'N/A' }, { key: 'distance', header: 'Distance', align: 'right', render: (row) => formatKm(row.default_distance_km) }, { key: 'active', header: 'Active', render: (row) => formatBoolean(row.active) }, { key: 'actions', header: 'Actions', render: (row) => <RowActions onEdit={() => edit(row)} onDelete={() => void remove(row)} /> }]} /></section></div>;
}


