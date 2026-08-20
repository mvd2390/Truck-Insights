import { AllowancesPage } from './AllowancesPage';
import { CostsPage } from './CostsPage';
import { DriversPage } from './DriversPage';
import { FuelPage } from './FuelPage';
import { RoutesPage } from './RoutesPage';
import { TripsPage } from './TripsPage';
import { TrucksPage } from './TrucksPage';

export type OperationsTab = 'trips' | 'fuel' | 'costs' | 'allowances' | 'trucks' | 'drivers' | 'routes';

interface OperationsPageProps {
  activeTab: OperationsTab;
  onTabChange: (tab: OperationsTab) => void;
}

const tabs: Array<{ id: OperationsTab; label: string; helper: string }> = [
  { id: 'trips', label: 'Trips', helper: 'Add deliveries and review trip costs.' },
  { id: 'fuel', label: 'Fuel', helper: 'Enter refuels and fuel spend.' },
  { id: 'costs', label: 'Costs', helper: 'Add repairs, tyres, license, and other costs.' },
  { id: 'allowances', label: 'Allowances', helper: 'Track driver out-of-town payments separately.' },
  { id: 'trucks', label: 'Trucks', helper: 'Maintain fleet records and fixed costs.' },
  { id: 'drivers', label: 'Drivers', helper: 'Maintain drivers and allowance rates.' },
  { id: 'routes', label: 'Routes', helper: 'Save regular routes and distances.' },
];

export function OperationsPage({ activeTab, onTabChange }: OperationsPageProps) {
  return (
    <div className="page-stack operations-page">
      <header className="page-header">
        <div>
          <h2>Operations</h2>
          <p>Manage trips, fuel, costs, allowances, trucks, drivers, and routes from one place.</p>
        </div>
        <div className="summary-chip">Daily workspace</div>
      </header>

      <section className="content-panel workflow-panel">
        <div className="section-title">
          <h3>Recommended workflow</h3>
          <p>Set up trucks, drivers, and routes. Add trips. Add fuel and costs. Add allowances if needed. Review Dashboard and Reports.</p>
        </div>
      </section>

      <section className="content-panel operation-tabs-panel">
        <div className="operation-tabs" role="tablist" aria-label="Operations sections">
          {tabs.map((tab) => (
            <button
              aria-label={tab.label}
              aria-selected={activeTab === tab.id}
              className={activeTab === tab.id ? 'operation-tab active' : 'operation-tab'}
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              type="button"
            >
              <strong>{tab.label}</strong>
              <span>{tab.helper}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="operations-workspace">
        {activeTab === 'trips' ? <TripsPage /> : null}
        {activeTab === 'fuel' ? <FuelPage /> : null}
        {activeTab === 'costs' ? <CostsPage /> : null}
        {activeTab === 'allowances' ? <AllowancesPage /> : null}
        {activeTab === 'trucks' ? <TrucksPage /> : null}
        {activeTab === 'drivers' ? <DriversPage /> : null}
        {activeTab === 'routes' ? <RoutesPage /> : null}
      </div>
    </div>
  );
}

