from __future__ import annotations

from datetime import date as Date, datetime as DateTime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

CostCategory = Literal["repair", "maintenance", "tyres", "license_registration", "other"]


class OrmModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class DriverBase(BaseModel):
    name: str
    phone: str | None = None
    default_daily_allowance_rate: float = Field(default=0, ge=0)
    default_km_allowance_rate: float = Field(default=0, ge=0)
    active: bool = True
    notes: str | None = None


class DriverCreate(DriverBase):
    pass


class DriverUpdate(BaseModel):
    name: str | None = None
    phone: str | None = None
    default_daily_allowance_rate: float | None = Field(default=None, ge=0)
    default_km_allowance_rate: float | None = Field(default=None, ge=0)
    active: bool | None = None
    notes: str | None = None


class DriverRead(DriverBase, OrmModel):
    id: int
    created_at: DateTime
    updated_at: DateTime


class TruckBase(BaseModel):
    vin_number: str
    license_plate: str
    fleet_number: str | None = None
    current_driver_id: int | None = None
    is_refrigerated: bool = True
    active: bool = True
    service_interval_km: float | None = Field(default=None, ge=0)
    last_service_km: float | None = Field(default=None, ge=0)
    last_service_date: Date | None = None
    monthly_insurance_amount: float = Field(default=0, ge=0)
    monthly_finance_amount: float = Field(default=0, ge=0)
    finance_active: bool = False
    notes: str | None = None


class TruckCreate(TruckBase):
    pass


class TruckUpdate(BaseModel):
    vin_number: str | None = None
    license_plate: str | None = None
    fleet_number: str | None = None
    current_driver_id: int | None = None
    is_refrigerated: bool | None = None
    active: bool | None = None
    service_interval_km: float | None = Field(default=None, ge=0)
    last_service_km: float | None = Field(default=None, ge=0)
    last_service_date: Date | None = None
    monthly_insurance_amount: float | None = Field(default=None, ge=0)
    monthly_finance_amount: float | None = Field(default=None, ge=0)
    finance_active: bool | None = None
    notes: str | None = None


class TruckRead(TruckBase, OrmModel):
    id: int
    created_at: DateTime
    updated_at: DateTime


class RouteBase(BaseModel):
    name: str
    origin: str | None = None
    destination: str | None = None
    default_distance_km: float = Field(..., ge=0)
    active: bool = True
    notes: str | None = None


class RouteCreate(RouteBase):
    pass


class RouteUpdate(BaseModel):
    name: str | None = None
    origin: str | None = None
    destination: str | None = None
    default_distance_km: float | None = Field(default=None, ge=0)
    active: bool | None = None
    notes: str | None = None


class RouteRead(RouteBase, OrmModel):
    id: int
    created_at: DateTime
    updated_at: DateTime


class TripBase(BaseModel):
    route_id: int
    truck_id: int
    driver_id: int | None = None
    start_date: Date
    end_date: Date | None = None
    start_km: float | None = Field(default=None, ge=0)
    end_km: float | None = Field(default=None, ge=0)
    manual_distance_km: float | None = Field(default=None, ge=0)
    notes: str | None = None

    @field_validator("end_km")
    @classmethod
    def end_km_not_before_start(cls, value: float | None, info):
        start_km = info.data.get("start_km")
        if value is not None and start_km is not None and value < start_km:
            raise ValueError("end_km cannot be less than start_km")
        return value


class TripCreate(TripBase):
    pass


class TripUpdate(BaseModel):
    route_id: int | None = None
    truck_id: int | None = None
    driver_id: int | None = None
    start_date: Date | None = None
    end_date: Date | None = None
    start_km: float | None = Field(default=None, ge=0)
    end_km: float | None = Field(default=None, ge=0)
    manual_distance_km: float | None = Field(default=None, ge=0)
    notes: str | None = None


class TripRead(TripBase, OrmModel):
    id: int
    distance_km: float
    created_at: DateTime
    updated_at: DateTime


class FuelEntryBase(BaseModel):
    truck_id: int
    date: Date
    liters: float = Field(..., gt=0)
    total_paid: float = Field(..., ge=0)
    notes: str | None = None


class FuelEntryCreate(FuelEntryBase):
    pass


