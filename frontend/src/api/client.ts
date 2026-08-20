import type {
  AlertListResponse,
  AppSetting,
  AppSettingPayload,
  AuditLogEntry,
  BackupCreateResponse,
  BackupDetail,
  BackupFileItem,
  AllowanceEntry,
  AllowancePayload,
  CostEntry,
  CostPayload,
  Driver,
  DriverPayload,
  FleetSummary,
  FuelEntry,
  FuelPayload,
  MonthlyExportResponse,
  MonthlyDetailReport,
  MonthlyReportPreview,
  ExportDetail,
  MonthlyTrendPoint,
  ExportFileItem,
  RoutePayload,
  RouteRecord,
  SummaryFilters,
  Trip,
  TripListResponse,
  TripPayload,
  TripSummary,
  Truck,
  TruckMonthlyDetailReport,
  TruckPayload,
  TruckSummary,
} from './types';
import { notifyDataChanged } from '../dataRefresh';

const envApiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
const API_BASE_URL = envApiBaseUrl || (window.location.port === '8000' ? '' : 'http://127.0.0.1:8000');

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
};

function queryString(params: object = {}): string {
  const query = new URLSearchParams();
  Object.entries(params as Record<string, string | number | null | undefined>).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  const value = query.toString();
  return value ? `?${value}` : '';
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status}) for ${path}`;
    try {
      const payload = await response.json();
      detail = typeof payload.detail === 'string' ? payload.detail : JSON.stringify(payload.detail ?? payload);
    } catch {
      // Keep fallback detail.
    }
    throw new Error(detail);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

const createCrud = <T, TPayload>(path: string) => ({
  list: () => request<T[]>(path),
  create: async (payload: TPayload) => {
    const result = await request<T>(path, { method: 'POST', body: payload });
    notifyDataChanged(path);
    return result;
  },
  update: async (id: number, payload: TPayload) => {
    const result = await request<T>(`${path}/${id}`, { method: 'PATCH', body: payload });
    notifyDataChanged(path);
    return result;
  },
  remove: async (id: number) => {
    await request<void>(`${path}/${id}`, { method: 'DELETE' });
    notifyDataChanged(path);
  },
});

export const apiBaseUrl = API_BASE_URL || window.location.origin;

export const api = {
  health: () => request<{ status: string }>('/api/health'),
  getFleetSummary: (filters?: Pick<SummaryFilters, 'date_from' | 'date_to'>) => request<FleetSummary>(`/api/calculations/fleet/summary${queryString(filters)}`),
  getTruckSummary: (truckId: number, filters?: Pick<SummaryFilters, 'date_from' | 'date_to'>) => request<TruckSummary>(`/api/calculations/trucks/${truckId}/summary${queryString(filters)}`),
  getFleetMonthlyTrends: (params?: { months?: number; date_to?: string }) => request<MonthlyTrendPoint[]>(`/api/calculations/fleet/monthly-trends${queryString(params)}`),
  getTruckMonthlyTrends: (truckId: number, params?: { months?: number; date_to?: string }) => request<MonthlyTrendPoint[]>(`/api/calculations/trucks/${truckId}/monthly-trends${queryString(params)}`),
  getAlerts: (filters?: Pick<SummaryFilters, 'date_from' | 'date_to'>) => request<AlertListResponse>(`/api/alerts${queryString(filters)}`),
  getMonthlyReportPreview: (params: { year: number; month: number }) => request<MonthlyReportPreview>(`/api/reports/monthly-preview${queryString(params)}`),
  getMonthlyDetailReport: (params: { year: number; month: number }) => request<MonthlyDetailReport>(`/api/reports/monthly-detail${queryString(params)}`),
  getTruckMonthlyDetailReport: (truckId: number, params: { year: number; month: number }) => request<TruckMonthlyDetailReport>(`/api/reports/trucks/${truckId}/monthly-detail${queryString(params)}`),
  createMonthlyExport: (params: { year: number; month: number }) => request<MonthlyExportResponse>(`/api/reports/monthly-export${queryString(params)}`, { method: 'POST' }),
  listExports: () => request<ExportFileItem[]>('/api/reports/exports'),
  getExportDetail: (name: string) => request<ExportDetail>(`/api/reports/exports/${encodeURIComponent(name)}`),
  exportDownloadUrl: (name: string) => `${API_BASE_URL}/api/reports/exports/${encodeURIComponent(name)}/download`,
  createBackup: () => request<BackupCreateResponse>('/api/reports/backup', { method: 'POST' }),
  listBackups: () => request<BackupFileItem[]>('/api/reports/backups'),
  getBackupDetail: (name: string) => request<BackupDetail>(`/api/reports/backups/${encodeURIComponent(name)}`),
  backupDownloadUrl: (name: string) => `${API_BASE_URL}/api/reports/backups/${encodeURIComponent(name)}/download`,
  listAuditLog: () => request<AuditLogEntry[]>('/api/audit-log'),
  getTrips: (filters?: SummaryFilters) => request<TripListResponse>(`/api/calculations/trips${queryString(filters)}`),
  getTripSummary: (tripId: number) => request<TripSummary>(`/api/calculations/trips/${tripId}/summary`),
  getTrucks: () => request<Truck[]>('/api/trucks'),
  drivers: createCrud<Driver, DriverPayload>('/api/drivers'),
  trucks: createCrud<Truck, TruckPayload>('/api/trucks'),
  routes: createCrud<RouteRecord, RoutePayload>('/api/routes'),
  fuel: createCrud<FuelEntry, FuelPayload>('/api/fuel'),
  trips: createCrud<Trip, TripPayload>('/api/trips'),
  costs: createCrud<CostEntry, CostPayload>('/api/costs'),
  allowances: createCrud<AllowanceEntry, AllowancePayload>('/api/allowances'),
  settings: createCrud<AppSetting, AppSettingPayload>('/api/settings'),
};





