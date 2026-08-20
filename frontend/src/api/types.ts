export interface FleetTotals {
  total_trip_km?: number;
  total_fuel_liters?: number;
  total_fuel_cost?: number;
  average_price_per_liter?: number | null;
  fuel_consumption_l_per_100km?: number | null;
  fuel_consumption_km_per_liter?: number | null;
  running_cost_total?: number;
  running_cost_per_km?: number | null;
  total_cost_total?: number;
  total_cost_per_km?: number | null;
  allocated_fixed_cost_total?: number;
  allocated_license_cost?: number;
  allocated_finance_cost?: number;
  allocated_insurance_cost?: number;
  allocated_tyre_cost?: number;
  allocated_repair_cost?: number;
  allocated_maintenance_cost?: number;
  allocated_other_cost?: number;
  allowance_total?: number;
  trip_count?: number;
  [key: string]: number | null | undefined;
}

export interface TruckSummary {
  truck_id: number;
  truck_label?: string;
  vin_number?: string;
  license_plate?: string;
  fleet_number?: string | null;
  assigned_driver_name?: string | null;
  date_from?: string | null;
  date_to?: string | null;
  total_trip_km?: number;
  total_fuel_liters?: number;
  total_fuel_cost?: number;
  average_price_per_liter?: number | null;
  fuel_consumption_l_per_100km?: number | null;
  fuel_consumption_km_per_liter?: number | null;
  running_cost_total?: number;
  running_cost_per_km?: number | null;
  total_cost_total?: number;
  total_cost_per_km?: number | null;
  allocated_fixed_cost_total?: number;
  allocated_license_cost?: number;
  allocated_finance_cost?: number;
  allocated_insurance_cost?: number;
  allocated_tyre_cost?: number;
  allocated_repair_cost?: number;
  allocated_maintenance_cost?: number;
  allocated_other_cost?: number;
  allowance_total?: number;
  trip_count?: number;
}

export interface FleetSummary {
  date_from?: string | null;
  date_to?: string | null;
  fleet_totals: FleetTotals;
  truck_summaries: TruckSummary[];
  ranking_by_running_cost_per_km: TruckSummary[];
}

export interface MonthlyTrendPoint {
  month: string;
  total_trip_km: number;
  trip_count: number;
  total_fuel_cost: number;
  total_fuel_liters: number;
  running_cost_total: number;
  running_cost_per_km?: number | null;
  total_cost_total: number;
  total_cost_per_km?: number | null;
  average_fuel_l_per_100km?: number | null;
  average_km_per_liter?: number | null;
}

export type AlertSeverity = 'info' | 'warning' | 'critical';
export type AlertCategory = 'license_expiry' | 'service_due' | 'fuel_anomaly' | 'cost_anomaly' | 'missing_data';

export interface AlertItem {
  stable_key: string;
  truck_label?: string | null;
  severity: AlertSeverity;
  category: AlertCategory;
  truck_id?: number | null;
  title: string;
  message: string;
  created_for_date?: string | null;
  metric_value?: number | null;
  comparison_value?: number | null;
}

export interface AlertListResponse {
  count: number;
  severity_counts: Record<string, number>;
  alerts: AlertItem[];
}

export interface TripSummary {
  trip_id: number;
  truck_id: number;
  truck_label?: string;
  license_plate?: string | null;
  fleet_number?: string | null;
  driver_id?: number | null;
  driver_name?: string;
  route_id: number;
  route_name?: string;
  start_date: string;
  end_date?: string | null;
  distance_km: number;
  running_cost_total: number;
  running_cost_per_km?: number | null;
  total_cost_total: number;
  total_cost_per_km?: number | null;
  allocated_fuel_cost: number;
  allocated_repair_cost: number;
  allocated_maintenance_cost: number;
  allocated_tyre_cost: number;
  allocated_other_cost: number;
  allocated_insurance_cost: number;
  allocated_finance_cost: number;
  allocated_license_cost: number;
  allowance_total: number;
  estimated_grand_total_with_allowance: number;
  allocation_period_start?: string;
  allocation_period_end?: string;
}

export interface TripListResponse {
  count: number;
  total_distance_km: number;
  total_running_cost: number;
  total_vehicle_cost: number;
  total_allowance: number;
  total_grand_total_with_allowance: number;
  trips: TripSummary[];
}

export interface Driver {
  id: number;
  name: string;
  phone?: string | null;
  default_daily_allowance_rate: number;
  default_km_allowance_rate: number;
  active: boolean;
  notes?: string | null;
}

export interface DriverPayload {
  name: string;
  phone?: string | null;
  default_daily_allowance_rate: number;
  default_km_allowance_rate: number;
  active: boolean;
  notes?: string | null;
}

export interface Truck {
  id: number;
  vin_number: string;
  license_plate: string;
  fleet_number?: string | null;
  current_driver_id?: number | null;
  is_refrigerated: boolean;
  active: boolean;
  service_interval_km?: number | null;
  last_service_km?: number | null;
  last_service_date?: string | null;
  monthly_insurance_amount: number;
  monthly_finance_amount: number;
  finance_active: boolean;
  notes?: string | null;
}

export interface TruckPayload {
  vin_number: string;
  license_plate: string;
  fleet_number?: string | null;
  current_driver_id?: number | null;
  is_refrigerated: boolean;
  active: boolean;
  service_interval_km?: number | null;
  last_service_km?: number | null;
  last_service_date?: string | null;
  monthly_insurance_amount: number;
  monthly_finance_amount: number;
  finance_active: boolean;
  notes?: string | null;
}

