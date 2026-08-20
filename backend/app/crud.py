import json
from typing import Any, TypeVar

from fastapi import HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from . import models

ModelT = TypeVar("ModelT")

DEFAULT_SETTINGS = {
    "currency": ("NAD", "Default currency for amounts."),
    "license_expiry_warning_days": ("30", "Days before license expiry to warn."),
    "default_tyre_allocation_months": ("12", "Default tyre cost allocation period."),
    "default_repair_allocation_method": ("month", "Default repair cost allocation method."),
    "default_anomaly_threshold_percent": ("20", "Default anomaly threshold percentage."),
    "business_name": ("Truck Insights", "Business name shown on printable reports."),
    "business_address": ("", "Business address shown on printable reports."),
    "business_phone": ("", "Business phone shown on printable reports."),
    "business_email": ("", "Business email shown on printable reports."),
    "report_footer_note": ("Driver allowances are shown separately from vehicle running costs.", "Footer note shown on printable reports."),
    "report_prepared_by": ("", "Prepared-by text shown on printable reports."),
}


def get_or_404(db: Session, model: type[ModelT], item_id: int) -> ModelT:
    item = db.get(model, item_id)
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"{model.__name__} not found")
    return item


def list_items(db: Session, model: type[ModelT], skip: int = 0, limit: int = 100) -> list[ModelT]:
    return db.query(model).offset(skip).limit(limit).all()


def create_item(db: Session, model: type[ModelT], payload: BaseModel) -> ModelT:
    item = model(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def update_item(db: Session, item: ModelT, payload: BaseModel) -> ModelT:
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    return item


def delete_item(db: Session, item: ModelT) -> None:
    db.delete(item)
    db.commit()


PLURAL_LABELS = {
    "trip": "trips",
    "fuel entry": "fuel entries",
    "cost entry": "cost entries",
    "allowance": "allowances",
}


def ensure_no_linked_records(
    db: Session,
    entity_name: str,
    item_id: int,
    checks: list[tuple[str, type, Any]],
    hint: str,
) -> None:
    blockers = []
    for label, model, column in checks:
        count = db.query(model).filter(column == item_id).count()
        if count:
            blockers.append(f"{count} {label if count == 1 else PLURAL_LABELS.get(label, label + 's')}")
    if blockers:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete this {entity_name} because it still has {', '.join(blockers)} linked to it. {hint}",
        )


def ensure_truck_deletable(db: Session, truck_id: int) -> None:
    ensure_no_linked_records(
        db,
        "truck",
        truck_id,
        [
            ("trip", models.Trip, models.Trip.truck_id),
            ("fuel entry", models.FuelEntry, models.FuelEntry.truck_id),
            ("cost entry", models.CostEntry, models.CostEntry.truck_id),
            ("allowance", models.AllowanceEntry, models.AllowanceEntry.truck_id),
        ],
        "Delete those records first, or mark the truck inactive instead to keep its history.",
    )


def ensure_driver_deletable(db: Session, driver_id: int) -> None:
    ensure_no_linked_records(
        db,
        "driver",
        driver_id,
        [
            ("trip", models.Trip, models.Trip.driver_id),
            ("allowance", models.AllowanceEntry, models.AllowanceEntry.driver_id),
        ],
        "Delete those records first, or mark the driver inactive instead to keep their history.",
    )


def ensure_route_deletable(db: Session, route_id: int) -> None:
    ensure_no_linked_records(
        db,
        "route",
        route_id,
        [("trip", models.Trip, models.Trip.route_id)],
        "Delete those trips first, or mark the route inactive instead to keep its history.",
    )


def ensure_trip_deletable(db: Session, trip_id: int) -> None:
    ensure_no_linked_records(
        db,
        "trip",
        trip_id,
        [("allowance", models.AllowanceEntry, models.AllowanceEntry.trip_id)],
        "Delete the linked allowance first, or edit it to unlink it from this trip.",
    )


def validate_optional_driver(db: Session, driver_id: int | None) -> None:
    if driver_id is not None:
        get_or_404(db, models.Driver, driver_id)


def validate_truck(db: Session, truck_id: int) -> None:
    get_or_404(db, models.Truck, truck_id)


def validate_route(db: Session, route_id: int) -> None:
    get_or_404(db, models.Route, route_id)


def create_truck(db: Session, payload: BaseModel) -> models.Truck:
    data = payload.model_dump()
    validate_optional_driver(db, data.get("current_driver_id"))
    item = models.Truck(**data)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def update_truck(db: Session, item: models.Truck, payload: BaseModel) -> models.Truck:
    data = payload.model_dump(exclude_unset=True)
    if "current_driver_id" in data:
        validate_optional_driver(db, data["current_driver_id"])
    for key, value in data.items():
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    return item


def validate_trip_refs(db: Session, data: dict[str, Any], existing: models.Trip | None = None) -> None:
    route_id = data.get("route_id") if "route_id" in data else (existing.route_id if existing else None)
    truck_id = data.get("truck_id") if "truck_id" in data else (existing.truck_id if existing else None)
    driver_id = data.get("driver_id") if "driver_id" in data else (existing.driver_id if existing else None)

    validate_route(db, route_id)
    validate_truck(db, truck_id)
    validate_optional_driver(db, driver_id)


