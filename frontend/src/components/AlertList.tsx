import type { AlertItem, TruckSummary } from '../api/types';

function truckName(trucks: TruckSummary[], truckId?: number | null): string {
  if (!truckId) return 'Fleet';
  const truck = trucks.find((item) => item.truck_id === truckId);
  return truck?.license_plate ?? `Truck ${truckId}`;
}

export function AlertList({ alerts, trucks }: { alerts: AlertItem[]; trucks: TruckSummary[] }) {
  if (alerts.length === 0) return <div className="empty-insight">No alerts for the selected period.</div>;

  return (
    <div className="alert-list">
      {alerts.map((alert) => (
        <article className={`alert-item ${alert.severity}`} key={alert.stable_key}>
          <div><span>{alert.severity}</span><strong>{alert.title}</strong></div>
          <p>{truckName(trucks, alert.truck_id)} / {alert.category.replace('_', ' ')}</p>
          <small>{alert.message}</small>
        </article>
      ))}
    </div>
  );
}
