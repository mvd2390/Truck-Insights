from __future__ import annotations

import csv
import io
import json
import os
import shutil
import zipfile
from datetime import date, datetime
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from .. import models
from ..database import DATABASE_PATH, PROJECT_ROOT
from .alerts import calculate_alerts
from .calculations import calculate_fleet_summary, calculate_monthly_trends, calculate_truck_summary, filter_by_date, list_trip_summaries, month_end

SECTIONS = [
    "fleet_summary",
    "truck_summaries",
    "trips",
    "fuel",
    "costs",
    "allowances",
    "alerts",
    "routes",
    "drivers",
    "trucks",
]


def exports_dir() -> Path:
    return Path(os.environ.get("TRUCK_INSIGHTS_EXPORT_DIR", PROJECT_ROOT / "exports")).resolve()


def backups_dir() -> Path:
    return Path(os.environ.get("TRUCK_INSIGHTS_BACKUP_DIR", PROJECT_ROOT / "backups")).resolve()


def database_path() -> Path:
    return Path(os.environ.get("TRUCK_INSIGHTS_DATABASE_PATH", DATABASE_PATH)).resolve()


def ensure_under_project_or_env(path: Path, env_key: str) -> Path:
    configured = os.environ.get(env_key)
    if configured:
        path.mkdir(parents=True, exist_ok=True)
        return path
    path.relative_to(PROJECT_ROOT)
    path.mkdir(parents=True, exist_ok=True)
    return path


def month_window(year: int, month: int) -> tuple[date, date]:
    start = date(year, month, 1)
    return start, month_end(start)


def timestamp() -> str:
    return datetime.now().strftime("%Y%m%d_%H%M%S")


def serialize(value: Any) -> Any:
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    return value


def model_dict(item: Any, fields: list[str]) -> dict[str, Any]:
    return {field: serialize(getattr(item, field)) for field in fields}


