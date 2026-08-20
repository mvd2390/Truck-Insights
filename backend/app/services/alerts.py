from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import models
from .calculations import calculate_fleet_summary, calculate_truck_summary, filter_by_date, safe_divide


def setting_int(db: Session, key: str, default: int) -> int:
    setting = db.query(models.AppSetting).filter(models.AppSetting.key == key).first()
    if setting is None:
        return default
    try:
        value = int(setting.value)
    except ValueError:
        return default
    return value


def add_alert(
    alerts: list[dict],
    stable_key: str,
    severity: str,
    category: str,
    title: str,
    message: str,
    truck_id: int | None = None,
    created_for_date: date | None = None,
    metric_value: float | None = None,
    comparison_value: float | None = None,
) -> None:
    alerts.append(
        {
            "stable_key": stable_key,
            "severity": severity,
            "category": category,
            "truck_id": truck_id,
            "title": title,
            "message": message,
            "created_for_date": created_for_date,
            "metric_value": metric_value,
            "comparison_value": comparison_value,
        }
    )


def selected_window(date_from: date | None, date_to: date | None) -> tuple[date, date]:
    end = date_to or date.today()
    start = date_from or (end - timedelta(days=30))
    return start, end


def latest_license_costs(db: Session) -> list[models.CostEntry]:
    rows = (
        db.query(models.CostEntry)
        .filter(models.CostEntry.category == "license_registration", models.CostEntry.valid_until.isnot(None))
        .order_by(models.CostEntry.truck_id, models.CostEntry.valid_until.desc())
        .all()
    )
    latest: dict[int, models.CostEntry] = {}
    for row in rows:
        latest.setdefault(row.truck_id, row)
    return list(latest.values())


def estimated_km_since_service(db: Session, truck: models.Truck) -> float | None:
    if truck.service_interval_km is None or truck.last_service_km is None:
        return None

    query = db.query(models.Trip).filter(models.Trip.truck_id == truck.id)
    if truck.last_service_date is not None:
        query = query.filter(models.Trip.start_date >= truck.last_service_date)
    trips = query.all()
    end_kms = [trip.end_km for trip in trips if trip.end_km is not None]
    if end_kms:
        return max(end_kms) - truck.last_service_km
    return sum(trip.distance_km for trip in trips)


def period_counts(db: Session, truck_id: int, date_from: date, date_to: date) -> tuple[int, int]:
    trip_count = filter_by_date(
        db.query(models.Trip).filter(models.Trip.truck_id == truck_id), models.Trip.start_date, date_from, date_to
    ).count()
    fuel_count = filter_by_date(
        db.query(models.FuelEntry).filter(models.FuelEntry.truck_id == truck_id), models.FuelEntry.date, date_from, date_to
    ).count()
    return trip_count, fuel_count


