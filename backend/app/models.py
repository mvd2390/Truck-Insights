from datetime import date, datetime, timezone

from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )


class Driver(TimestampMixin, Base):
    __tablename__ = "drivers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True)
    default_daily_allowance_rate: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    default_km_allowance_rate: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    trucks = relationship("Truck", back_populates="current_driver")
    trips = relationship("Trip", back_populates="driver")
    allowances = relationship("AllowanceEntry", back_populates="driver")


class Truck(TimestampMixin, Base):
    __tablename__ = "trucks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    vin_number: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    license_plate: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    fleet_number: Mapped[str | None] = mapped_column(String(50), nullable=True)
    current_driver_id: Mapped[int | None] = mapped_column(ForeignKey("drivers.id"), nullable=True)
    is_refrigerated: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    service_interval_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    last_service_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    last_service_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    monthly_insurance_amount: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    monthly_finance_amount: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    finance_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    current_driver = relationship("Driver", back_populates="trucks")
    trips = relationship("Trip", back_populates="truck")
    fuel_entries = relationship("FuelEntry", back_populates="truck")
    costs = relationship("CostEntry", back_populates="truck")
    allowances = relationship("AllowanceEntry", back_populates="truck")


class Route(TimestampMixin, Base):
    __tablename__ = "routes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(200), unique=True, nullable=False, index=True)
    origin: Mapped[str | None] = mapped_column(String(200), nullable=True)
    destination: Mapped[str | None] = mapped_column(String(200), nullable=True)
    default_distance_km: Mapped[float] = mapped_column(Float, nullable=False)
    active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    trips = relationship("Trip", back_populates="route")


class Trip(TimestampMixin, Base):
    __tablename__ = "trips"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    route_id: Mapped[int] = mapped_column(ForeignKey("routes.id"), nullable=False, index=True)
    truck_id: Mapped[int] = mapped_column(ForeignKey("trucks.id"), nullable=False, index=True)
    driver_id: Mapped[int | None] = mapped_column(ForeignKey("drivers.id"), nullable=True, index=True)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    start_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    end_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    manual_distance_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    distance_km: Mapped[float] = mapped_column(Float, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    route = relationship("Route", back_populates="trips")
    truck = relationship("Truck", back_populates="trips")
    driver = relationship("Driver", back_populates="trips")
    allowances = relationship("AllowanceEntry", back_populates="trip")


class FuelEntry(TimestampMixin, Base):
    __tablename__ = "fuel_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    truck_id: Mapped[int] = mapped_column(ForeignKey("trucks.id"), nullable=False, index=True)
    date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    liters: Mapped[float] = mapped_column(Float, nullable=False)
    total_paid: Mapped[float] = mapped_column(Float, nullable=False)
    price_per_liter: Mapped[float] = mapped_column(Float, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    truck = relationship("Truck", back_populates="fuel_entries")


class CostEntry(TimestampMixin, Base):
    __tablename__ = "cost_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    truck_id: Mapped[int] = mapped_column(ForeignKey("trucks.id"), nullable=False, index=True)
    date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    subcategory: Mapped[str | None] = mapped_column(String(100), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    amount: Mapped[float] = mapped_column(Float, nullable=False)
    allocation_method: Mapped[str | None] = mapped_column(String(50), default="month", nullable=True)
    allocation_months: Mapped[int | None] = mapped_column(Integer, nullable=True)
    valid_from: Mapped[date | None] = mapped_column(Date, nullable=True)
    valid_until: Mapped[date | None] = mapped_column(Date, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    truck = relationship("Truck", back_populates="costs")


class AllowanceEntry(TimestampMixin, Base):
    __tablename__ = "allowance_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    driver_id: Mapped[int] = mapped_column(ForeignKey("drivers.id"), nullable=False, index=True)
    truck_id: Mapped[int] = mapped_column(ForeignKey("trucks.id"), nullable=False, index=True)
    trip_id: Mapped[int | None] = mapped_column(ForeignKey("trips.id"), nullable=True, index=True)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    days_out: Mapped[float] = mapped_column(Float, nullable=False)
    daily_rate: Mapped[float] = mapped_column(Float, nullable=False)
    kilometers: Mapped[float] = mapped_column(Float, nullable=False)
    km_rate: Mapped[float] = mapped_column(Float, nullable=False)
    total_allowance: Mapped[float] = mapped_column(Float, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    driver = relationship("Driver", back_populates="allowances")
    truck = relationship("Truck", back_populates="allowances")
    trip = relationship("Trip", back_populates="allowances")


class AppSetting(Base):
    __tablename__ = "app_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    key: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    value: Mapped[str] = mapped_column(String(500), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    entity_type: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    entity_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    action: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    old_value: Mapped[str | None] = mapped_column(Text, nullable=True)
    new_value: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