def write_csv(path: Path, rows: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = sorted({key for row in rows for key in row.keys()}) or ["empty"]
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow({key: serialize(row.get(key, "")) for key in fieldnames})


def folder_size(path: Path) -> int:
    if path.is_file():
        return path.stat().st_size
    return sum(item.stat().st_size for item in path.rglob("*") if item.is_file())


def relative_path(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(PROJECT_ROOT))
    except ValueError:
        return str(path.resolve())


def resolve_safe_child_path(root: Path, item_name: str) -> Path:
    if not item_name or Path(item_name).name != item_name or ".." in Path(item_name).parts:
        raise ValueError("Unsafe item name.")
    root = root.resolve()
    child = (root / item_name).resolve()
    if child.parent != root:
        raise ValueError("Only direct export/backup children can be downloaded.")
    if not child.exists():
        raise FileNotFoundError(item_name)
    return child


def contained_files(path: Path) -> list[str]:
    if not path.is_dir():
        return []
    return sorted(str(item.relative_to(path)) for item in path.rglob("*") if item.is_file())


def item_detail(path: Path, name_key: str) -> dict:
    stat = path.stat()
    files = contained_files(path)
    return {
        name_key: path.name,
        "name": path.name,
        "type": "folder" if path.is_dir() else "file",
        "size_bytes": folder_size(path),
        "created_at": datetime.fromtimestamp(stat.st_ctime),
        "modified_at": datetime.fromtimestamp(stat.st_mtime),
        "contained_files": files,
        "relative_path": relative_path(path),
    }


def zip_folder_to_stream(folder: Path) -> io.BytesIO:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as zipped:
        for item in sorted(folder.rglob("*")):
            if item.is_file():
                zipped.write(item, item.relative_to(folder))
    buffer.seek(0)
    return buffer


def export_detail(export_name: str) -> dict:
    root = ensure_under_project_or_env(exports_dir(), "TRUCK_INSIGHTS_EXPORT_DIR")
    path = resolve_safe_child_path(root, export_name)
    return item_detail(path, "file_name")


def backup_detail(backup_name: str) -> dict:
    root = ensure_under_project_or_env(backups_dir(), "TRUCK_INSIGHTS_BACKUP_DIR")
    path = resolve_safe_child_path(root, backup_name)
    detail = item_detail(path, "backup_name")
    db_name = database_path().name
    files = detail["contained_files"]
    database_files = [name for name in files if Path(name).name == db_name or Path(name).suffix.lower() in {".db", ".sqlite"}]
    docs = [name for name in files if Path(name).suffix.lower() in {".md", ".txt"}]
    detail.update(
        {
            "includes_database": bool(database_files),
            "database_size_bytes": sum((path / name).stat().st_size for name in database_files if (path / name).exists()) if path.is_dir() else (path.stat().st_size if path.name == db_name else 0),
            "docs_included": docs,
        }
    )
    return detail


def export_path_for_download(export_name: str) -> Path:
    return resolve_safe_child_path(ensure_under_project_or_env(exports_dir(), "TRUCK_INSIGHTS_EXPORT_DIR"), export_name)


def backup_path_for_download(backup_name: str) -> Path:
    return resolve_safe_child_path(ensure_under_project_or_env(backups_dir(), "TRUCK_INSIGHTS_BACKUP_DIR"), backup_name)


def create_audit_entry(db: Session, entity_type: str, entity_id: int | None, action: str, old_value: dict | None, new_value: dict | None) -> None:
    db.add(
        models.AuditLog(
            entity_type=entity_type,
            entity_id=entity_id,
            action=action,
            old_value=json.dumps(old_value, default=str) if old_value is not None else None,
            new_value=json.dumps(new_value, default=str) if new_value is not None else None,
        )
    )
    db.commit()


def monthly_counts(db: Session, start: date, end: date, alerts: dict) -> dict[str, int]:
    return {
        "truck_count": db.query(models.Truck).count(),
        "trip_count": filter_by_date(db.query(models.Trip), models.Trip.start_date, start, end).count(),
        "fuel_entry_count": filter_by_date(db.query(models.FuelEntry), models.FuelEntry.date, start, end).count(),
        "cost_entry_count": filter_by_date(db.query(models.CostEntry), models.CostEntry.date, start, end).count(),
        "allowance_count": filter_by_date(db.query(models.AllowanceEntry), models.AllowanceEntry.start_date, start, end).count(),
        "alert_count": alerts["count"],
    }


def monthly_preview(db: Session, year: int, month: int) -> dict:
    start, end = month_window(year, month)
    fleet = calculate_fleet_summary(db, start, end)
    alerts = calculate_alerts(db, start, end)
    counts = monthly_counts(db, start, end, alerts)
    return {
        "year": year,
        "month": month,
        "date_from": start,
        "date_to": end,
        "fleet_summary": {
            "running_cost_per_km": fleet["fleet_totals"].get("running_cost_per_km"),
            "total_cost_per_km": fleet["fleet_totals"].get("total_cost_per_km"),
            "total_trip_km": fleet["fleet_totals"].get("total_trip_km", 0),
            "total_fuel_cost": fleet["fleet_totals"].get("total_fuel_cost", 0),
            "running_cost_total": fleet["fleet_totals"].get("running_cost_total", 0),
            "total_cost_total": fleet["fleet_totals"].get("total_cost_total", 0),
        },
        **counts,
        "estimated_export_filename": f"monthly_export_{year}-{month:02d}_{timestamp()}",
    }


def monthly_rows(db: Session, year: int, month: int) -> dict[str, list[dict[str, Any]]]:
    start, end = month_window(year, month)
    fleet = calculate_fleet_summary(db, start, end)
    trips = list_trip_summaries(db, start, end)
    alerts = calculate_alerts(db, start, end)

    fleet_row = {"date_from": start, "date_to": end, **fleet["fleet_totals"]}
    fuel = filter_by_date(db.query(models.FuelEntry), models.FuelEntry.date, start, end).all()
    costs = filter_by_date(db.query(models.CostEntry), models.CostEntry.date, start, end).all()
    allowances = filter_by_date(db.query(models.AllowanceEntry), models.AllowanceEntry.start_date, start, end).all()

    return {
        "fleet_summary": [fleet_row],
        "truck_summaries": [enrich_truck_summary(db, item) for item in fleet["truck_summaries"]],
        "trips": trips["trips"],
        "fuel": [model_dict(item, ["id", "truck_id", "date", "liters", "total_paid", "price_per_liter", "notes"]) for item in fuel],
        "costs": [model_dict(item, ["id", "truck_id", "date", "category", "subcategory", "description", "amount", "allocation_method", "allocation_months", "valid_from", "valid_until", "notes"]) for item in costs],
        "allowances": [model_dict(item, ["id", "driver_id", "truck_id", "trip_id", "start_date", "end_date", "days_out", "daily_rate", "kilometers", "km_rate", "total_allowance", "notes"]) for item in allowances],
        "alerts": enrich_alerts(db, alerts["alerts"]),
        "routes": [model_dict(item, ["id", "name", "origin", "destination", "default_distance_km", "active", "notes"]) for item in db.query(models.Route).all()],
        "drivers": [model_dict(item, ["id", "name", "phone", "default_daily_allowance_rate", "default_km_allowance_rate", "active", "notes"]) for item in db.query(models.Driver).all()],
        "trucks": [model_dict(item, ["id", "vin_number", "license_plate", "fleet_number", "current_driver_id", "is_refrigerated", "active", "service_interval_km", "last_service_km", "last_service_date", "monthly_insurance_amount", "monthly_finance_amount", "finance_active", "notes"]) for item in db.query(models.Truck).all()],
    }


def create_monthly_export(db: Session, year: int, month: int) -> dict:
    root = ensure_under_project_or_env(exports_dir(), "TRUCK_INSIGHTS_EXPORT_DIR")
    export_name = f"monthly_export_{year}-{month:02d}_{timestamp()}"
    export_path = root / export_name
    rows_by_section = monthly_rows(db, year, month)
    export_path.mkdir(parents=True, exist_ok=False)

    for section, rows in rows_by_section.items():
        write_csv(export_path / f"{section}.csv", rows)

    start, end = month_window(year, month)
    alerts = calculate_alerts(db, start, end)
    counts = monthly_counts(db, start, end, alerts)
    result = {
        "success": True,
        "file_name": export_name,
        "file_path": relative_path(export_path),
        "created_at": datetime.now(),
        "included_sections": SECTIONS,
        "counts": counts,
        "report_settings": report_settings(db),
    }
    create_audit_entry(db, "report_export", None, "created", None, result)
    return result


def list_exports() -> list[dict]:
    root = ensure_under_project_or_env(exports_dir(), "TRUCK_INSIGHTS_EXPORT_DIR")
    items = []
    for item in sorted(root.iterdir(), key=lambda path: path.stat().st_mtime, reverse=True):
        if item.name == ".gitkeep":
            continue
        items.append(
            {
                "file_name": item.name,
                "file_type": "folder" if item.is_dir() else item.suffix.lstrip(".") or "file",
                "size_bytes": folder_size(item),
                "modified_at": datetime.fromtimestamp(item.stat().st_mtime),
            }
        )
    return items


def create_backup(db: Session | None = None) -> dict:
    root = ensure_under_project_or_env(backups_dir(), "TRUCK_INSIGHTS_BACKUP_DIR")
    backup_name = f"backup_{timestamp()}"
    backup_path = root / backup_name
    backup_path.mkdir(parents=True, exist_ok=False)

    source_db = database_path()
    if source_db.exists():
        shutil.copy2(source_db, backup_path / source_db.name)
    for doc_name in ["PROJECT_PLAN.md", "README.md"]:
        source = PROJECT_ROOT / doc_name
        if source.exists():
            shutil.copy2(source, backup_path / doc_name)

    includes_database = source_db.exists()
    database_size = source_db.stat().st_size if includes_database else 0
    docs_included = []
    for doc_name in ["PROJECT_PLAN.md", "README.md"]:
        if (backup_path / doc_name).exists():
            docs_included.append(doc_name)

    result = {
        "success": True,
        "backup_name": backup_name,
        "backup_path": relative_path(backup_path),
        "created_at": datetime.now(),
        "includes_database": includes_database,
        "database_size_bytes": database_size,
        "docs_included": docs_included,
        "size_bytes": folder_size(backup_path),
    }
    if db is not None:
        create_audit_entry(db, "backup", None, "created", None, result)
    return result


def list_backups() -> list[dict]:
    root = ensure_under_project_or_env(backups_dir(), "TRUCK_INSIGHTS_BACKUP_DIR")
    items = []
    for item in sorted(root.iterdir(), key=lambda path: path.stat().st_mtime, reverse=True):
        if item.name == ".gitkeep":
            continue
        items.append(
            {
                "backup_name": item.name,
                "size_bytes": folder_size(item),
                "modified_at": datetime.fromtimestamp(item.stat().st_mtime),
            }
        )
    return items




def setting_value(db: Session, key: str, default: str = "") -> str:
    setting = db.query(models.AppSetting).filter(models.AppSetting.key == key).first()
    return setting.value if setting is not None else default


def report_settings(db: Session) -> dict[str, str]:
    return {
        "business_name": setting_value(db, "business_name", "Truck Insights"),
        "business_address": setting_value(db, "business_address", ""),
        "business_phone": setting_value(db, "business_phone", ""),
        "business_email": setting_value(db, "business_email", ""),
        "report_footer_note": setting_value(db, "report_footer_note", "Driver allowances are shown separately from vehicle running costs."),
        "report_prepared_by": setting_value(db, "report_prepared_by", ""),
    }


def truck_label(truck: models.Truck | None, truck_id: int | None = None) -> str:
    if truck is None:
        return f"Truck #{truck_id}" if truck_id is not None else "N/A"
    return truck.fleet_number or truck.license_plate or truck.vin_number or f"Truck #{truck.id}"


def route_label(route: models.Route | None, route_id: int | None = None) -> str:
    if route is None:
        return f"Route #{route_id}" if route_id is not None else "N/A"
    return route.name or f"Route #{route.id}"


def driver_label(driver: models.Driver | None, driver_id: int | None = None) -> str:
    if driver is None:
        return f"Driver #{driver_id}" if driver_id is not None else "N/A"
    return driver.name or f"Driver #{driver.id}"


def enrich_truck_summary(db: Session, summary: dict[str, Any]) -> dict[str, Any]:
    item = dict(summary)
    truck = db.get(models.Truck, item.get("truck_id")) if item.get("truck_id") is not None else None
    assigned_driver = db.get(models.Driver, truck.current_driver_id) if truck is not None and truck.current_driver_id is not None else None
    item.update(
        {
            "truck_label": truck_label(truck, item.get("truck_id")),
            "vin_number": truck.vin_number if truck is not None else item.get("vin_number"),
            "license_plate": truck.license_plate if truck is not None else item.get("license_plate"),
            "fleet_number": truck.fleet_number if truck is not None else None,
            "assigned_driver_name": driver_label(assigned_driver, truck.current_driver_id if truck is not None else None),
        }
    )
    return item


def enrich_trip_summary(db: Session, summary: dict[str, Any]) -> dict[str, Any]:
    item = dict(summary)
    truck = db.get(models.Truck, item.get("truck_id")) if item.get("truck_id") is not None else None
    route = db.get(models.Route, item.get("route_id")) if item.get("route_id") is not None else None
    driver = db.get(models.Driver, item.get("driver_id")) if item.get("driver_id") is not None else None
    item.update(
        {
            "route_name": route_label(route, item.get("route_id")),
            "truck_label": truck_label(truck, item.get("truck_id")),
            "driver_name": driver_label(driver, item.get("driver_id")),
            "license_plate": truck.license_plate if truck is not None else None,
            "fleet_number": truck.fleet_number if truck is not None else None,
        }
    )
    return item


def enrich_alerts(db: Session, alerts: list[dict[str, Any]]) -> list[dict[str, Any]]:
    enriched = []
    for alert in alerts:
        item = dict(alert)
        truck_id = item.get("truck_id")
        truck = db.get(models.Truck, truck_id) if truck_id is not None else None
        if truck_id is not None:
            item["truck_label"] = truck_label(truck, truck_id)
        enriched.append(item)
    return enriched
def cost_breakdown_from_summary(summary: dict[str, Any]) -> dict[str, float]:
    return {
        "fuel": float(summary.get("total_fuel_cost") or 0),
        "repairs": float(summary.get("allocated_repair_cost") or 0),
        "maintenance": float(summary.get("allocated_maintenance_cost") or 0),
        "tyres": float(summary.get("allocated_tyre_cost") or 0),
        "other": float(summary.get("allocated_other_cost") or 0),
        "insurance": float(summary.get("allocated_insurance_cost") or 0),
        "finance": float(summary.get("allocated_finance_cost") or 0),
        "license": float(summary.get("allocated_license_cost") or 0),
        "total_running_cost": float(summary.get("running_cost_total") or 0),
        "total_vehicle_cost": float(summary.get("total_cost_total") or 0),
    }


def monthly_detail_report(db: Session, year: int, month: int) -> dict:
    start, end = month_window(year, month)
    generated_at = datetime.now()
    fleet = calculate_fleet_summary(db, start, end)
    trip_summaries = list_trip_summaries(db, start, end)
    alerts = calculate_alerts(db, start, end)
    trend = calculate_monthly_trends(db, months=1, date_to=end)[0]
    counts = monthly_counts(db, start, end, alerts)

    ranking = sorted(
        fleet["ranking_by_running_cost_per_km"],
        key=lambda item: (item.get("running_cost_per_km") is None, item.get("running_cost_per_km") or 0),
    )

    return {
        "year": year,
        "month": month,
        "date_from": start,
        "date_to": end,
        "generated_at": generated_at,
        "fleet_summary": fleet["fleet_totals"],
        "monthly_trend_point": trend,
        "truck_summaries": [enrich_truck_summary(db, item) for item in fleet["truck_summaries"]],
        "truck_ranking": [enrich_truck_summary(db, item) for item in ranking],
        "trip_summaries": [enrich_trip_summary(db, item) for item in trip_summaries["trips"]],
        "alerts": enrich_alerts(db, alerts["alerts"]),
        "cost_breakdown": cost_breakdown_from_summary(fleet["fleet_totals"]),
        "counts": counts,
        "report_settings": report_settings(db),
    }


def truck_monthly_detail_report(db: Session, truck_id: int, year: int, month: int) -> dict:
    truck = db.get(models.Truck, truck_id)
    if truck is None:
        from fastapi import HTTPException, status

        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Truck not found")

    start, end = month_window(year, month)
    generated_at = datetime.now()
    truck_summary = calculate_truck_summary(db, truck_id, start, end)
    trip_summaries = list_trip_summaries(db, start, end, truck_id=truck_id)
    all_alerts = calculate_alerts(db, start, end)
    truck_alerts = [alert for alert in all_alerts["alerts"] if alert.get("truck_id") == truck_id]
    trend = calculate_monthly_trends(db, months=1, date_to=end, truck_id=truck_id)[0]

    counts = {
        "trip_count": filter_by_date(db.query(models.Trip).filter(models.Trip.truck_id == truck_id), models.Trip.start_date, start, end).count(),
        "fuel_entry_count": filter_by_date(db.query(models.FuelEntry).filter(models.FuelEntry.truck_id == truck_id), models.FuelEntry.date, start, end).count(),
        "cost_entry_count": filter_by_date(db.query(models.CostEntry).filter(models.CostEntry.truck_id == truck_id), models.CostEntry.date, start, end).count(),
        "allowance_count": filter_by_date(db.query(models.AllowanceEntry).filter(models.AllowanceEntry.truck_id == truck_id), models.AllowanceEntry.start_date, start, end).count(),
        "alert_count": len(truck_alerts),
    }

    return {
        "truck": {**model_dict(truck, ["id", "vin_number", "license_plate", "fleet_number", "current_driver_id", "is_refrigerated", "active", "service_interval_km", "last_service_km", "last_service_date", "monthly_insurance_amount", "monthly_finance_amount", "finance_active", "notes"]), "truck_label": truck_label(truck)},
        "year": year,
        "month": month,
        "date_from": start,
        "date_to": end,
        "generated_at": generated_at,
        "truck_summary": enrich_truck_summary(db, truck_summary),
        "truck_monthly_trend": trend,
        "trip_summaries": [enrich_trip_summary(db, item) for item in trip_summaries["trips"]],
        "alerts": enrich_alerts(db, truck_alerts),
        "cost_breakdown": cost_breakdown_from_summary(truck_summary),
        "counts": counts,
        "report_settings": report_settings(db),
    }


