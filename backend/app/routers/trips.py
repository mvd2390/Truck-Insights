from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from .. import crud, models, schemas
from ..database import get_db

router = APIRouter()


@router.post("", response_model=schemas.TripRead, status_code=status.HTTP_201_CREATED)
def create_trip(payload: schemas.TripCreate, db: Session = Depends(get_db)):
    return crud.create_trip(db, payload)


@router.get("", response_model=list[schemas.TripRead])
def list_trips(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.list_items(db, models.Trip, skip, limit)


@router.get("/{item_id}", response_model=schemas.TripRead)
def get_trip(item_id: int, db: Session = Depends(get_db)):
    return crud.get_or_404(db, models.Trip, item_id)


@router.patch("/{item_id}", response_model=schemas.TripRead)
def update_trip(item_id: int, payload: schemas.TripUpdate, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.Trip, item_id)
    return crud.update_trip(db, item, payload)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_trip(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.Trip, item_id)
    crud.ensure_trip_deletable(db, item_id)
    crud.delete_item(db, item)
    crud.create_audit_log(db, "trip", item_id, "deleted", {"id": item_id}, None)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

