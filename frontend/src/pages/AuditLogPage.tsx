import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import type { AuditLogEntry } from '../api/types';
import { DataTable } from '../components/DataTable';
import { ErrorState } from '../components/ErrorState';
import { LoadingState } from '../components/LoadingState';
import { formatDate } from '../formatters';

function preview(value?: string | null) {
  if (!value) return 'N/A';
  return value.length > 90 ? `${value.slice(0, 90)}...` : value;
}

export function AuditLogPage() {
  const [rows, setRows] = useState<AuditLogEntry[]>([]);
  const [entityType, setEntityType] = useState('');
  const [action, setAction] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.listAuditLog()
      .then((result) => {
        if (!cancelled) setRows(result);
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
  }, []);

  const filteredRows = useMemo(() => {
    const entityNeedle = entityType.trim().toLowerCase();
    const actionNeedle = action.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesEntity = !entityNeedle || row.entity_type.toLowerCase().includes(entityNeedle);
      const matchesAction = !actionNeedle || row.action.toLowerCase().includes(actionNeedle);
      return matchesEntity && matchesAction;
    });
  }, [rows, entityType, action]);

  if (loading) return <LoadingState label="Loading audit log..." />;
  if (error && rows.length === 0) return <ErrorState message={error} />;

  return (
    <div className="page-stack">
      <header className="page-header">
        <div><h2>Audit Log</h2><p>Compact record of tracked report, backup, and data actions.</p></div>
        <div className="summary-chip">{filteredRows.length} shown / {rows.length} total</div>
      </header>
      {error ? <ErrorState message={error} /> : null}

      <section className="content-panel">
        <div className="section-title"><h3>Filters</h3><p>Filtering is client-side and does not change audit records.</p></div>
        <div className="filter-bar">
          <label>Entity type<input value={entityType} onChange={(event) => setEntityType(event.target.value)} placeholder="backup, report_export..." /></label>
          <label>Action<input value={action} onChange={(event) => setAction(event.target.value)} placeholder="created, updated..." /></label>
        </div>
      </section>

      <section className="content-panel">
        <DataTable emptyMessage="No audit log entries yet. Report exports, backups, settings updates, and delete actions will appear here." rows={filteredRows} columns={[
          { key: 'created_at', header: 'Date/time', render: (row) => formatDate(row.created_at) },
          { key: 'entity_type', header: 'Entity', render: (row) => row.entity_type },
          { key: 'entity_id', header: 'ID', render: (row) => row.entity_id ?? 'N/A' },
          { key: 'action', header: 'Action', render: (row) => row.action },
          { key: 'old_value', header: 'Old', render: (row) => preview(row.old_value) },
          { key: 'new_value', header: 'New', render: (row) => preview(row.new_value) },
          { key: 'details', header: 'Details', render: (row) => <button className="small-button" type="button" onClick={() => setExpanded(expanded === row.id ? null : row.id)}>{expanded === row.id ? 'Hide' : 'Open'}</button> },
        ]} />
        {expanded !== null ? (
          <pre className="audit-detail">{JSON.stringify(rows.find((row) => row.id === expanded), null, 2)}</pre>
        ) : null}
      </section>
    </div>
  );
}