class FuelEntryUpdate(BaseModel):
    truck_id: int | None = None
    date: Date | None = None
    liters: float | None = Field(default=None, gt=0)
    total_paid: float | None = Field(default=None, ge=0)
    notes: str | None = None


class FuelEntryRead(FuelEntryBase, OrmModel):
    id: int
    price_per_liter: float
    created_at: DateTime
    updated_at: DateTime


class CostEntryBase(BaseModel):
    truck_id: int
    date: Date
    category: CostCategory
    subcategory: str | None = None
    description: str | None = None
    amount: float = Field(..., ge=0)
    allocation_method: str | None = "month"
    allocation_months: int | None = Field(default=None, ge=0)
    valid_from: Date | None = None
    valid_until: Date | None = None
    notes: str | None = None


class CostEntryCreate(CostEntryBase):
    pass


class CostEntryUpdate(BaseModel):
    truck_id: int | None = None
    date: Date | None = None
    category: CostCategory | None = None
    subcategory: str | None = None
    description: str | None = None
    amount: float | None = Field(default=None, ge=0)
    allocation_method: str | None = None
    allocation_months: int | None = Field(default=None, ge=0)
    valid_from: Date | None = None
    valid_until: Date | None = None
    notes: str | None = None


class CostEntryRead(CostEntryBase, OrmModel):
    id: int
    created_at: DateTime
    updated_at: DateTime


class AllowanceEntryBase(BaseModel):
    driver_id: int
    truck_id: int
    trip_id: int | None = None
    start_date: Date
    end_date: Date | None = None
    days_out: float = Field(..., ge=0)
    daily_rate: float = Field(..., ge=0)
    kilometers: float = Field(..., ge=0)
    km_rate: float = Field(..., ge=0)
    notes: str | None = None


class AllowanceEntryCreate(AllowanceEntryBase):
    pass


class AllowanceEntryUpdate(BaseModel):
    driver_id: int | None = None
    truck_id: int | None = None
    trip_id: int | None = None
    start_date: Date | None = None
    end_date: Date | None = None
    days_out: float | None = Field(default=None, ge=0)
    daily_rate: float | None = Field(default=None, ge=0)
    kilometers: float | None = Field(default=None, ge=0)
    km_rate: float | None = Field(default=None, ge=0)
    notes: str | None = None


class AllowanceEntryRead(AllowanceEntryBase, OrmModel):
    id: int
    total_allowance: float
    created_at: DateTime
    updated_at: DateTime


class AppSettingBase(BaseModel):
    key: str
    value: str
    description: str | None = None


class AppSettingCreate(AppSettingBase):
    pass


class AppSettingUpdate(BaseModel):
    key: str | None = None
    value: str | None = None
    description: str | None = None


class AppSettingRead(AppSettingBase, OrmModel):
    id: int
    updated_at: DateTime


class AuditLogBase(BaseModel):
    entity_type: str
    entity_id: int | None = None
    action: str
    old_value: str | None = None
    new_value: str | None = None


class AuditLogCreate(AuditLogBase):
    pass


class AuditLogUpdate(BaseModel):
    entity_type: str | None = None
    entity_id: int | None = None
    action: str | None = None
    old_value: str | None = None
    new_value: str | None = None


class AuditLogRead(AuditLogBase, OrmModel):
    id: int
    created_at: DateTime



class TruckCalculationSummary(OrmModel):
    truck_id: int
    vin_number: str
    license_plate: str
    date_from: Date | None = None
    date_to: Date | None = None
    total_trip_km: float
    total_fuel_liters: float
    total_fuel_cost: float
    average_price_per_liter: float | None
    fuel_consumption_l_per_100km: float | None
    fuel_consumption_km_per_liter: float | None
    running_cost_total: float
    running_cost_per_km: float | None
    total_cost_total: float
    total_cost_per_km: float | None
    allocated_fixed_cost_total: float
    allocated_license_cost: float
    allocated_finance_cost: float
    allocated_insurance_cost: float
    allocated_tyre_cost: float
    allocated_repair_cost: float
    allocated_maintenance_cost: float
    allocated_other_cost: float
    allowance_total: float
    trip_count: int


class FleetCalculationSummary(BaseModel):
    date_from: Date | None = None
    date_to: Date | None = None
    fleet_totals: dict[str, float | int | None]
    truck_summaries: list[TruckCalculationSummary]
    ranking_by_running_cost_per_km: list[TruckCalculationSummary]

