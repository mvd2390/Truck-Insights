from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from . import crud
from .database import Base, SessionLocal, engine, ensure_data_dir
from .routers import alerts, allowances, audit_log, calculations, costs, drivers, fuel, reports, routes, settings, trips, trucks


PROJECT_ROOT = Path(__file__).resolve().parents[2]
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_data_dir()
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        crud.seed_default_settings(db)
    yield


app = FastAPI(title="Truck Insights API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(drivers.router, prefix="/api/drivers", tags=["drivers"])
app.include_router(trucks.router, prefix="/api/trucks", tags=["trucks"])
app.include_router(routes.router, prefix="/api/routes", tags=["routes"])
app.include_router(trips.router, prefix="/api/trips", tags=["trips"])
app.include_router(fuel.router, prefix="/api/fuel", tags=["fuel"])
app.include_router(costs.router, prefix="/api/costs", tags=["costs"])
app.include_router(allowances.router, prefix="/api/allowances", tags=["allowances"])
app.include_router(settings.router, prefix="/api/settings", tags=["settings"])
app.include_router(audit_log.router, prefix="/api/audit-log", tags=["audit-log"])
app.include_router(alerts.router, prefix="/api/alerts", tags=["alerts"])
app.include_router(reports.router, prefix="/api/reports", tags=["reports"])
app.include_router(calculations.router, prefix="/api/calculations", tags=["calculations"])


if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="frontend-assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_frontend(full_path: str):
        if full_path.startswith(("api", "docs", "redoc")) or full_path == "openapi.json":
            raise HTTPException(status_code=404)

        requested_file = FRONTEND_DIST / full_path
        if full_path and requested_file.is_file():
            return FileResponse(requested_file)

        index_file = FRONTEND_DIST / "index.html"
        if index_file.exists():
            return FileResponse(index_file)

        raise HTTPException(status_code=404)
