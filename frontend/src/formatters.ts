import type { Driver, RouteRecord, Truck } from './api/types';

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return 'N/A';
  return `N$ ${value.toLocaleString('en-NA', { maximumFractionDigits: 2 })}`;
}

export function formatKm(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return 'N/A';
  return `${value.toLocaleString('en-NA', { maximumFractionDigits: 1 })} km`;
}

export function formatPerKm(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return 'N/A';
  return `N$ ${value.toLocaleString('en-NA', { maximumFractionDigits: 2 })}/km`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return 'N/A';
  return value.toLocaleString('en-NA', { maximumFractionDigits: 0 });
}

export function formatBoolean(value: boolean | null | undefined): string {
  if (value === null || value === undefined) return 'N/A';
  return value ? 'Yes' : 'No';
}

export function formatDate(value: string | null | undefined): string {
  return value || 'N/A';
}

export function formatNullable(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'N/A';
  return String(value);
}

export function truckLabel(trucks: Truck[], truckId: number | null | undefined): string {
  if (!truckId) return 'N/A';
  const truck = trucks.find((item) => item.id === truckId);
  return truck?.fleet_number || truck?.license_plate || truck?.vin_number || `Truck ${truckId}`;
}

export function driverLabel(drivers: Driver[], driverId: number | null | undefined): string {
  if (!driverId) return 'N/A';
  return drivers.find((item) => item.id === driverId)?.name || `Driver ${driverId}`;
}

export function routeLabel(routes: RouteRecord[], routeId: number | null | undefined): string {
  if (!routeId) return 'N/A';
  return routes.find((item) => item.id === routeId)?.name || `Route ${routeId}`;
}
