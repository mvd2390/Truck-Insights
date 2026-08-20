import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import type { AppSetting } from '../api/types';
import { DataTable } from '../components/DataTable';
import { ErrorState } from '../components/ErrorState';
import { FormStatus } from '../components/FormStatus';
import { LoadingState } from '../components/LoadingState';
import { formatDate } from '../formatters';

interface SettingsPageProps {
  onNavigate?: (page: 'dashboard' | 'operations' | 'reports' | 'settings' | 'audit-log') => void;
}

const settingGroups = [
  {
    title: 'Business details',
    description: 'Used in printable owner report headers.',
    keys: ['business_name', 'business_address', 'business_phone', 'business_email'],
  },
  {
    title: 'Report settings',
    description: 'Owner-facing wording used in printable report footers and prepared-by lines.',
    keys: ['report_footer_note', 'report_prepared_by'],
  },
  {
    title: 'Calculation and alerts',
    description: 'Settings for warning days, allocation defaults, currency, and alert thresholds.',
    keys: ['currency', 'license_expiry_warning_days', 'default_tyre_allocation_months', 'default_repair_allocation_method', 'default_anomaly_threshold_percent'],
  },
];

const editableKeys = new Set(settingGroups.flatMap((group) => group.keys));

export function SettingsPage({ onNavigate }: SettingsPageProps) {
  const [settings, setSettings] = useState<AppSetting[]>([]);
  const [values, setValues] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadSettings = async () => {
    const rows = await api.settings.list();
    const editable = rows.filter((row) => editableKeys.has(row.key));
    setSettings(editable);
    setValues(Object.fromEntries(editable.map((row) => [row.id, row.value])));
  };

  useEffect(() => {
    loadSettings()
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const settingsByGroup = useMemo(
    () => settingGroups.map((group) => ({ ...group, rows: settings.filter((row) => group.keys.includes(row.key)) })),
    [settings],
  );

  const save = async (setting: AppSetting) => {
    setSavingId(setting.id);
    setError(null);
    setSuccess(null);
    try {
      await api.settings.update(setting.id, { value: values[setting.id] ?? '' });
      setSuccess(`${setting.key} saved.`);
      await loadSettings();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <LoadingState label="Loading settings..." />;

  return (
    <div className="page-stack">
      <header className="page-header">
        <div><h2>Settings</h2><p>Control center for business details, report wording, calculation settings, and app help.</p></div>
        <div className="summary-chip">{settings.length} settings</div>
      </header>
      {error && settings.length === 0 ? <ErrorState message={error} /> : null}
      <FormStatus error={error} success={success} />

      <section className="content-panel">
        <div className="section-title"><h3>Help and status</h3><p>The sidebar shows backend status. Use the guides for first testing and calculation checks.</p></div>
        <div className="quick-actions">
          <button className="secondary-button" onClick={() => onNavigate?.('audit-log')} type="button">Open Audit Log</button>
          <button className="secondary-button" onClick={() => onNavigate?.('reports')} type="button">Create Backup</button>
        </div>
        <p className="page-reminder">Running cost/km excludes allowances. Total cost/km includes fixed vehicle costs. Backups are local safety copies.</p>
      </section>

      {settingsByGroup.map((group) => (
        <section className="content-panel" key={group.title}>
          <div className="section-title"><h3>{group.title}</h3><p>{group.description}</p></div>
          <DataTable rows={group.rows} columns={[{ key: 'key', header: 'Setting', render: (row) => row.key }, { key: 'value', header: 'Value', render: (row) => <input className="table-input" value={values[row.id] ?? ''} onChange={(event) => setValues({ ...values, [row.id]: event.target.value })} /> }, { key: 'description', header: 'Description', render: (row) => row.description ?? 'N/A' }, { key: 'updated', header: 'Updated', render: (row) => formatDate(row.updated_at) }, { key: 'action', header: 'Action', render: (row) => <button className="small-button" disabled={savingId === row.id} onClick={() => void save(row)} type="button">{savingId === row.id ? 'Saving...' : 'Save'}</button> }]} />
        </section>
      ))}
    </div>
  );
}
