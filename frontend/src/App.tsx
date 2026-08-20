import { useState } from 'react';
import { AppShell } from './components/AppShell';
import { AuditLogPage } from './pages/AuditLogPage';
import { DashboardPage } from './pages/DashboardPage';
import { OperationsPage, type OperationsTab } from './pages/OperationsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

type Page = 'dashboard' | 'operations' | 'reports' | 'settings' | 'audit-log';

function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [operationsTab, setOperationsTab] = useState<OperationsTab>('trips');

  const navigate = (nextPage: Page, tab?: OperationsTab) => {
    if (tab) setOperationsTab(tab);
    setPage(nextPage);
  };

  return (
    <AppShell activePage={page} onNavigate={(nextPage) => setPage(nextPage as Page)}>
      {page === 'dashboard' ? <DashboardPage onNavigate={navigate} /> : null}
      {page === 'operations' ? <OperationsPage activeTab={operationsTab} onTabChange={setOperationsTab} /> : null}
      {page === 'reports' ? <ReportsPage /> : null}
      {page === 'settings' ? <SettingsPage onNavigate={navigate} /> : null}
      {page === 'audit-log' ? <AuditLogPage /> : null}
    </AppShell>
  );
}

export default App;
