from __future__ import annotations

from calendar import monthrange
from datetime import date, timedelta

from sqlalchemy.orm import Session

from .. import crud, models

RUNNING_COST_CATEGORIES = {"repair", "maintenance", "tyres", "other"}
FIXED_COST_CATEGORIES = {"license_registration"}


def safe_divide(numerator: float, denominator: float) -> float | None:
    if denominator == 0:
        return None
    return numerator / denominator


def month_start(value: date) -> date:
    return date(value.year, value.month, 1)


def month_end(value: date) -> date:
    return date(value.year, value.month, monthrange(value.year, value.month)[1])


def add_months(value: date, months: int) -> date:
    month_index = value.month - 1 + months
    year = value.year + month_index // 12
    month = month_index % 12 + 1
    day = min(value.day, monthrange(year, month)[1])
    return date(year, month, day)


def iter_months(start: date, end: date):
    current = month_start(start)
    last = month_start(end)
    while current <= last:
        yield current
        current = add_months(current, 1)


def overlap_days(start_a: date, end_a: date, start_b: date, end_b: date) -> int:
    start = max(start_a, start_b)
    end = min(end_a, end_b)
    if end < start:
        return 0
    return (end - start).days + 1


def filter_by_date(query, column, date_from: date | None, date_to: date | None):
    if date_from is not None:
        query = query.filter(column >= date_from)
    if date_to is not None:
        query = query.filter(column <= date_to)
    return query


def date_window_from_trips(trips: list[models.Trip]) -> tuple[date | None, date | None]:
    if not trips:
        return None, None
    dates = [trip.start_date for trip in trips]
    return min(dates), max(dates)


def default_tyre_allocation_months(db: Session) -> int:
    setting = db.query(models.AppSetting).filter(models.AppSetting.key == "default_tyre_allocation_months").first()
    if setting is None:
        return 12
    try:
        value = int(setting.value)
    except ValueError:
        return 12
    return value if value > 0 else 12


def allocation_for_period(amount: float, allocation_start: date, allocation_end: date, target_start: date | None, target_end: date | None) -> float:
    if target_start is None or target_end is None:
        return amount
    total_days = (allocation_end - allocation_start).days + 1
    if total_days <= 0:
        return 0
    days = overlap_days(allocation_start, allocation_end, target_start, target_end)
    return amount * days / total_days


def monthly_recurring_total(amount: float, trip_months: set[date], date_from: date | None, date_to: date | None) -> float:
    if amount <= 0:
        return 0
    if date_from is None or date_to is None:
        return amount * len(trip_months)

    total = 0.0
    for current in iter_months(date_from, date_to):
        start = current
        end = month_end(current)
        days_in_month = (end - start).days + 1
        days = overlap_days(start, end, date_from, date_to)
        total += amount * days / days_in_month
    return total


def cost_allocation_period(cost: models.CostEntry, tyre_months_default: int) -> tuple[date, date]:
    if cost.category == "license_registration":
        if cost.valid_from is not None and cost.valid_until is not None:
            return cost.valid_from, cost.valid_until
        start = cost.date
        return start, add_months(start, 12) - timedelta(days=1)

    if cost.category == "tyres":
        months = cost.allocation_months or tyre_months_default
        start = cost.date
        return start, add_months(start, months) - timedelta(days=1)

    start = month_start(cost.date)
    return start, month_end(cost.date)