export interface RouteRecord {
  id: number;
  name: string;
  origin?: string | null;
  destination?: string | null;
  default_distance_km: number;
  active: boolean;
  notes?: string | null;
}

export interface RoutePayload {
  name: string;
  origin?: string | null;
  destination?: string | null;
  default_distance_km: number;
  active: boolean;
  notes?: string | null;
}

export interface FuelEntry {
  id: number;
  truck_id: number;
  date: string;
  liters: number;
  total_paid: number;
  price_per_liter: number;
  notes?: string | null;
}

export interface FuelPayload {
  truck_id: number;
  date: string;
  liters: number;
  total_paid: number;
  notes?: string | null;
}

export interface Trip {
  id: number;
  route_id: number;
  truck_id: number;
  driver_id?: number | null;
  start_date: string;
  end_date?: string | null;
  start_km?: number | null;
  end_km?: number | null;
  manual_distance_km?: number | null;
  distance_km: number;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface TripPayload {
  route_id: number;
  truck_id: number;
  driver_id?: number | null;
  start_date: string;
  end_date?: string | null;
  start_km?: number | null;
  end_km?: number | null;
  manual_distance_km?: number | null;
  notes?: string | null;
}

export type CostCategory = 'repair' | 'maintenance' | 'tyres' | 'license_registration' | 'other';

export interface CostEntry {
  id: number;
  truck_id: number;
  date: string;
  category: CostCategory;
  subcategory?: string | null;
  description?: string | null;
  amount: number;
  allocation_method?: string | null;
  allocation_months?: number | null;
  valid_from?: string | null;
  valid_until?: string | null;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CostPayload {
  truck_id: number;
  date: string;
  category: CostCategory;
  subcategory?: string | null;
  description?: string | null;
  amount: number;
  allocation_method?: string | null;
  allocation_months?: number | null;
  valid_from?: string | null;
  valid_until?: string | null;
  notes?: string | null;
}

export interface AllowanceEntry {
  id: number;
  driver_id: number;
  truck_id: number;
  trip_id?: number | null;
  start_date: string;
  end_date?: string | null;
  days_out: number;
  daily_rate: number;
  kilometers: number;
  km_rate: number;
  total_allowance: number;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AllowancePayload {
  driver_id: number;
  truck_id: number;
  trip_id?: number | null;
  start_date: string;
  end_date?: string | null;
  days_out: number;
  daily_rate: number;
  kilometers: number;
  km_rate: number;
  notes?: string | null;
}

export interface SummaryFilters {
  date_from?: string;
  date_to?: string;
  truck_id?: number;
  driver_id?: number;
  route_id?: number;
}

export interface MonthlyReportPreview {
  year: number;
  month: number;
  date_from: string;
  date_to: string;
  fleet_summary: Record<string, number | null>;
  truck_count: number;
  trip_count: number;
  fuel_entry_count: number;
  cost_entry_count: number;
  allowance_count: number;
  alert_count: number;
  estimated_export_filename: string;
}

export interface MonthlyExportResponse {
  success: boolean;
  file_name: string;
  file_path: string;
  created_at: string;
  included_sections: string[];
  counts: Record<string, number>;
}

export interface ExportFileItem {
  file_name: string;
  file_type: string;
  size_bytes: number;
  modified_at: string;
}

export interface ExportDetail {
  file_name: string;
  name: string;
  type: 'folder' | 'file';
  size_bytes: number;
  created_at: string;
  modified_at: string;
  contained_files: string[];
  relative_path: string;
}

export interface BackupCreateResponse {
  success: boolean;
  backup_name: string;
  backup_path: string;
  created_at: string;
  includes_database: boolean;
  database_size_bytes: number;
  docs_included: string[];
  size_bytes: number;
}

export interface BackupFileItem {
  backup_name: string;
  size_bytes: number;
  modified_at: string;
}

export interface BackupDetail {
  backup_name: string;
  name: string;
  type: 'folder' | 'file';
  size_bytes: number;
  created_at: string;
  modified_at: string;
  contained_files: string[];
  relative_path: string;
  includes_database: boolean;
  database_size_bytes: number;
  docs_included: string[];
}

export interface AuditLogEntry {
  id: number;
  entity_type: string;
  entity_id?: number | null;
  action: string;
  old_value?: string | null;
  new_value?: string | null;
  created_at: string;
}

export interface AppSetting {
  id: number;
  key: string;
  value: string;
  description?: string | null;
  updated_at: string;
}

export interface AppSettingPayload {
  key?: string;
  value?: string;
  description?: string | null;
}

export interface ReportSettings {
  business_name: string;
  business_address: string;
  business_phone: string;
  business_email: string;
  report_footer_note: string;
  report_prepared_by: string;
}

export interface MonthlyDetailReport {
  year: number;
  month: number;
  date_from: string;
  date_to: string;
  generated_at: string;
  fleet_summary: FleetTotals;
  monthly_trend_point?: MonthlyTrendPoint;
  truck_summaries: TruckSummary[];
  truck_ranking: TruckSummary[];
  trip_summaries: TripSummary[];
  alerts: AlertItem[];
  cost_breakdown: Record<string, number>;
  counts: Record<string, number>;
  report_settings: ReportSettings;
}

export interface TruckMonthlyDetailReport {
  truck: Truck & { truck_label?: string };
  year: number;
  month: number;
  date_from: string;
  date_to: string;
  generated_at: string;
  truck_summary: TruckSummary;
  truck_monthly_trend?: MonthlyTrendPoint;
  trip_summaries: TripSummary[];
  alerts: AlertItem[];
  cost_breakdown: Record<string, number>;
  counts: Record<string, number>;
  report_settings: ReportSettings;
}


