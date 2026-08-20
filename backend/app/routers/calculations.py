from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from .. import schemas
from ..database import get_db
from ..services.calculations import calculate_fleet_summary, calculate_monthly_trends, calculate_trip_summary, calculate_truck_summary, list_trip_summaries

router = APIRouter()


@router.get("/trucks/{truck_id}/summary", response_model=schemas.TruckCalculationSummary)
def get_truck_summary(
    truck_id: int,
    date_from: date | None = None,
    date_to: date | None = None,
    db: Session = Depends(get_db),
):
    return calculate_truck_summary(db, truck_id, date_from, date_to)


@router.get("/fleet/summary", response_model=schemas.FleetCalculationSummary)
def get_fleet_summary(
    date_from: date | None = None,
    date_to: date | None = None,
    db: Session = Depends(get_db),
):
    return calculate_fleet_summary(db, date_from, date_to)





@router.get("/fleet/monthly-trends", response_model=list[schemas.MonthlyTrendPoint])
def get_fleet_monthly_trends(
    months: int = Query(default=6, ge=1, le=36),
    date_to: date | None = None,
    db: Session = Depends(get_db),
):
    return calculate_monthly_trends(db, months=months, date_to=date_to)


@router.get("/trucks/{truck_id}/monthly-trends", response_model=list[schemas.MonthlyTrendPoint])
def get_truck_monthly_trends(
    truck_id: int,
    months: int = Query(default=6, ge=1, le=36),
    date_to: date | None = None,
    db: Session = Depends(get_db),
):
    return calculate_monthly_trends(db, months=months, date_to=date_to, truck_id=truck_id)

@router.get("/trips", response_model=schemas.TripCalculationList)
def get_trip_summaries(
    date_from: date | None = None,
    date_to: date | None = None,
    truck_id: int | None = None,
    driver_id: int | None = None,
    route_id: int | None = None,
    db: Session = Depends(get_db),
):
    return list_trip_summaries(db, date_from, date_to, truck_id, driver_id, route_id)


@router.get("/trips/{trip_id}/summary", response_model=schemas.TripCalculationSummary)
def get_trip_summary(
    trip_id: int,
    db: Session = Depends(get_db),
):
    return calculate_trip_summary(db, trip_id)

