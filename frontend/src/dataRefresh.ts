type DataChangeEvent = {
  reason?: string;
  timestamp: number;
};

type DashboardRefreshEvent = {
  timestamp: number;
};

const dataChangeSubscribers = new Set<(event: DataChangeEvent) => void>();
const dashboardRefreshSubscribers = new Set<(event: DashboardRefreshEvent) => void>();

let lastDataChangeTime = 0;
let lastDashboardRefreshTime = 0;

export function notifyDataChanged(reason?: string) {
  lastDataChangeTime = Date.now();
  const event = { reason, timestamp: lastDataChangeTime };
  dataChangeSubscribers.forEach((callback) => callback(event));
}

export function subscribeToDataChanges(callback: (event: DataChangeEvent) => void) {
  dataChangeSubscribers.add(callback);
  return () => {
    dataChangeSubscribers.delete(callback);
  };
}

export function getLastDataChangeTime() {
  return lastDataChangeTime;
}

export function markDashboardRefreshed(timestamp = Date.now()) {
  lastDashboardRefreshTime = timestamp;
  const event = { timestamp };
  dashboardRefreshSubscribers.forEach((callback) => callback(event));
}

export function subscribeToDashboardRefreshes(callback: (event: DashboardRefreshEvent) => void) {
  dashboardRefreshSubscribers.add(callback);
  return () => {
    dashboardRefreshSubscribers.delete(callback);
  };
}

export function getLastDashboardRefreshTime() {
  return lastDashboardRefreshTime;
}
