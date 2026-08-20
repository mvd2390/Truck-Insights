import { FormEvent, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { FuelEntry, FuelPayload, Truck } from '../api/types';
import { DataTable } from '../components/DataTable';
import { ErrorState } from '../components/ErrorState';
import { FormStatus } from '../components/FormStatus';
import { LoadingState } from '../components/LoadingState';
import { RowActions } from '../components/RowActions';
import { StatCard } from '../components/StatCard';
import { cleanText, requiredNumber, textToInput } from '../formUtils';
import { formatCurrency, formatNumber } from '../formatters';

const today = new Date().toISOString().slice(0, 10);
const emptyForm = { truck_id: '', date: today, liters: '0', total_paid: '0', notes: '' };
type FuelForm = typeof emptyForm;

export function FuelPage() {
  const [fuelEntries, setFuelEntries] = useState<FuelEntry[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [form, setForm] = useState<FuelForm>(emptyForm);
  const [editing, setEditing] = useState<FuelEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = async () => { setLoading(true); setError(null); try { const [fuelRows, truckRows] = await Promise.all([api.fuel.list(), api.trucks.list()]); setFuelEntries(fuelRows); setTrucks(truckRows); if (!form.truck_id && truckRows[0]) setForm((current) => ({ ...current, truck_id: String(truckRows[0].id) })); } catch (err) { setError((err as Error).message); } finally { setLoading(false); } };
  useEffect(() => { void loadData(); }, []);
  const resetForm = () => { setForm({ ...emptyForm, truck_id: trucks[0] ? String(trucks[0].id) : '' }); setEditing(null); };
  const payload = (): FuelPayload => ({ truck_id: Number(form.truck_id), date: form.date, liters: requiredNumber(form.liters), total_paid: requiredNumber(form.total_paid), notes: cleanText(form.notes) });
  const submit = async (event: FormEvent) => { event.preventDefault(); setSaving(true); setError(null); setSuccess(null); try { if (editing) await api.fuel.update(editing.id, payload()); else await api.fuel.create(payload()); setSuccess(editing ? 'Fuel entry updated.' : 'Fuel entry created.'); resetForm(); await loadData(); } catch (err) { setError((err as Error).message); } finally { setSaving(false); } };
  const edit = (fuel: FuelEntry) => { setEditing(fuel); setForm({ truck_id: String(fuel.truck_id), date: fuel.date, liters: String(fuel.liters), total_paid: String(fuel.total_paid), notes: textToInput(fuel.notes) }); };
  const remove = async (fuel: FuelEntry) => { if (!confirm(`Delete fuel entry #${fuel.id}? This cannot be undone. Make sure you have a backup if this is real business data.`)) return; setError(null); setSuccess(null); try { await api.fuel.remove(fuel.id); setSuccess('Fuel entry deleted.'); await loadData(); } catch (err) { setError((err as Error).message); } };
  const truckLabel = (id: number) => trucks.find((truck) => truck.id === id)?.license_plate ?? `Truck ${id}`;
  if (loading && fuelEntries.length === 0) return <LoadingState label="Loading fuel entries..." />;

  return <div className="page-stack"><header className="page-header"><div><h2>Fuel</h2><p>Manual fuel entries linked to trucks. Price per liter is calculated by the backend.</p></div><div className="summary-chip">{formatNumber(fuelEntries.length)} entries</div></header>{error && fuelEntries.length === 0 ? <ErrorState message={error} /> : null}<section className="stat-grid compact"><StatCard label="Fuel entries" value={formatNumber(fuelEntries.length)} /><StatCard label="Liters" value={formatNumber(fuelEntries.reduce((sum, fuel) => sum + fuel.liters, 0))} /><StatCard label="Total paid" value={formatCurrency(fuelEntries.reduce((sum, fuel) => sum + fuel.total_paid, 0))} /><StatCard label="Average N$/L" value={formatCurrency(fuelEntries.length ? fuelEntries.reduce((sum, fuel) => sum + fuel.price_per_liter, 0) / fuelEntries.length : 0)} /></section><section className="content-panel"><div className="section-title"><h3>{editing ? 'Edit fuel entry' : 'Create fuel entry'}</h3><p>Do not enter price per liter manually.</p></div><FormStatus error={error} success={success} /><form className="entity-form" onSubmit={submit}><label>Truck<select required value={form.truck_id} onChange={(e) => setForm({ ...form, truck_id: e.target.value })}><option value="" disabled>Select truck</option>{trucks.map((truck) => <option key={truck.id} value={truck.id}>{truck.license_plate} - {truck.fleet_number ?? truck.vin_number}</option>)}</select></label><label>Date<input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label><label>Liters<input min="0.01" required step="0.01" type="number" value={form.liters} onChange={(e) => setForm({ ...form, liters: e.target.value })} /></label><label>Total paid<input min="0" required step="0.01" type="number" value={form.total_paid} onChange={(e) => setForm({ ...form, total_paid: e.target.value })} /></label><label className="wide-field">Notes<textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label><div className="form-actions"><button className="primary-button" disabled={saving || trucks.length === 0} type="submit">{saving ? 'Saving...' : editing ? 'Update fuel entry' : 'Create fuel entry'}</button>{editing ? <button className="secondary-button" onClick={resetForm} type="button">Cancel</button> : null}</div></form></section><section className="content-panel"><div className="section-title"><h3>Fuel entries</h3><p>Backend-calculated price per liter is shown in the table.</p></div><DataTable emptyMessage="No fuel entries yet. Add fuel after refueling to calculate fuel consumption." rows={fuelEntries} columns={[{ key: 'id', header: 'ID', render: (row) => row.id }, { key: 'truck', header: 'Truck', render: (row) => truckLabel(row.truck_id) }, { key: 'date', header: 'Date', render: (row) => row.date }, { key: 'liters', header: 'Liters', align: 'right', render: (row) => formatNumber(row.liters) }, { key: 'paid', header: 'Total paid', align: 'right', render: (row) => formatCurrency(row.total_paid) }, { key: 'ppl', header: 'N$/L', align: 'right', render: (row) => formatCurrency(row.price_per_liter) }, { key: 'actions', header: 'Actions', render: (row) => <RowActions onEdit={() => edit(row)} onDelete={() => void remove(row)} /> }]} /></section></div>;
}



