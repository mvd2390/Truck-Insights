from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from .. import crud, models, schemas
from ..database import get_db

router = APIRouter()


@router.post("", response_model=schemas.AuditLogRead, status_code=status.HTTP_201_CREATED)
def create_audit_log(payload: schemas.AuditLogCreate, db: Session = Depends(get_db)):
    return crud.create_item(db, models.AuditLog, payload)


@router.get("", response_model=list[schemas.AuditLogRead])
def list_audit_logs(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.list_items(db, models.AuditLog, skip, limit)


@router.get("/{item_id}", response_model=schemas.AuditLogRead)
def get_audit_log(item_id: int, db: Session = Depends(get_db)):
    return crud.get_or_404(db, models.AuditLog, item_id)


@router.patch("/{item_id}", response_model=schemas.AuditLogRead)
def update_audit_log(item_id: int, payload: schemas.AuditLogUpdate, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.AuditLog, item_id)
    return crud.update_item(db, item, payload)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_audit_log(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.AuditLog, item_id)
    crud.delete_item(db, item)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
