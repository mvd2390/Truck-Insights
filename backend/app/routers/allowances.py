from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from .. import crud, models, schemas
from ..database import get_db

router = APIRouter()


@router.post("", response_model=schemas.AllowanceEntryRead, status_code=status.HTTP_201_CREATED)
def create_allowance_entry(payload: schemas.AllowanceEntryCreate, db: Session = Depends(get_db)):
    return crud.create_allowance_entry(db, payload)


@router.get("", response_model=list[schemas.AllowanceEntryRead])
def list_allowance_entries(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.list_items(db, models.AllowanceEntry, skip, limit)


@router.get("/{item_id}", response_model=schemas.AllowanceEntryRead)
def get_allowance_entry(item_id: int, db: Session = Depends(get_db)):
    return crud.get_or_404(db, models.AllowanceEntry, item_id)


@router.patch("/{item_id}", response_model=schemas.AllowanceEntryRead)
def update_allowance_entry(item_id: int, payload: schemas.AllowanceEntryUpdate, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.AllowanceEntry, item_id)
    return crud.update_allowance_entry(db, item, payload)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_allowance_entry(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.AllowanceEntry, item_id)
    crud.delete_item(db, item)
    crud.create_audit_log(db, "allowance_entry", item_id, "deleted", {"id": item_id}, None)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

