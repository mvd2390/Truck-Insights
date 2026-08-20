from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from .. import crud, models, schemas
from ..database import get_db

router = APIRouter()


@router.post("", response_model=schemas.AppSettingRead, status_code=status.HTTP_201_CREATED)
def create_setting(payload: schemas.AppSettingCreate, db: Session = Depends(get_db)):
    return crud.create_item(db, models.AppSetting, payload)


@router.get("", response_model=list[schemas.AppSettingRead])
def list_settings(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.list_items(db, models.AppSetting, skip, limit)


@router.get("/{item_id}", response_model=schemas.AppSettingRead)
def get_setting(item_id: int, db: Session = Depends(get_db)):
    return crud.get_or_404(db, models.AppSetting, item_id)


@router.patch("/{item_id}", response_model=schemas.AppSettingRead)
def update_setting(item_id: int, payload: schemas.AppSettingUpdate, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.AppSetting, item_id)
    old_value = {"key": item.key, "value": item.value}
    updated = crud.update_item(db, item, payload)
    crud.create_audit_log(db, "app_setting", item_id, "updated", old_value, {"key": updated.key, "value": updated.value})
    return updated


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_setting(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.AppSetting, item_id)
    crud.delete_item(db, item)
    crud.create_audit_log(db, "app_setting", item_id, "deleted", {"id": item_id}, None)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
