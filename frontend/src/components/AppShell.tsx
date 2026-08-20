import { useEffect, useState, type ReactNode } from 'react';
import { api, apiBaseUrl } from '../api/client';
import { getLastDashboardRefreshTime, subscribeToDashboardRefreshes } from '../dataRefresh';

interface AppShellProps {
  activePage: string;
  onNavigate: (page: string) => void;
  children: ReactNode;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: 'D' },
  { id: 'operations', label: 'Operations', icon: 'O' },
  { id: 'reports', label: 'Reports', icon: 'R' },
  { id: 'settings', label: 'Settings', icon: 'S' },
  { id: 'audit-log', label: 'Audit Log', icon: 'L' },
];

export function AppShell({ activePage, onNavigate, children }: AppShellProps) {
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);
  const [lastDashboardRefresh, setLastDashboardRefresh] = useState(getLastDashboardRefreshTime());
  const modeLabel = window.location.port === '8000' ? 'local production' : 'development';

  const checkHealth = async () => {
    setChecking(true);
    try {
      const result = await api.health();
      setBackendOnline(result.status === 'ok');
    } catch {
      setBackendOnline(false);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void checkHealth();
  }, []);

  useEffect(() => subscribeToDashboardRefreshes((event) => setLastDashboardRefresh(event.timestamp)), []);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">TI</div>
          <div>
            <h1>Truck Insights</h1>
            <p>Fleet cost control</p>
          </div>
        </div>
        <nav className="nav-list" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              className={activePage === item.id ? 'nav-item active' : 'nav-item'}
              key={item.id}
              onClick={() => onNavigate(item.id)}
              type="button"
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="app-status-panel">
          <div className="status-line"><span className={backendOnline ? 'status-dot online' : 'status-dot offline'} />Backend: {backendOnline === null ? 'checking' : backendOnline ? 'online' : 'offline'}</div>
          <div>API: {apiBaseUrl}</div>
          <div>Mode: {modeLabel}</div>
          <div>Dashboard refreshed: {lastDashboardRefresh ? new Date(lastDashboardRefresh).toLocaleTimeString() : 'N/A'}</div>
          {backendOnline === false ? <p>Backend is not reachable. Start the backend server, then refresh status.</p> : null}
          <button className="small-button" disabled={checking} onClick={() => void checkHealth()} type="button">{checking ? 'Checking...' : 'Refresh status'}</button>
        </div>
      </aside>
      <main className="main-panel">{children}</main>
    </div>
  );
}

