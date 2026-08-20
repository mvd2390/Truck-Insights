# Truck Insights

Truck Insights is a local-first fleet cost-per-kilometer tracking app for a refrigerated distribution business. It is designed for the business owner to track trucks, drivers, routes, trips, fuel, repairs, maintenance, tyres, license/registration, insurance, optional finance, other costs, allowances, alerts, reports, and backups.

Everything runs on one computer. No cloud services, no accounts, no internet needed after setup.

## Quick Start (Owner)

See `START HERE.txt` in this folder. Short version:

1. Install Python 3.10+ from python.org (tick "Add Python to PATH").
2. Double-click `Setup First Time.bat` (once; needs internet once).
3. Double-click `Start Truck Insights.bat` — the app opens at `http://127.0.0.1:8000`.
4. Double-click `Stop Truck Insights.bat` when finished.

`Start Truck Insights.bat` starts the whole app: one local server hosts both the backend API and the built frontend.

## Owner Docs

- [User Guide](docs/USER_GUIDE.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Portable Handoff](docs/PORTABLE_HANDOFF.md)
- [First Real-World Test](docs/FIRST_REAL_WORLD_TEST.md)
- [Feedback Log Template](docs/FEEDBACK_LOG_TEMPLATE.md)
- [Calculation Checklist](docs/CALCULATION_CHECKLIST.md)
- [Claude Handoff](docs/CLAUDE_HANDOFF.md) (developer/AI reference)

## Tech Stack

- Backend: FastAPI + SQLAlchemy + Pydantic
- Database: SQLite at `data\truck_insights.db` (created automatically on first start)
- Frontend: React + TypeScript + Vite (prebuilt into `frontend\dist`)
- Server: Uvicorn on `http://127.0.0.1:8000`

## Key API Endpoints

All API routes live under `/api`:

```text
GET  /api/health
CRUD /api/drivers /api/trucks /api/routes /api/trips /api/fuel /api/costs /api/allowances /api/settings /api/audit-log
GET  /api/calculations/trucks/{truck_id}/summary
GET  /api/calculations/fleet/summary
GET  /api/calculations/trips
GET  /api/calculations/trips/{trip_id}/summary
GET  /api/calculations/fleet/monthly-trends
GET  /api/calculations/trucks/{truck_id}/monthly-trends
GET  /api/alerts
GET  /api/reports/monthly-preview
GET  /api/reports/monthly-detail
GET  /api/reports/trucks/{truck_id}/monthly-detail
POST /api/reports/monthly-export
GET  /api/reports/exports (+ detail/download)
POST /api/reports/backup
GET  /api/reports/backups (+ detail/download)
```

Date filters (`date_from`, `date_to`) and entity filters (`truck_id`, `driver_id`, `route_id`) are supported on the calculation endpoints.

## Reports and Backups

- Monthly CSV exports are created from the Reports page and saved under `exports\`.
- Manual backups (database + docs) are created from the Reports page and saved under `backups\`.
- Both can be downloaded as ZIP files from the Reports page.
- Printable owner reports use the browser's print dialog (choose "Save as PDF" if wanted).
- Restore-from-backup is intentionally not implemented; backups are safety copies.

## Business Rules (Core)

- Running cost/km = fuel + repairs + maintenance + tyres + other running costs, divided by trip kilometers.
- Total cost/km = running costs + allocated insurance, license/registration, and active finance.
- Driver out-of-town allowances are always kept separate from vehicle cost/km. They appear separately in reports and in the trip "grand total with allowance".
- Trucks, drivers, routes, and trips with linked records cannot be deleted; mark them inactive instead to keep history.

## Developer Notes

Run the backend directly (after `Setup First Time.bat` has created `backend\.venv`):

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Rebuild the frontend after source changes (requires Node/npm):

```powershell
cd frontend
npm install
npm run build
```

The backend serves `frontend\dist` automatically when it exists. Tables are created on startup; there are no Alembic migrations yet, so plan carefully before changing models once real data exists.

## Folder Structure

```text
truck-insights/
  START HERE.txt             Owner quick start
  Setup First Time.bat       One-time setup (creates backend\.venv)
  Start Truck Insights.bat   Starts the app (backend + frontend together)
  Stop Truck Insights.bat    Stops the app
  README.md                  This file
  backend/                   FastAPI app source + requirements.txt
  frontend/                  Frontend source + prebuilt dist\
  data/                      Local SQLite database (created on first start)
  exports/                   Generated CSV exports
  backups/                   Manual backups
  docs/                      Owner and developer guides
  scripts/                   PowerShell scripts used by the .bat launchers
```

## Current Project Status

Final version, ready for real-world use. The app starts with an empty database so the owner enters real trucks, drivers, and routes from scratch. Development/test files (test suite, demo data seeder, dev server scripts, planning docs) were removed in the final cleanup; see `docs/CLAUDE_HANDOFF.md` for the full development reference.
