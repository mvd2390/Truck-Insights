from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from .. import crud, models, schemas
from ..database import get_db

router = APIRouter()


@router.post("", response_model=schemas.CostEntryRead, status_code=status.HTTP_201_CREATED)
def create_cost_entry(payload: schemas.CostEntryCreate, db: Session = Depends(get_db)):
    return crud.create_cost_entry(db, payload)


@router.get("", response_model=list[schemas.CostEntryRead])
def list_cost_entries(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.list_items(db, models.CostEntry, skip, limit)


@router.get("/{item_id}", response_model=schemas.CostEntryRead)
def get_cost_entry(item_id: int, db: Session = Depends(get_db)):
    return crud.get_or_404(db, models.CostEntry, item_id)


@router.patch("/{item_id}", response_model=schemas.CostEntryRead)
def update_cost_entry(item_id: int, payload: schemas.CostEntryUpdate, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.CostEntry, item_id)
    return crud.update_cost_entry(db, item, payload)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_cost_entry(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.CostEntry, item_id)
    crud.delete_item(db, item)
    crud.create_audit_log(db, "cost_entry", item_id, "deleted", {"id": item_id}, None)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


