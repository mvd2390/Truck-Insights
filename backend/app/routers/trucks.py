from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from .. import crud, models, schemas
from ..database import get_db

router = APIRouter()


@router.post("", response_model=schemas.TruckRead, status_code=status.HTTP_201_CREATED)
def create_truck(payload: schemas.TruckCreate, db: Session = Depends(get_db)):
    return crud.create_truck(db, payload)


@router.get("", response_model=list[schemas.TruckRead])
def list_trucks(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.list_items(db, models.Truck, skip, limit)


@router.get("/{item_id}", response_model=schemas.TruckRead)
def get_truck(item_id: int, db: Session = Depends(get_db)):
    return crud.get_or_404(db, models.Truck, item_id)


@router.patch("/{item_id}", response_model=schemas.TruckRead)
def update_truck(item_id: int, payload: schemas.TruckUpdate, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.Truck, item_id)
    return crud.update_truck(db, item, payload)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_truck(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.Truck, item_id)
    crud.ensure_truck_deletable(db, item_id)
    crud.delete_item(db, item)
    crud.create_audit_log(db, "truck", item_id, "deleted", {"id": item_id}, None)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