def calculate_alerts(db: Session, date_from: date | None = None, date_to: date | None = None) -> dict:
    alerts: list[dict] = []
    warning_days = setting_int(db, "license_expiry_warning_days", 30)
    threshold = setting_int(db, "default_anomaly_threshold_percent", 20) / 100
    window_start, window_end = selected_window(date_from, date_to)

    for cost in latest_license_costs(db):
        if cost.valid_until is None:
            continue
        days_left = (cost.valid_until - window_end).days
        if 0 <= days_left <= warning_days:
            add_alert(
                alerts,
                stable_key=f"license_expiry:{cost.truck_id}:{cost.valid_until.isoformat()}",
                severity="warning",
                category="license_expiry",
                truck_id=cost.truck_id,
                title="License expires soon",
                message=f"License/registration expires in {days_left} days.",
                created_for_date=cost.valid_until,
                metric_value=float(days_left),
                comparison_value=float(warning_days),
            )
        elif days_left < 0:
            add_alert(
                alerts,
                stable_key=f"license_expired:{cost.truck_id}:{cost.valid_until.isoformat()}",
                severity="critical",
                category="license_expiry",
                truck_id=cost.truck_id,
                title="License expired",
                message="License/registration is past its valid-until date.",
                created_for_date=cost.valid_until,
                metric_value=float(days_left),
                comparison_value=0,
            )

    fleet_selected = calculate_fleet_summary(db, window_start, window_end)["fleet_totals"]
    fleet_l_100 = fleet_selected.get("fuel_consumption_l_per_100km")
    fleet_cost_km = fleet_selected.get("running_cost_per_km")

    for truck in db.query(models.Truck).order_by(models.Truck.id).all():
        km_since_service = estimated_km_since_service(db, truck)
        if km_since_service is not None and truck.service_interval_km:
            if km_since_service >= truck.service_interval_km:
                add_alert(
                    alerts,
                    stable_key=f"service_due:{truck.id}",
                    severity="critical",
                    category="service_due",
                    truck_id=truck.id,
                    title="Service due",
                    message="Estimated kilometers since service are at or above the service interval.",
                    metric_value=km_since_service,
                    comparison_value=truck.service_interval_km,
                )
            elif km_since_service >= truck.service_interval_km * 0.9:
                add_alert(
                    alerts,
                    stable_key=f"service_soon:{truck.id}",
                    severity="warning",
                    category="service_due",
                    truck_id=truck.id,
                    title="Service nearly due",
                    message="Estimated kilometers since service are within 10% of the service interval.",
                    metric_value=km_since_service,
                    comparison_value=truck.service_interval_km,
                )

        trip_count, fuel_count = period_counts(db, truck.id, window_start, window_end)
        selected = calculate_truck_summary(db, truck.id, window_start, window_end)
        historical = calculate_truck_summary(db, truck.id)

        if fuel_count > 0 and selected["total_trip_km"] == 0:
            add_alert(
                alerts,
                stable_key=f"missing_trips:{truck.id}:{window_start}:{window_end}",
                severity="warning",
                category="missing_data",
                truck_id=truck.id,
                title="Fuel without trip kilometers",
                message="Fuel entries exist in the selected period, but no trip kilometers were recorded.",
                created_for_date=window_end,
            )
        if trip_count > 0 and selected["total_fuel_liters"] == 0:
            add_alert(
                alerts,
                stable_key=f"missing_fuel:{truck.id}:{window_start}:{window_end}",
                severity="info",
                category="missing_data",
                truck_id=truck.id,
                title="Trips without fuel entries",
                message="Trips exist in the selected period, but no fuel entries were recorded.",
                created_for_date=window_end,
            )

        selected_l_100 = selected["fuel_consumption_l_per_100km"]
        historical_l_100 = historical["fuel_consumption_l_per_100km"]
        if selected["total_trip_km"] > 0 and selected["total_fuel_liters"] > 0 and selected_l_100 is not None:
            comparisons = [("history", historical_l_100), ("fleet", fleet_l_100)]
            for label, comparison in comparisons:
                if comparison is not None and comparison > 0 and selected_l_100 > comparison * (1 + threshold):
                    add_alert(
                        alerts,
                        stable_key=f"fuel_anomaly:{label}:{truck.id}:{window_start}:{window_end}",
                        severity="warning",
                        category="fuel_anomaly",
                        truck_id=truck.id,
                        title="High fuel consumption",
                        message=f"Fuel consumption is more than {int(threshold * 100)}% above {label} average.",
                        created_for_date=window_end,
                        metric_value=selected_l_100,
                        comparison_value=comparison,
                    )
                    break

        selected_cost_km = selected["running_cost_per_km"]
        historical_cost_km = historical["running_cost_per_km"]
        if selected["total_trip_km"] > 0 and selected_cost_km is not None:
            comparisons = [("history", historical_cost_km), ("fleet", fleet_cost_km)]
            for label, comparison in comparisons:
                if comparison is not None and comparison > 0 and selected_cost_km > comparison * (1 + threshold):
                    add_alert(
                        alerts,
                        stable_key=f"cost_anomaly:{label}:{truck.id}:{window_start}:{window_end}",
                        severity="warning",
                        category="cost_anomaly",
                        truck_id=truck.id,
                        title="High running cost/km",
                        message=f"Running cost/km is more than {int(threshold * 100)}% above {label} average.",
                        created_for_date=window_end,
                        metric_value=selected_cost_km,
                        comparison_value=comparison,
                    )
                    break

    severity_order = {"critical": 0, "warning": 1, "info": 2}
    alerts.sort(key=lambda item: (severity_order[item["severity"]], item["category"], item.get("truck_id") or 0, item["stable_key"]))
    severity_counts = {"critical": 0, "warning": 0, "info": 0}
    for alert in alerts:
        severity_counts[alert["severity"]] += 1

    return {"count": len(alerts), "severity_counts": severity_counts, "alerts": alerts}