def calculate_truck_summary(db: Session, truck_id: int, date_from: date | None = None, date_to: date | None = None) -> dict:
    truck = crud.get_or_404(db, models.Truck, truck_id)

    trip_query = db.query(models.Trip).filter(models.Trip.truck_id == truck_id)
    trips = filter_by_date(trip_query, models.Trip.start_date, date_from, date_to).all()
    trip_count = len(trips)
    total_trip_km = sum(trip.distance_km for trip in trips)
    trip_months = {month_start(trip.start_date) for trip in trips}

    window_start = date_from
    window_end = date_to
    if window_start is None and window_end is None:
        window_start, window_end = date_window_from_trips(trips)
    elif window_start is None:
        window_start = min((trip.start_date for trip in trips), default=window_end)
    elif window_end is None:
        window_end = max((trip.start_date for trip in trips), default=window_start)

    fuel_query = db.query(models.FuelEntry).filter(models.FuelEntry.truck_id == truck_id)
    fuels = filter_by_date(fuel_query, models.FuelEntry.date, date_from, date_to).all()
    total_fuel_liters = sum(fuel.liters for fuel in fuels)
    total_fuel_cost = sum(fuel.total_paid for fuel in fuels)

    allocated = {
        "license_registration": 0.0,
        "finance": 0.0,
        "insurance": 0.0,
        "tyres": 0.0,
        "repair": 0.0,
        "maintenance": 0.0,
        "other": 0.0,
    }

    costs = db.query(models.CostEntry).filter(models.CostEntry.truck_id == truck_id).all()
    tyre_months = default_tyre_allocation_months(db)
    for cost in costs:
        start, end = cost_allocation_period(cost, tyre_months)
        amount = allocation_for_period(cost.amount, start, end, window_start, window_end)
        if cost.category in allocated:
            allocated[cost.category] += amount

    allocated["insurance"] = monthly_recurring_total(
        truck.monthly_insurance_amount, trip_months, date_from, date_to
    )
    if truck.finance_active:
        allocated["finance"] = monthly_recurring_total(
            truck.monthly_finance_amount, trip_months, date_from, date_to
        )

    allowance_query = db.query(models.AllowanceEntry).filter(models.AllowanceEntry.truck_id == truck_id)
    allowances = filter_by_date(allowance_query, models.AllowanceEntry.start_date, date_from, date_to).all()
    allowance_total = sum(allowance.total_allowance for allowance in allowances)

    running_cost_total = (
        total_fuel_cost
        + allocated["repair"]
        + allocated["maintenance"]
        + allocated["tyres"]
        + allocated["other"]
    )
    allocated_fixed_cost_total = allocated["license_registration"] + allocated["insurance"] + allocated["finance"]
    total_cost_total = running_cost_total + allocated_fixed_cost_total

    return {
        "truck_id": truck.id,
        "vin_number": truck.vin_number,
        "license_plate": truck.license_plate,
        "date_from": date_from,
        "date_to": date_to,
        "total_trip_km": total_trip_km,
        "total_fuel_liters": total_fuel_liters,
        "total_fuel_cost": total_fuel_cost,
        "average_price_per_liter": safe_divide(total_fuel_cost, total_fuel_liters),
        "fuel_consumption_l_per_100km": safe_divide(total_fuel_liters * 100, total_trip_km),
        "fuel_consumption_km_per_liter": safe_divide(total_trip_km, total_fuel_liters),
        "running_cost_total": running_cost_total,
        "running_cost_per_km": safe_divide(running_cost_total, total_trip_km),
        "total_cost_total": total_cost_total,
        "total_cost_per_km": safe_divide(total_cost_total, total_trip_km),
        "allocated_fixed_cost_total": allocated_fixed_cost_total,
        "allocated_license_cost": allocated["license_registration"],
        "allocated_finance_cost": allocated["finance"],
        "allocated_insurance_cost": allocated["insurance"],
        "allocated_tyre_cost": allocated["tyres"],
        "allocated_repair_cost": allocated["repair"],
        "allocated_maintenance_cost": allocated["maintenance"],
        "allocated_other_cost": allocated["other"],
        "allowance_total": allowance_total,
        "trip_count": trip_count,
    }


def calculate_fleet_summary(db: Session, date_from: date | None = None, date_to: date | None = None) -> dict:
    trucks = db.query(models.Truck).all()
    truck_summaries = [calculate_truck_summary(db, truck.id, date_from, date_to) for truck in trucks]
    ranking = sorted(
        truck_summaries,
        key=lambda item: (item["running_cost_per_km"] is None, item["running_cost_per_km"] or 0),
    )

    numeric_fields = [
        "total_trip_km",
        "total_fuel_liters",
        "total_fuel_cost",
        "running_cost_total",
        "total_cost_total",
        "allocated_fixed_cost_total",
        "allocated_license_cost",
        "allocated_finance_cost",
        "allocated_insurance_cost",
        "allocated_tyre_cost",
        "allocated_repair_cost",
        "allocated_maintenance_cost",
        "allocated_other_cost",
        "allowance_total",
        "trip_count",
    ]
    totals = {field: sum(summary[field] for summary in truck_summaries) for field in numeric_fields}
    totals["running_cost_per_km"] = safe_divide(totals["running_cost_total"], totals["total_trip_km"])
    totals["total_cost_per_km"] = safe_divide(totals["total_cost_total"], totals["total_trip_km"])
    totals["average_price_per_liter"] = safe_divide(totals["total_fuel_cost"], totals["total_fuel_liters"])
    totals["fuel_consumption_l_per_100km"] = safe_divide(totals["total_fuel_liters"] * 100, totals["total_trip_km"])
    totals["fuel_consumption_km_per_liter"] = safe_divide(totals["total_trip_km"], totals["total_fuel_liters"])

    return {
        "date_from": date_from,
        "date_to": date_to,
        "fleet_totals": totals,
        "truck_summaries": truck_summaries,
        "ranking_by_running_cost_per_km": ranking,
    }


