from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session

from .. import schemas
from ..database import get_db
from ..services.reports import (
    backup_detail,
    backup_path_for_download,
    create_backup,
    create_monthly_export,
    export_detail,
    export_path_for_download,
    list_backups,
    list_exports,
    monthly_detail_report,
    monthly_preview,
    truck_monthly_detail_report,
    zip_folder_to_stream,
)

router = APIRouter()




@router.get("/monthly-detail", response_model=schemas.MonthlyDetailReport)
def get_monthly_detail(
    year: int = Query(..., ge=2000, le=2100),
    month: int = Query(..., ge=1, le=12),
    db: Session = Depends(get_db),
):
    return monthly_detail_report(db, year, month)


@router.get("/trucks/{truck_id}/monthly-detail", response_model=schemas.TruckMonthlyDetailReport)
def get_truck_monthly_detail(
    truck_id: int,
    year: int = Query(..., ge=2000, le=2100),
    month: int = Query(..., ge=1, le=12),
    db: Session = Depends(get_db),
):
    return truck_monthly_detail_report(db, truck_id, year, month)

@router.get("/monthly-preview", response_model=schemas.MonthlyReportPreview)
def get_monthly_preview(
    year: int = Query(..., ge=2000, le=2100),
    month: int = Query(..., ge=1, le=12),
    db: Session = Depends(get_db),
):
    return monthly_preview(db, year, month)


@router.post("/monthly-export", response_model=schemas.MonthlyExportResponse)
def post_monthly_export(
    year: int = Query(..., ge=2000, le=2100),
    month: int = Query(..., ge=1, le=12),
    db: Session = Depends(get_db),
):
    return create_monthly_export(db, year, month)


@router.get("/exports", response_model=list[schemas.ExportFileItem])
def get_exports():
    return list_exports()


@router.get("/exports/{export_name}", response_model=schemas.ExportDetail)
def get_export_detail(export_name: str):
    try:
        return export_detail(export_name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Export not found")


@router.get("/exports/{export_name}/download")
def download_export(export_name: str):
    try:
        path = export_path_for_download(export_name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Export not found")
    if path.is_dir():
        return StreamingResponse(
            zip_folder_to_stream(path),
            media_type="application/zip",
            headers={"Content-Disposition": f'attachment; filename="{path.name}.zip"'},
        )
    return FileResponse(path, filename=path.name)


@router.post("/backup", response_model=schemas.BackupCreateResponse)
def post_backup(db: Session = Depends(get_db)):
    return create_backup(db)


@router.get("/backups", response_model=list[schemas.BackupFileItem])
def get_backups():
    return list_backups()


@router.get("/backups/{backup_name}", response_model=schemas.BackupDetail)
def get_backup_detail(backup_name: str):
    try:
        return backup_detail(backup_name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Backup not found")


@router.get("/backups/{backup_name}/download")
def download_backup(backup_name: str):
    try:
        path = backup_path_for_download(backup_name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Backup not found")
    if path.is_dir():
        return StreamingResponse(
            zip_folder_to_stream(path),
            media_type="application/zip",
            headers={"Content-Disposition": f'attachment; filename="{path.name}.zip"'},
        )
    return FileResponse(path, filename=path.name)

