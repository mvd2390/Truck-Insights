from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from .. import crud, models, schemas
from ..database import get_db

router = APIRouter()


@router.post("", response_model=schemas.RouteRead, status_code=status.HTTP_201_CREATED)
def create_route(payload: schemas.RouteCreate, db: Session = Depends(get_db)):
    return crud.create_item(db, models.Route, payload)


@router.get("", response_model=list[schemas.RouteRead])
def list_routes(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.list_items(db, models.Route, skip, limit)


@router.get("/{item_id}", response_model=schemas.RouteRead)
def get_route(item_id: int, db: Session = Depends(get_db)):
    return crud.get_or_404(db, models.Route, item_id)


@router.patch("/{item_id}", response_model=schemas.RouteRead)
def update_route(item_id: int, payload: schemas.RouteUpdate, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.Route, item_id)
    return crud.update_item(db, item, payload)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_route(item_id: int, db: Session = Depends(get_db)):
    item = crud.get_or_404(db, models.Route, item_id)
    crud.ensure_route_deletable(db, item_id)
    crud.delete_item(db, item)
    crud.create_audit_log(db, "route", item_id, "deleted", {"id": item_id}, None)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