def calculate_trip_summary(db: Session, trip_id: int) -> dict:
    trip = crud.get_or_404(db, models.Trip, trip_id)
    period_start = month_start(trip.start_date)
    period_end = month_end(trip.start_date)
    monthly_summary = calculate_truck_summary(db, trip.truck_id, period_start, period_end)
    truck_total_km = monthly_summary["total_trip_km"]
    trip_share = trip.distance_km / truck_total_km if truck_total_km > 0 else 0

    allocated_fuel_cost = monthly_summary["total_fuel_cost"] * trip_share
    allocated_repair_cost = monthly_summary["allocated_repair_cost"] * trip_share
    allocated_maintenance_cost = monthly_summary["allocated_maintenance_cost"] * trip_share
    allocated_tyre_cost = monthly_summary["allocated_tyre_cost"] * trip_share
    allocated_other_cost = monthly_summary["allocated_other_cost"] * trip_share
    allocated_insurance_cost = monthly_summary["allocated_insurance_cost"] * trip_share
    allocated_finance_cost = monthly_summary["allocated_finance_cost"] * trip_share
    allocated_license_cost = monthly_summary["allocated_license_cost"] * trip_share

    allowance_total = sum(
        allowance.total_allowance
        for allowance in db.query(models.AllowanceEntry).filter(models.AllowanceEntry.trip_id == trip.id).all()
    )
    running_cost_total = (
        allocated_fuel_cost
        + allocated_repair_cost
        + allocated_maintenance_cost
        + allocated_tyre_cost
        + allocated_other_cost
    )
    total_cost_total = (
        running_cost_total
        + allocated_insurance_cost
        + allocated_finance_cost
        + allocated_license_cost
    )

    return {
        "trip_id": trip.id,
        "truck_id": trip.truck_id,
        "driver_id": trip.driver_id,
        "route_id": trip.route_id,
        "start_date": trip.start_date,
        "end_date": trip.end_date,
        "distance_km": trip.distance_km,
        "running_cost_total": running_cost_total,
        "running_cost_per_km": safe_divide(running_cost_total, trip.distance_km),
        "total_cost_total": total_cost_total,
        "total_cost_per_km": safe_divide(total_cost_total, trip.distance_km),
        "allocated_fuel_cost": allocated_fuel_cost,
        "allocated_repair_cost": allocated_repair_cost,
        "allocated_maintenance_cost": allocated_maintenance_cost,
        "allocated_tyre_cost": allocated_tyre_cost,
        "allocated_other_cost": allocated_other_cost,
        "allocated_insurance_cost": allocated_insurance_cost,
        "allocated_finance_cost": allocated_finance_cost,
        "allocated_license_cost": allocated_license_cost,
        "allowance_total": allowance_total,
        "estimated_grand_total_with_allowance": total_cost_total + allowance_total,
        "allocation_period_start": period_start,
        "allocation_period_end": period_end,
    }


def list_trip_summaries(
    db: Session,
    date_from: date | None = None,
    date_to: date | None = None,
    truck_id: int | None = None,
    driver_id: int | None = None,
    route_id: int | None = None,
) -> dict:
    query = db.query(models.Trip)
    query = filter_by_date(query, models.Trip.start_date, date_from, date_to)
    if truck_id is not None:
        query = query.filter(models.Trip.truck_id == truck_id)
    if driver_id is not None:
        query = query.filter(models.Trip.driver_id == driver_id)
    if route_id is not None:
        query = query.filter(models.Trip.route_id == route_id)

    trips = query.order_by(models.Trip.start_date, models.Trip.id).all()
    summaries = [calculate_trip_summary(db, trip.id) for trip in trips]

    return {
        "count": len(summaries),
        "total_distance_km": sum(summary["distance_km"] for summary in summaries),
        "total_running_cost": sum(summary["running_cost_total"] for summary in summaries),
        "total_vehicle_cost": sum(summary["total_cost_total"] for summary in summaries),
        "total_allowance": sum(summary["allowance_total"] for summary in summaries),
        "total_grand_total_with_allowance": sum(
            summary["estimated_grand_total_with_allowance"] for summary in summaries
        ),
        "trips": summaries,
    }


def calculate_monthly_trends(
    db: Session,
    months: int = 6,
    date_to: date | None = None,
    truck_id: int | None = None,
) -> list[dict]:
    if months < 1:
        months = 1
    end_anchor = month_start(date_to or date.today())
    start_anchor = add_months(end_anchor, -(months - 1))
    points = []

    for current in iter_months(start_anchor, end_anchor):
        start = current
        end = month_end(current)
        if truck_id is None:
            summary = calculate_fleet_summary(db, start, end)
            totals = summary["fleet_totals"]
        else:
            totals = calculate_truck_summary(db, truck_id, start, end)

        points.append(
            {
                "month": current.strftime("%Y-%m"),
                "total_trip_km": totals.get("total_trip_km", 0),
                "trip_count": totals.get("trip_count", 0),
                "total_fuel_cost": totals.get("total_fuel_cost", 0),
                "total_fuel_liters": totals.get("total_fuel_liters", 0),
                "running_cost_total": totals.get("running_cost_total", 0),
                "running_cost_per_km": totals.get("running_cost_per_km"),
                "total_cost_total": totals.get("total_cost_total", 0),
                "total_cost_per_km": totals.get("total_cost_per_km"),
                "average_fuel_l_per_100km": totals.get("fuel_consumption_l_per_100km"),
                "average_km_per_liter": totals.get("fuel_consumption_km_per_liter"),
            }
        )

    return points
