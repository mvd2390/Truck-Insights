import { FormEvent, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import type { CostCategory, CostEntry, CostPayload, Truck } from '../api/types';
import { DataTable } from '../components/DataTable';
import { ErrorState } from '../components/ErrorState';
import { FormStatus } from '../components/FormStatus';
import { LoadingState } from '../components/LoadingState';
import { RowActions } from '../components/RowActions';
import { cleanText, numberToInput, optionalDate, optionalNumber, requiredNumber, textToInput } from '../formUtils';
import { formatCurrency, formatDate, formatNullable, truckLabel } from '../formatters';

const categories: CostCategory[] = ['repair', 'maintenance', 'tyres', 'license_registration', 'other'];
const subcategories: Record<string, string[]> = {
  repair: ['engine', 'gearbox', 'brakes', 'suspension', 'electrical', 'refrigeration', 'bodywork/dents', 'general service', 'other'],
  maintenance: ['service', 'oil', 'filters', 'inspection', 'other'],
};
const today = new Date().toISOString().slice(0, 10);
const emptyForm = { truck_id: '', date: today, category: 'repair' as CostCategory, subcategory: '', description: '', amount: '0', allocation_method: 'month', allocation_months: '', valid_from: '', valid_until: '', notes: '' };

type CostForm = typeof emptyForm;

export function CostsPage() {
  const [costs, setCosts] = useState<CostEntry[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [form, setForm] = useState<CostForm>(emptyForm);
  const [editing, setEditing] = useState<CostEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const suggestions = useMemo(() => subcategories[form.category] ?? [], [form.category]);

  const loadData = async () => { setLoading(true); setError(null); try { const [costRows, truckRows] = await Promise.all([api.costs.list(), api.trucks.list()]); setCosts(costRows); setTrucks(truckRows); if (!form.truck_id && truckRows[0]) setForm((current) => ({ ...current, truck_id: String(truckRows[0].id) })); } catch (err) { setError((err as Error).message); } finally { setLoading(false); } };
  useEffect(() => { void loadData(); }, []);
  const resetForm = () => { setEditing(null); setForm({ ...emptyForm, truck_id: trucks[0] ? String(trucks[0].id) : '' }); };
  const payload = (): CostPayload => ({ truck_id: Number(form.truck_id), date: form.date, category: form.category, subcategory: cleanText(form.subcategory), description: cleanText(form.description), amount: requiredNumber(form.amount), allocation_method: cleanText(form.allocation_method), allocation_months: optionalNumber(form.allocation_months), valid_from: optionalDate(form.valid_from), valid_until: optionalDate(form.valid_until), notes: cleanText(form.notes) });
  const validate = () => { if (requiredNumber(form.amount) < 0) return 'Amount cannot be negative.'; const months = optionalNumber(form.allocation_months); if (months !== null && months < 0) return 'Allocation months cannot be negative.'; return null; };
  const submit = async (event: FormEvent) => { event.preventDefault(); const validation = validate(); if (validation) { setError(validation); return; } setSaving(true); setError(null); setSuccess(null); try { if (editing) await api.costs.update(editing.id, payload()); else await api.costs.create(payload()); setSuccess(editing ? 'Cost updated.' : 'Cost created.'); resetForm(); await loadData(); } catch (err) { setError((err as Error).message); } finally { setSaving(false); } };
  const edit = (cost: CostEntry) => { setEditing(cost); setForm({ truck_id: String(cost.truck_id), date: cost.date, category: cost.category, subcategory: textToInput(cost.subcategory), description: textToInput(cost.description), amount: numberToInput(cost.amount), allocation_method: textToInput(cost.allocation_method) || 'month', allocation_months: numberToInput(cost.allocation_months), valid_from: textToInput(cost.valid_from), valid_until: textToInput(cost.valid_until), notes: textToInput(cost.notes) }); };
  const remove = async (cost: CostEntry) => { if (!confirm(`Delete ${cost.category} cost #${cost.id}? This cannot be undone. Make sure you have a backup if this is real business data.`)) return; try { await api.costs.remove(cost.id); setSuccess('Cost deleted.'); await loadData(); } catch (err) { setError((err as Error).message); } };
  if (loading && costs.length === 0) return <LoadingState label="Loading costs..." />;

  return <div className="page-stack"><header className="page-header"><div><h2>Costs</h2><p>Repairs, maintenance, tyres, license/registration, and other vehicle costs.</p></div><div className="summary-chip">{costs.length} costs</div></header>{error && costs.length === 0 ? <ErrorState message={error} /> : null}<section className="content-panel"><div className="section-title"><h3>{editing ? 'Edit cost' : 'Create cost'}</h3><p>Allocation logic is handled by backend calculations.</p></div><FormStatus error={error} success={success} /><form className="entity-form" onSubmit={submit}><label>Truck<select required value={form.truck_id} onChange={(e) => setForm({ ...form, truck_id: e.target.value })}><option value="" disabled>Select truck</option>{trucks.map((truck) => <option key={truck.id} value={truck.id}>{truckLabel(trucks, truck.id)}</option>)}</select></label><label>Date<input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label><label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CostCategory, allocation_months: e.target.value === 'tyres' && !form.allocation_months ? '12' : form.allocation_months })}>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label><label>Subcategory<input list="cost-subcategories" value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} /><datalist id="cost-subcategories">{suggestions.map((item) => <option key={item} value={item} />)}</datalist></label><label>Amount<input min="0" required step="0.01" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></label><label>Allocation method<input value={form.allocation_method} onChange={(e) => setForm({ ...form, allocation_method: e.target.value })} /></label><label>Allocation months<input min="0" step="1" type="number" value={form.allocation_months} onChange={(e) => setForm({ ...form, allocation_months: e.target.value })} /></label><label>Valid from<span className="field-help">For license costs, enter the license period so yearly costs can be allocated.</span><input type="date" value={form.valid_from} onChange={(e) => setForm({ ...form, valid_from: e.target.value })} /></label><label>Valid until<span className="field-help">Use the expiry/end date for license or registration costs.</span><input type="date" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} /></label><label className="wide-field">Description<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label><label className="wide-field">Notes<textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label><div className="form-actions"><button className="primary-button" disabled={saving || trucks.length === 0} type="submit">{saving ? 'Saving...' : editing ? 'Update cost' : 'Create cost'}</button>{editing ? <button className="secondary-button" onClick={resetForm} type="button">Cancel</button> : null}</div></form></section><section className="content-panel"><div className="section-title"><h3>Cost list</h3><p>Costs feed running and total cost calculations. Before major data cleanup, create a backup from Reports.</p></div><DataTable emptyMessage="No costs yet. Add repairs, maintenance, tyres, license, or other costs as they happen." rows={costs} columns={[{ key: 'date', header: 'Date', render: (row) => formatDate(row.date) }, { key: 'truck', header: 'Truck', render: (row) => truckLabel(trucks, row.truck_id) }, { key: 'category', header: 'Category', render: (row) => row.category }, { key: 'subcategory', header: 'Subcategory', render: (row) => formatNullable(row.subcategory) }, { key: 'description', header: 'Description', render: (row) => formatNullable(row.description) }, { key: 'amount', header: 'Amount', align: 'right', render: (row) => formatCurrency(row.amount) }, { key: 'allocation', header: 'Allocation', render: (row) => formatNullable(row.allocation_method) }, { key: 'months', header: 'Months', render: (row) => formatNullable(row.allocation_months) }, { key: 'valid', header: 'Valid', render: (row) => `${formatDate(row.valid_from)} - ${formatDate(row.valid_until)}` }, { key: 'notes', header: 'Notes', render: (row) => formatNullable(row.notes) }, { key: 'actions', header: 'Actions', render: (row) => <RowActions onEdit={() => edit(row)} onDelete={() => void remove(row)} /> }]} /></section></div>;
}