class TripCalculationSummary(BaseModel):
    trip_id: int
    truck_id: int
    driver_id: int | None = None
    route_id: int
    start_date: Date
    end_date: Date | None = None
    distance_km: float
    running_cost_total: float
    running_cost_per_km: float | None
    total_cost_total: float
    total_cost_per_km: float | None
    allocated_fuel_cost: float
    allocated_repair_cost: float
    allocated_maintenance_cost: float
    allocated_tyre_cost: float
    allocated_other_cost: float
    allocated_insurance_cost: float
    allocated_finance_cost: float
    allocated_license_cost: float
    allowance_total: float
    estimated_grand_total_with_allowance: float
    allocation_period_start: Date
    allocation_period_end: Date


class TripCalculationList(BaseModel):
    count: int
    total_distance_km: float
    total_running_cost: float
    total_vehicle_cost: float
    total_allowance: float
    total_grand_total_with_allowance: float
    trips: list[TripCalculationSummary]


class MonthlyTrendPoint(BaseModel):
    month: str
    total_trip_km: float
    trip_count: int
    total_fuel_cost: float
    total_fuel_liters: float
    running_cost_total: float
    running_cost_per_km: float | None
    total_cost_total: float
    total_cost_per_km: float | None
    average_fuel_l_per_100km: float | None
    average_km_per_liter: float | None


AlertSeverity = Literal["info", "warning", "critical"]
AlertCategory = Literal["license_expiry", "service_due", "fuel_anomaly", "cost_anomaly", "missing_data"]


class AlertItem(BaseModel):
    stable_key: str
    severity: AlertSeverity
    category: AlertCategory
    truck_id: int | None = None
    title: str
    message: str
    created_for_date: Date | None = None
    metric_value: float | None = None
    comparison_value: float | None = None


class AlertList(BaseModel):
    count: int
    severity_counts: dict[str, int]
    alerts: list[AlertItem]


class MonthlyReportPreview(BaseModel):
    year: int
    month: int
    date_from: Date
    date_to: Date
    fleet_summary: dict[str, float | int | None]
    truck_count: int
    trip_count: int
    fuel_entry_count: int
    cost_entry_count: int
    allowance_count: int
    alert_count: int
    estimated_export_filename: str


class MonthlyExportResponse(BaseModel):
    success: bool
    file_name: str
    file_path: str
    created_at: DateTime
    included_sections: list[str]
    counts: dict[str, int]
    report_settings: dict[str, str]


class ExportFileItem(BaseModel):
    file_name: str
    file_type: str
    size_bytes: int
    modified_at: DateTime


class ExportDetail(BaseModel):
    file_name: str
    name: str
    type: str
    size_bytes: int
    created_at: DateTime
    modified_at: DateTime
    contained_files: list[str]
    relative_path: str


class BackupCreateResponse(BaseModel):
    success: bool
    backup_name: str
    backup_path: str
    created_at: DateTime
    includes_database: bool = False
    database_size_bytes: int = 0
    docs_included: list[str] = []
    size_bytes: int = 0


class BackupFileItem(BaseModel):
    backup_name: str
    size_bytes: int
    modified_at: DateTime


class BackupDetail(BaseModel):
    backup_name: str
    name: str
    type: str
    size_bytes: int
    created_at: DateTime
    modified_at: DateTime
    contained_files: list[str]
    relative_path: str
    includes_database: bool
    database_size_bytes: int
    docs_included: list[str]


class MonthlyDetailReport(BaseModel):
    year: int
    month: int
    date_from: Date
    date_to: Date
    generated_at: DateTime
    fleet_summary: dict[str, float | int | None]
    monthly_trend_point: dict
    truck_summaries: list[dict]
    truck_ranking: list[dict]
    trip_summaries: list[dict]
    alerts: list[dict]
    cost_breakdown: dict[str, float]
    counts: dict[str, int]
    report_settings: dict[str, str]


class TruckMonthlyDetailReport(BaseModel):
    truck: dict
    year: int
    month: int
    date_from: Date
    date_to: Date
    generated_at: DateTime
    truck_summary: dict
    truck_monthly_trend: dict
    trip_summaries: list[dict]
    alerts: list[dict]
    cost_breakdown: dict[str, float]
    counts: dict[str, int]
    report_settings: dict[str, str]



