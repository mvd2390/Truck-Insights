from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import schemas
from ..database import get_db
from ..services.alerts import calculate_alerts

router = APIRouter()


@router.get("", response_model=schemas.AlertList)
def get_alerts(
    date_from: date | None = None,
    date_to: date | None = None,
    db: Session = Depends(get_db),
):
    return calculate_alerts(db, date_from=date_from, date_to=date_to)