def calculate_trip_distance(db: Session, data: dict[str, Any], existing: models.Trip | None = None) -> float:
    manual_distance = data.get("manual_distance_km")
    start_km = data.get("start_km")
    end_km = data.get("end_km")

    if existing is not None:
        if "manual_distance_km" not in data:
            manual_distance = existing.manual_distance_km
        if "start_km" not in data:
            start_km = existing.start_km
        if "end_km" not in data:
            end_km = existing.end_km

    if manual_distance is not None:
        distance = manual_distance
    elif start_km is not None and end_km is not None:
        if end_km < start_km:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="end_km cannot be less than start_km")
        distance = end_km - start_km
    else:
        route_id = data.get("route_id") or (existing.route_id if existing is not None else None)
        route = get_or_404(db, models.Route, route_id)
        distance = route.default_distance_km

    if distance < 0:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="distance_km cannot be negative")
    return distance


def create_trip(db: Session, payload: BaseModel) -> models.Trip:
    data = payload.model_dump()
    validate_trip_refs(db, data)
    data["distance_km"] = calculate_trip_distance(db, data)
    item = models.Trip(**data)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def update_trip(db: Session, item: models.Trip, payload: BaseModel) -> models.Trip:
    data = payload.model_dump(exclude_unset=True)
    validate_trip_refs(db, data, existing=item)
    for key, value in data.items():
        setattr(item, key, value)
    item.distance_km = calculate_trip_distance(db, data, existing=item)
    db.commit()
    db.refresh(item)
    return item


def fuel_price_per_liter(liters: float, total_paid: float) -> float:
    if liters <= 0:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="liters must be greater than 0")
    if total_paid < 0:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="total_paid cannot be negative")
    return total_paid / liters


def create_fuel_entry(db: Session, payload: BaseModel) -> models.FuelEntry:
    data = payload.model_dump()
    validate_truck(db, data["truck_id"])
    data["price_per_liter"] = fuel_price_per_liter(data["liters"], data["total_paid"])
    item = models.FuelEntry(**data)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def update_fuel_entry(db: Session, item: models.FuelEntry, payload: BaseModel) -> models.FuelEntry:
    data = payload.model_dump(exclude_unset=True)
    if "truck_id" in data:
        validate_truck(db, data["truck_id"])
    for key, value in data.items():
        setattr(item, key, value)
    item.price_per_liter = fuel_price_per_liter(item.liters, item.total_paid)
    db.commit()
    db.refresh(item)
    return item


def create_cost_entry(db: Session, payload: BaseModel) -> models.CostEntry:
    data = payload.model_dump()
    validate_truck(db, data["truck_id"])
    item = models.CostEntry(**data)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def update_cost_entry(db: Session, item: models.CostEntry, payload: BaseModel) -> models.CostEntry:
    data = payload.model_dump(exclude_unset=True)
    if "truck_id" in data:
        validate_truck(db, data["truck_id"])
    for key, value in data.items():
        setattr(item, key, value)
    db.commit()
    db.refresh(item)
    return item


def calculate_allowance(days_out: float, daily_rate: float, kilometers: float, km_rate: float) -> float:
    values = [days_out, daily_rate, kilometers, km_rate]
    if any(value < 0 for value in values):
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="allowance values cannot be negative")
    return days_out * daily_rate + kilometers * km_rate


def validate_allowance_refs(db: Session, data: dict[str, Any], existing: models.AllowanceEntry | None = None) -> None:
    driver_id = data.get("driver_id") if "driver_id" in data else (existing.driver_id if existing else None)
    truck_id = data.get("truck_id") if "truck_id" in data else (existing.truck_id if existing else None)
    trip_id = data.get("trip_id") if "trip_id" in data else (existing.trip_id if existing else None)

    get_or_404(db, models.Driver, driver_id)
    validate_truck(db, truck_id)
    if trip_id is not None:
        get_or_404(db, models.Trip, trip_id)


def create_allowance_entry(db: Session, payload: BaseModel) -> models.AllowanceEntry:
    data = payload.model_dump()
    validate_allowance_refs(db, data)
    data["total_allowance"] = calculate_allowance(
        data["days_out"], data["daily_rate"], data["kilometers"], data["km_rate"]
    )
    item = models.AllowanceEntry(**data)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def update_allowance_entry(db: Session, item: models.AllowanceEntry, payload: BaseModel) -> models.AllowanceEntry:
    data = payload.model_dump(exclude_unset=True)
    validate_allowance_refs(db, data, existing=item)
    for key, value in data.items():
        setattr(item, key, value)
    item.total_allowance = calculate_allowance(item.days_out, item.daily_rate, item.kilometers, item.km_rate)
    db.commit()
    db.refresh(item)
    return item


def seed_default_settings(db: Session) -> None:
    for key, (value, description) in DEFAULT_SETTINGS.items():
        exists = db.query(models.AppSetting).filter(models.AppSetting.key == key).first()
        if exists is None:
            db.add(models.AppSetting(key=key, value=value, description=description))
    db.commit()


def create_audit_log(db: Session, entity_type: str, entity_id: int | None, action: str, old_value: Any = None, new_value: Any = None) -> models.AuditLog | None:
    try:
        item = models.AuditLog(
            entity_type=entity_type,
            entity_id=entity_id,
            action=action,
            old_value=json.dumps(old_value, default=str) if old_value is not None else None,
            new_value=json.dumps(new_value, default=str) if new_value is not None else None,
        )
        db.add(item)
        db.commit()
        db.refresh(item)
        return item
    except Exception:
        db.rollback()
        return None
