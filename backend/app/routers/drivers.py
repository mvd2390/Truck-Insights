from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from .. import crud, models, schemas
from ..database import get_db

router = APIRouter()


@router.post("", response_model=schemas.DriverRead, status_code=status.HTTP_201_CREATED)
def create_driver(payload: schemas.DriverCreate, db: Session = Depends(get_db)):
    return crud.create_item(db, models.Driver, payload)


@router.get("", response_model=list[schemas.DriverRead])
def list_drivers(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.list_items(db, models.Driver, skip, limit)


@router.get("/{item_id}", response_model=schemas.DriverRead)
def get_driver(item_id: int, db: Session = Depends(get_db)):
    return crud.get_or_404(db, models.Driver, item_id)


@router.patch("/{item_id}", response_model=schemas.DriverRead)
def update_driver(item_id: int, payload: schemas.DriverUpdate, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.Driver, item_id)
    return crud.update_item(db, item, payload)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_driver(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.Driver, item_id)
    crud.ensure_driver_deletable(db, item_id)
    crud.delete_item(db, item)
    crud.create_audit_log(db, "driver", item_id, "deleted", {"id": item_id}, None)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

