# Claude Handoff: Truck Insights

This document is a detailed handoff for continuing work on Truck Insights with Claude or another coding assistant. It explains what the app is, where it lives, what has already been built, how the code is structured, what the business rules are, how to run and test it, known caveats, and how future work should be approached.

## 0. Final Cleanup Notice (2026-07-09)

The project was finalized for real-world owner use and development/test files were removed at the user's request. Sections below that mention these files are historical:

- `backend\tests\` (65-test pytest suite) — removed. There is no automated test suite anymore. Verify changes by building the frontend and booting the app manually. The tests are recoverable from git history if the project is ever versioned, or must be rewritten.
- `backend\scripts\seed_dev_data.py` (demo data seeder) — removed. Never reintroduce demo data into the owner's real database.
- `scripts\start_backend.ps1`, `start_frontend.ps1`, `start_app.ps1`, `build_frontend.ps1`, `run_backend_tests.ps1`, `prepare_usb_package.ps1` — removed. Only `setup_first_time.ps1`, `start_production_app.ps1`, and `stop_app.ps1` remain (used by the root .bat launchers).
- `PROJECT_PLAN.md`, `docs\BUILD_NOTES.md`, `docs\CODEX_WORKFLOW.md`, `docs\MVP_READINESS_CHECKLIST.md` — removed. This handoff and `README.md` are the development references now.
- `pytest` and `httpx` were removed from `backend\requirements.txt` (runtime deps only: fastapi, uvicorn, sqlalchemy, pydantic).
- The database ships empty; the app creates it on first start.

Dev-mode commands still work directly: `.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload` from `backend\` for the API, and `npm install && npm run dev` from `frontend\` for the Vite dev server.

## 1. Absolute Project Location and Safety Rules

Primary project folder:

```text
H:\AI stuff\truck-insights
```

The wider `H:\AI stuff` folder contains other unrelated files/projects. Do not inspect, modify, delete, move, or reorganize anything outside:

```text
H:\AI stuff\truck-insights
```

When working on this project:

- Keep changes scoped to the current task.
- Do not rewrite the app unless explicitly asked.
- Do not add authentication, OCR, uploads, cloud sync, restore-from-backup, or PDF generation libraries unless explicitly asked.
- Do not add heavy dependencies without a strong reason.
- Preserve the simplified MVP navigation: Dashboard, Operations, Reports, Settings, Audit Log.
- Preserve local-first behavior.
- Preserve the dark purple/blue visual design direction.
- Always report changed files, run commands, test results, errors, assumptions, and next recommended options.
- Avoid unnecessary refactors.
- Update docs when important behavior or decisions change.
- Be careful with real business data in `data\truck_insights.db`, `exports`, and `backups`.

Generated/dependency folders can be huge. Avoid reading these unless needed:

```text
backend\.venv
frontend\node_modules
frontend\dist
release
backend\.pytest_cache
__pycache__
```

Use `rg --files` with ignore patterns when creating inventories.

## 2. What Truck Insights Is

Truck Insights is a local-first fleet cost-per-kilometer tracking app for a refrigerated distribution business. The main user is the business owner or manager. The app helps the owner track vehicle costs, driver allowances, trips, fuel, repairs, maintenance, tyres, license/registration, insurance, optional finance, reports, backups, and alerts.

The business context is refrigerated distribution in Namibia-style operations. Demo data includes routes such as:

- Windhoek City Deliveries
- Windhoek to Swakopmund
- Windhoek to Walvis Bay
- Windhoek to Otjiwarongo
- Windhoek to Oshakati

The app is meant to answer practical owner questions:

- Which truck is cheapest or most expensive per kilometer?
- What is the fleet running cost per kilometer?
- What is total vehicle cost per kilometer after fixed costs?
- Which trips are expensive?
- Are fuel consumption or repair costs unusual?
- Are licenses expiring?
- Are there missing fuel/trip records?
- What monthly report can be printed or exported?
- Can the data be backed up locally before cleanup or handoff?

## 3. MVP Scope and Non-Goals

Current MVP scope:

- Single-user.
- Local-first.
- SQLite database on local disk.
- FastAPI backend.
- React + TypeScript + Vite frontend.
- Manual data entry.
- Manual fuel entries, no OCR.
- CSV exports.
- Browser-printable reports.
- Local backup ZIP downloads.
- Portable handoff folder support for Windows.

Out of scope unless explicitly requested:

- Cloud sync.
- Authentication/user accounts.
- Multi-user permissions.
- OCR.
- File uploads.
- GPS tracking.
- Mobile app packaging.
- Accounting integration.
- Restore-from-backup workflow.
- Native installer or true no-dependency executable.
- PDF generation library. Printable reports currently use browser print or Save as PDF.

## 4. Current Status

The project has progressed through Phase 8C.

Current status summary:

- Backend CRUD foundation is implemented.
- Backend validation is implemented.
- Core cost calculations are implemented.
- Trip-level summaries are implemented.
- Demo seed data exists.
- React frontend exists.
- CRUD/data-entry pages exist for trucks, drivers, routes, trips, fuel, costs, and allowances.
- Dashboard, alerts, charts, trends, and truck detail drilldown exist.
- Reports, CSV export, backup, ZIP downloads, audit log, settings, and printable reports exist.
- Main navigation has been consolidated to Dashboard, Operations, Reports, Settings, Audit Log.
- Local production mode exists: backend serves built frontend from `frontend\dist` at `http://127.0.0.1:8000`.
- Portable handoff scripts exist: first-time setup, start, stop, and package preparation.
- A portable folder has been generated under `release\Truck Insights Portable`.

Last known verification from Phase 8D:

- Backend tests: `65 passed`.
- Frontend build: passed.
- Package preparation script: created `release\Truck Insights Portable`.
- Fresh backend import serves `/` from `frontend\dist` and `/api/health` from API.
- Live browser verification on port 8000 was blocked by an existing stale uvicorn process in the Codex environment. The launcher was updated to detect that condition safely.

## 5. Important Known Environment Caveat

At the end of Phase 8C, this development machine had an existing listener on port 8000:

```text
python.exe -m uvicorn app.main:app --reload
```

Resolved in Phase 8D: that stale listener turned out to be the dev server of a different project (`H:\AI stuff\Financial Tracker Proejct`), which also runs a FastAPI `app.main:app`. It was stopped with user-visible reporting. The lesson stands: check the owning process command line (and its venv path) before assuming a port-8000 uvicorn is Truck Insights. Do not kill random Python/uvicorn processes unless the user explicitly approves or you can prove which project they belong to.

The production launcher now checks both:

- `http://127.0.0.1:8000/api/health`
- `http://127.0.0.1:8000/`

If API health is ok but `/` does not serve the built frontend, it tells the user to stop the old backend process instead of pretending local production is ready.

## 6. High-Level Architecture

```text
truck-insights/
  PROJECT_PLAN.md
  README.md
  Setup First Time.bat
  Start Truck Insights.bat
  Stop Truck Insights.bat
  backend/
    app/
      main.py
      database.py
      models.py
      schemas.py
      crud.py
      routers/
      services/
    scripts/
      seed_dev_data.py
    tests/
    requirements.txt
  frontend/
    src/
      api/
      components/
      pages/
      App.tsx
      main.tsx
      styles.css
      dataRefresh.ts
      truckColors.ts
      formatters.ts
      formUtils.ts
    public/
    dist/
    package.json
    vite.config.ts
    tsconfig.json
  data/
    truck_insights.db
  exports/
  backups/
  docs/
  scripts/
  release/
```

## 7. Root Files

Important root files:

- `PROJECT_PLAN.md`: original product and technical planning document. Note: its final "Current Status" section still says Phase 0 in places, so prefer `README.md`, `docs\BUILD_NOTES.md`, and this handoff for current state.
- `README.md`: setup, run commands, endpoint notes, reports/backups, current status.
- `.gitignore`: ignores virtualenv, caches, local DB files, exports/backups contents, `.env`, frontend `node_modules`, frontend `dist`, and TypeScript build info.
- `Setup First Time.bat`: user-facing launcher for `scripts\setup_first_time.ps1`.
- `Start Truck Insights.bat`: user-facing launcher for local production start.
- `Stop Truck Insights.bat`: user-facing launcher for local production stop.

## 8. Backend Stack

Backend:

- FastAPI
- SQLAlchemy ORM
- SQLite
- Pydantic
- pytest
- Uvicorn

Backend requirements are in:

```text
backend\requirements.txt
```

Database configuration:

```text
backend\app\database.py
```

Important database paths:

```text
Project root: H:\AI stuff\truck-insights
SQLite DB:    H:\AI stuff\truck-insights\data\truck_insights.db
```

The backend currently creates tables on startup:

```python
Base.metadata.create_all(bind=engine)
```

There are no Alembic migrations yet. This matters for future schema changes. If Claude changes models after real data exists, it must plan a migration or a careful manual upgrade path.

## 9. Backend Entry Point

Main backend entry:

```text
backend\app\main.py
```

Behavior:

- Ensures `data` directory exists.
- Creates SQLite tables on startup.
- Seeds default settings on startup.
- Adds CORS for Vite development:
  - `http://localhost:5173`
  - `http://127.0.0.1:5173`
- Mounts API routers under `/api`.
- If `frontend\dist` exists, serves built frontend assets and SPA fallback:
  - assets mounted at `/assets`
  - non-API paths return `frontend\dist\index.html`
  - `/api`, `/docs`, `/redoc`, `openapi.json` remain protected from SPA fallback.

Production mode target:

```text
http://127.0.0.1:8000
```

Vite dev mode target:

```text
http://127.0.0.1:5173
```

## 10. Backend Data Model

Model file:

```text
backend\app\models.py
```

Main tables:

### `drivers`

Represents drivers.

Fields:

- `id`
- `name`
- `phone`
- `default_daily_allowance_rate`
- `default_km_allowance_rate`
- `active`
- `notes`
- timestamps

Relationships:

- trucks where current driver
- trips
- allowances

### `trucks`

Represents refrigerated trucks and fixed-cost settings.

Fields:

- `id`
- `vin_number` unique, indexed
- `license_plate`
- `fleet_number`
- `current_driver_id`
- `is_refrigerated`
- `active`
- `service_interval_km`
- `last_service_km`
- `last_service_date`
- `monthly_insurance_amount`
- `monthly_finance_amount`
- `finance_active`
- `notes`
- timestamps

Relationships:

- current driver
- trips
- fuel entries
- costs
- allowances

Important product rule:

- Trucks are primarily identified by VIN but UI also shows license plate and fleet number.
- Truck has one current driver, but trips preserve their own `driver_id`.

### `routes`

Saved delivery routes.

Fields:

- `id`
- `name`
- `origin`
- `destination`
- `default_distance_km`
- `active`
- `notes`
- timestamps

### `trips`

Delivery trips.

Fields:

- `id`
- `route_id`
- `truck_id`
- `driver_id`
- `start_date`
- `end_date`
- `start_km`
- `end_km`
- `manual_distance_km`
- `distance_km`
- `notes`
- timestamps

Trip distance rules:

1. If `manual_distance_km` is provided, use it.
2. Else if `start_km` and `end_km` are provided, use `end_km - start_km`.
3. Else use linked route `default_distance_km`.
4. Reject negative distance.
5. Reject `end_km < start_km`.

### `fuel_entries`

Manual fuel entries linked to trucks.

Fields:

- `id`
- `truck_id`
- `date`
- `liters`
- `total_paid`
- `price_per_liter`
- `notes`
- timestamps

Rules:

- `liters > 0`
- `total_paid >= 0`
- `price_per_liter = total_paid / liters`
- Fuel entries are manual, no OCR.

### `cost_entries`

Vehicle costs.

Fields:

- `id`
- `truck_id`
- `date`
- `category`
- `subcategory`
- `description`
- `amount`
- `allocation_method`
- `allocation_months`
- `valid_from`
- `valid_until`
- `notes`
- timestamps

Allowed categories in schemas:

- `repair`
- `maintenance`
- `tyres`
- `license_registration`
- `other`

Rules:

- `amount >= 0`
- repairs and maintenance are running costs
- tyres are running costs and can be spread over `allocation_months`
- license/registration is fixed/ownership cost, spread over validity period or 12 months
- other costs are running costs

### `allowance_entries`

Driver out-of-town allowances.

Fields:

- `id`
- `driver_id`
- `truck_id`
- `trip_id`
- `start_date`
- `end_date`
- `days_out`
- `daily_rate`
- `kilometers`
- `km_rate`
- `total_allowance`
- `notes`
- timestamps

Rules:

- `days_out >= 0`
- `daily_rate >= 0`
- `kilometers >= 0`
- `km_rate >= 0`
- `total_allowance = days_out * daily_rate + kilometers * km_rate`
- Allowances are separate from vehicle running and total cost per kilometer.
- Allowances appear in reports separately and contribute to trip "grand total with allowance".

### `app_settings`

Key-value settings.

Seeded defaults include:

- `currency`
- `license_expiry_warning_days`
- `default_tyre_allocation_months`
- `default_repair_allocation_method`
- `default_anomaly_threshold_percent`
- `business_name`
- `business_address`
- `business_phone`
- `business_email`
- `report_footer_note`
- `report_prepared_by`

### `audit_logs`

Audit log table.

Fields:

- `id`
- `entity_type`
- `entity_id`
- `action`
- `old_value`
- `new_value`
- `created_at`

Used for report/backup actions, settings updates/deletes, and CRUD deletes in later phases.

## 11. Backend Schemas

Schema file:

```text
backend\app\schemas.py
```

Includes create/update/read schemas for:

- Driver
- Truck
- Route
- Trip
- FuelEntry
- CostEntry
- AllowanceEntry
- AppSetting
- AuditLog

Also includes response schemas for:

- TruckCalculationSummary
- FleetCalculationSummary
- TripCalculationSummary
- TripCalculationList
- MonthlyTrendPoint
- AlertItem
- AlertList
- MonthlyReportPreview
- MonthlyExportResponse
- ExportFileItem
- ExportDetail
- BackupCreateResponse
- BackupFileItem
- BackupDetail
- MonthlyDetailReport
- TruckMonthlyDetailReport

Pydantic validators enforce:

- nonnegative numeric fields
- fuel liters > 0
- cost amount >= 0
- trip `end_km >= start_km` where both are provided

## 12. CRUD and Validation Logic

CRUD helper file:

```text
backend\app\crud.py
```

Important behavior:

- `get_or_404` returns FastAPI 404 if record missing.
- generic list/create/update/delete helpers exist.
- truck create/update validates optional `current_driver_id`.
- trip create/update validates route, truck, optional driver.
- trip create/update computes `distance_km`.
- fuel create/update validates truck and computes price per liter.
- cost create/update validates truck.
- allowance create/update validates driver, truck, optional trip and computes total allowance.
- `seed_default_settings` inserts missing default settings on startup.
- `create_audit_log` is intentionally resilient: catches exceptions, rolls back, returns `None`.

Relationship validation was deliberately added to prevent broken foreign keys through the API.

## 13. Backend Routers and API Endpoints

All API routes are mounted under `/api`.

Health:

```text
GET /api/health
```

CRUD routers:

```text
POST   /api/drivers
GET    /api/drivers
GET    /api/drivers/{item_id}
PATCH  /api/drivers/{item_id}
DELETE /api/drivers/{item_id}

POST   /api/trucks
GET    /api/trucks
GET    /api/trucks/{item_id}
PATCH  /api/trucks/{item_id}
DELETE /api/trucks/{item_id}

POST   /api/routes
GET    /api/routes
GET    /api/routes/{item_id}
PATCH  /api/routes/{item_id}
DELETE /api/routes/{item_id}

POST   /api/trips
GET    /api/trips
GET    /api/trips/{item_id}
PATCH  /api/trips/{item_id}
DELETE /api/trips/{item_id}

POST   /api/fuel
GET    /api/fuel
GET    /api/fuel/{item_id}
PATCH  /api/fuel/{item_id}
DELETE /api/fuel/{item_id}

POST   /api/costs
GET    /api/costs
GET    /api/costs/{item_id}
PATCH  /api/costs/{item_id}
DELETE /api/costs/{item_id}

POST   /api/allowances
GET    /api/allowances
GET    /api/allowances/{item_id}
PATCH  /api/allowances/{item_id}
DELETE /api/allowances/{item_id}

POST   /api/settings
GET    /api/settings
GET    /api/settings/{item_id}
PATCH  /api/settings/{item_id}
DELETE /api/settings/{item_id}

POST   /api/audit-log
GET    /api/audit-log
GET    /api/audit-log/{item_id}
PATCH  /api/audit-log/{item_id}
DELETE /api/audit-log/{item_id}
```

Calculation endpoints:

```text
GET /api/calculations/trucks/{truck_id}/summary
GET /api/calculations/fleet/summary
GET /api/calculations/fleet/monthly-trends
GET /api/calculations/trucks/{truck_id}/monthly-trends
GET /api/calculations/trips
GET /api/calculations/trips/{trip_id}/summary
```

Useful filters:

- `date_from`
- `date_to`
- `truck_id`
- `driver_id`
- `route_id`
- `months`

Alerts:

```text
GET /api/alerts
```

Reports and backups:

```text
GET  /api/reports/monthly-preview
GET  /api/reports/monthly-detail
GET  /api/reports/trucks/{truck_id}/monthly-detail
POST /api/reports/monthly-export
GET  /api/reports/exports
GET  /api/reports/exports/{export_name}
GET  /api/reports/exports/{export_name}/download
POST /api/reports/backup
GET  /api/reports/backups
GET  /api/reports/backups/{backup_name}
GET  /api/reports/backups/{backup_name}/download
```

## 14. Calculation Logic

Core calculation file:

```text
backend\app\services\calculations.py
```

### Running cost per kilometer

Running cost includes:

- fuel
- repairs
- maintenance
- tyres
- other running costs

Running cost excludes:

- insurance
- license/registration
- finance
- driver allowances

Formula:

```text
running_cost_per_km = running_cost_total / total_trip_km
```

Returns `None` when denominator is zero.

### Total vehicle cost per kilometer

Total vehicle cost includes running costs plus:

- allocated license/registration
- allocated insurance
- allocated finance when `finance_active` is true

Total vehicle cost excludes:

- driver allowances

Formula:

```text
total_cost_per_km = total_cost_total / total_trip_km
```

Returns `None` when denominator is zero.

### Fuel metrics

For a truck/period:

```text
average_price_per_liter = total_fuel_cost / total_fuel_liters
fuel_consumption_l_per_100km = total_fuel_liters * 100 / total_trip_km
fuel_consumption_km_per_liter = total_trip_km / total_fuel_liters
```

Returns `None` when denominator is zero.

### Allocation behavior

License/registration:

- Uses `valid_from` and `valid_until` if provided.
- Else assumes 12 months from cost date.
- Allocated by overlap days with requested date window.

Tyres:

- Uses `allocation_months` or setting `default_tyre_allocation_months`.
- Allocated over that period by overlap days.

Repair/maintenance/other:

- Allocated across the month of the cost date.

Insurance:

- Uses truck `monthly_insurance_amount`.
- Allocated by month/trip months.

Finance:

- Uses truck `monthly_finance_amount`.
- Only included when `finance_active` is true.

Allowances:

- Tracked separately.
- Not included in running cost/km or total vehicle cost/km.
- Included in trip `estimated_grand_total_with_allowance`.

### Trip-level allocation

Trip summaries allocate monthly truck costs to a trip by distance share:

```text
trip_share = trip.distance_km / truck_total_km_for_trip_month
```

Then monthly fuel/running/fixed costs are multiplied by `trip_share`.

## 15. Alert Logic

Alert service:

```text
backend\app\services\alerts.py
```

Current alert categories:

- `license_expiry`
- `service_due`
- `fuel_anomaly`
- `cost_anomaly`
- `missing_data`

Severity levels:

- `critical`
- `warning`
- `info`

Alert behavior:

- License expiring within setting `license_expiry_warning_days` creates warning.
- Expired license creates critical.
- Service due or nearly due based on `service_interval_km`, `last_service_km`, `last_service_date`, and trip/odometer data.
- Fuel entries with no trip kilometers create missing data warning.
- Trips with no fuel entries create missing data info.
- Fuel anomaly compares selected period fuel L/100km to history and fleet average.
- Cost anomaly compares running cost/km to history and fleet average.
- Threshold uses setting `default_anomaly_threshold_percent`, default 20%.

## 16. Reports, Exports, Backups

Report service:

```text
backend\app\services\reports.py
```

Report behavior:

- Monthly preview summarizes counts and key fleet totals.
- Monthly detail returns printable owner-report data.
- Truck monthly detail returns printable single-truck report data.
- CSV monthly export creates folder under `exports`.
- Export download wraps export folder as ZIP.
- Backup creates folder under `backups` and copies database plus key docs.
- Backup download wraps backup folder as ZIP.
- Path validation prevents escaping configured export/backup directories.
- Audit entries are created for report exports and backups.

Environment overrides supported:

- `TRUCK_INSIGHTS_EXPORT_DIR`
- `TRUCK_INSIGHTS_BACKUP_DIR`
- `TRUCK_INSIGHTS_DATABASE_PATH`

Current restore behavior:

- Restore-from-backup is intentionally not implemented.
- The UI and docs say backups are safety/export workflow only.

## 17. Demo Seed Data

Seed script:

```text
backend\scripts\seed_dev_data.py
```

Behavior:

- Adds realistic demo/development data.
- Idempotent: detects known demo records and skips by default.
- Supports `--reset-seed`, which removes only known demo records before reseeding.

Demo coverage:

- 3 drivers
- 3 refrigerated trucks
- 5 routes
- multiple trips across months
- multiple fuel entries
- repairs, maintenance, tyres, license/registration, other costs
- trip-linked allowances

Run:

```powershell
cd "H:\AI stuff\truck-insights\backend"
.\.venv\Scripts\python.exe scripts\seed_dev_data.py
```

Reset demo records only:

```powershell
.\.venv\Scripts\python.exe scripts\seed_dev_data.py --reset-seed
```

## 18. Frontend Stack

Frontend:

- React
- TypeScript
- Vite
- Plain CSS
- No heavy UI framework
- No chart library; simple custom SVG/div charts/components

Package file:

```text
frontend\package.json
```

Scripts:

```text
npm run dev
npm run build
npm run typecheck
npm run preview
```

Dependencies:

- `react`
- `react-dom`
- `vite`
- `typescript`
- `@vitejs/plugin-react`

## 19. Frontend App Structure

Main app:

```text
frontend\src\App.tsx
```

Main navigation pages:

- Dashboard
- Operations
- Reports
- Settings
- Audit Log

The app does not use a routing library. It uses local React state:

```ts
type Page = 'dashboard' | 'operations' | 'reports' | 'settings' | 'audit-log';
```

Operations is a nested workspace:

```text
frontend\src\pages\OperationsPage.tsx
```

Operations tabs:

- Trips
- Fuel
- Costs
- Allowances
- Trucks
- Drivers
- Routes

Frontend pages:

```text
frontend\src\pages\DashboardPage.tsx
frontend\src\pages\OperationsPage.tsx
frontend\src\pages\TripsPage.tsx
frontend\src\pages\FuelPage.tsx
frontend\src\pages\CostsPage.tsx
frontend\src\pages\AllowancesPage.tsx
frontend\src\pages\TrucksPage.tsx
frontend\src\pages\DriversPage.tsx
frontend\src\pages\RoutesPage.tsx
frontend\src\pages\ReportsPage.tsx
frontend\src\pages\SettingsPage.tsx
frontend\src\pages\AuditLogPage.tsx
```

Frontend components:

```text
frontend\src\components\AppShell.tsx
frontend\src\components\StatCard.tsx
frontend\src\components\DataTable.tsx
frontend\src\components\LoadingState.tsx
frontend\src\components\ErrorState.tsx
frontend\src\components\FormStatus.tsx
frontend\src\components\RowActions.tsx
frontend\src\components\AlertList.tsx
frontend\src\components\TrendChart.tsx
frontend\src\components\CostBreakdownChart.tsx
frontend\src\components\TruckDetailPanel.tsx
```

Helpers:

```text
frontend\src\api\client.ts
frontend\src\api\types.ts
frontend\src\formatters.ts
frontend\src\formUtils.ts
frontend\src\dataRefresh.ts
frontend\src\truckColors.ts
frontend\src\styles.css
```

## 20. Frontend API Client

API client:

```text
frontend\src\api\client.ts
```

Base URL behavior:

- If `VITE_API_BASE_URL` is set, use it.
- Else if `window.location.port === '8000'`, use same origin with empty base URL.
- Else default to `http://127.0.0.1:8000`.

This means:

- In Vite dev mode at port 5173, frontend calls backend at `http://127.0.0.1:8000`.
- In local production mode at port 8000, frontend calls `/api/...` on same origin.

CRUD helper:

- `list`
- `create`
- `update`
- `remove`

Successful create/update/delete calls notify the app-wide data refresh module:

```text
frontend\src\dataRefresh.ts
```

The Dashboard listens for data changes and refreshes.

## 21. Frontend Status Panel

Status panel is in:

```text
frontend\src\components\AppShell.tsx
```

Shows:

- backend online/offline
- API URL
- mode:
  - `local production` when served from port 8000
  - `development` otherwise
- dashboard refreshed time
- refresh status button

## 22. Dashboard

Dashboard page:

```text
frontend\src\pages\DashboardPage.tsx
```

Dashboard uses:

- `GET /api/calculations/fleet/summary`
- `GET /api/calculations/fleet/monthly-trends`
- `GET /api/alerts`
- truck list
- driver list
- selected truck summary/trends

Shows:

- fleet running cost/km
- fleet total cost/km
- total km
- total vehicle cost
- running total
- fuel cost
- trips
- alerts needing attention
- monthly trend
- cost breakdown
- alert list
- truck ranking
- truck detail drilldown
- quick actions
- date filters
- "Refresh now" and last updated timestamp

Truck color accents use:

```text
frontend\src\truckColors.ts
```

## 23. Operations Workspace

Operations page wraps data entry pages:

```text
frontend\src\pages\OperationsPage.tsx
```

It has internal tabs and a recommended workflow panel.

CRUD pages generally:

- load data on mount
- show form status
- support create/edit/delete
- use simple confirm dialogs for delete
- refresh their relevant list after write actions
- rely on backend for deeper validation

Trips page also:

- supports date/truck/driver/route filters
- supports route/manual/odometer distance modes
- shows selected trip summary
- displays grand total including allowance separately from vehicle totals

Costs page:

- supports categories repair, maintenance, tyres, license/registration, other
- supports allocation months and valid-from/until fields where relevant

Allowances page:

- supports trip-linked allowances
- previews total allowance

## 24. Reports Page

Reports page:

```text
frontend\src\pages\ReportsPage.tsx
```

Supports:

- monthly report preview
- monthly CSV export creation
- export listing
- export detail
- export ZIP download
- manual backup creation
- backup listing
- backup detail
- backup ZIP download
- printable monthly owner report
- printable truck monthly report
- print preview mode
- browser print/Save as PDF
- "data changed since last preview" reminder

No PDF generation library is used.

## 25. Settings Page

Settings page:

```text
frontend\src\pages\SettingsPage.tsx
```

Supports settings groups:

- business details
- report settings
- calculation/alert settings
- app help/status guidance

Settings are stored as `app_settings` rows.

## 26. Audit Log Page

Audit page:

```text
frontend\src\pages\AuditLogPage.tsx
```

Shows audit entries with filtering/expandable details.

## 27. Styling

Main stylesheet:

```text
frontend\src\styles.css
```

Design direction:

- dark UI
- purple and blue accents
- desktop-first but responsive enough
- simple business-focused dashboard style
- no heavy UI framework
- cards have small radius, not large bubbly style
- visible background polish is CSS-only
- respects `prefers-reduced-motion`
- printable report CSS creates white-background print layout

Avoid:

- large marketing hero pages
- unrelated decorative illustrations
- heavy chart frameworks unless specifically requested
- overly decorative one-note palettes

## 28. Portable Handoff

Portable handoff doc:

```text
docs\PORTABLE_HANDOFF.md
```

Root launchers:

```text
Setup First Time.bat
Start Truck Insights.bat
Stop Truck Insights.bat
```

PowerShell scripts:

```text
scripts\setup_first_time.ps1
scripts\start_production_app.ps1
scripts\stop_app.ps1
scripts\prepare_usb_package.ps1
```

Current portable behavior:

- The `truck-insights` project folder itself is the portable app. Copying the whole folder to USB and then to the target PC is the primary, simplest path. `backend\.venv` and `frontend\node_modules` are optional to copy (venv is rebuilt by setup; node_modules is unused because `frontend\dist` is prebuilt).
- User runs `Setup First Time.bat` once. It rebuilds `backend\.venv` if it is missing or was copied from another computer (it tests that the venv actually runs, not just that `python.exe` exists), then installs backend requirements.
- User runs `Start Truck Insights.bat`.
- App opens at `http://127.0.0.1:8000`.
- Backend serves frontend; no separate Vite server for owner use.
- User runs `Stop Truck Insights.bat` to stop process recorded in `data\truck_insights.pid`.
- The folder ships with an empty database, so the owner starts with no records. `START HERE.txt` in the root explains setup in plain language.

Python requirement:

- Python 3.10+ is still required on target PC.
- Setup creates/repairs `backend\.venv`.
- Setup installs backend requirements.
- Installing packages may require internet unless dependencies are cached.

Node/npm requirement:

- Not required on target PC when `frontend\dist` is already included.
- Required for developers building frontend or preparing package.

Optional slimmer copy:

```powershell
cd "H:\AI stuff\truck-insights"
.\scripts\prepare_usb_package.ps1
```

Output:

```text
release\Truck Insights Portable
```

This is only a convenience for producing a smaller copy (source + built frontend + empty data folders, excluding `.venv` and `node_modules`). Copying the whole project folder works identically.

Data behavior (updated in Phase 8D):

- The project folder ships with an empty database (demo data was cleared). The app also creates a fresh blank database on first start if none exists.
- The optional package script produces empty `data`, `exports`, and `backups` by default; pass `-IncludeData` to copy the current database, exports, and backups instead.
- Always confirm intended data before packaging with `-IncludeData`.

## 29. Scripts

Scripts folder:

```text
scripts\start_backend.ps1
scripts\start_frontend.ps1
scripts\start_app.ps1
scripts\build_frontend.ps1
scripts\run_backend_tests.ps1
scripts\setup_first_time.ps1
scripts\start_production_app.ps1
scripts\stop_app.ps1
scripts\prepare_usb_package.ps1
```

Development mode:

```powershell
cd "H:\AI stuff\truck-insights"
.\scripts\start_app.ps1
```

This opens backend dev server with reload and frontend Vite dev server.

Backend only:

```powershell
.\scripts\start_backend.ps1
```

Frontend only:

```powershell
.\scripts\start_frontend.ps1
```

Build frontend:

```powershell
.\scripts\build_frontend.ps1
```

Run backend tests:

```powershell
.\scripts\run_backend_tests.ps1
```

Local production:

```powershell
.\Start Truck Insights.bat
.\Stop Truck Insights.bat
```

First-time setup:

```powershell
.\Setup First Time.bat
```

## 30. Run Commands

Backend setup from scratch:

```powershell
cd "H:\AI stuff\truck-insights\backend"
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Backend dev server:

```powershell
cd "H:\AI stuff\truck-insights\backend"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Frontend dev:

```powershell
cd "H:\AI stuff\truck-insights\frontend"
npm install
npm run dev
```

Frontend build:

```powershell
cd "H:\AI stuff\truck-insights\frontend"
npm run build
```

Backend tests:

```powershell
cd "H:\AI stuff\truck-insights\backend"
.\.venv\Scripts\python.exe -m pytest
```

Local production:

```powershell
cd "H:\AI stuff\truck-insights"
.\Start Truck Insights.bat
```

## 31. Tests

Test files:

```text
backend\tests\test_backend_smoke.py
backend\tests\test_calculations.py
backend\tests\test_trip_calculations.py
backend\tests\test_phase4a_insights.py
backend\tests\test_phase5a_reports.py
backend\tests\test_phase6a_printable_reports.py
backend\tests\test_seed_dev_data.py
```

Coverage themes:

- app import
- health endpoint
- default settings
- CRUD creation
- validation failures
- trip distance rules
- fuel price per liter
- allowance calculation
- cost validation
- truck/fleet calculations
- trip calculations
- monthly trends
- alerts
- reports/export/backup
- printable reports
- report settings and enriched labels
- seed script helpers

Last known backend test result:

```text
65 passed
```

Frontend currently has no formal tests. Verification is by:

- `npm run build`
- manual/browser smoke checks

## 32. Data and Generated Outputs

Main DB:

```text
data\truck_insights.db
```

Exports:

```text
exports
```

Backups:

```text
backups
```

Portable release:

```text
release\Truck Insights Portable
```

Build output:

```text
frontend\dist
```

These may contain real business data. Be cautious before deleting or overwriting.

## 33. Git/Ignore Notes

`.gitignore` ignores:

- `backend/.venv/`
- `__pycache__/`
- `*.pyc`
- `.pytest_cache/`
- `.mypy_cache/`
- `.ruff_cache/`
- `data/*.db`
- `data/*.sqlite`
- `data/*.sqlite3`
- `exports/*`
- `backups/*`
- `.env`
- `frontend/node_modules/`
- `frontend/dist/`
- `*.tsbuildinfo`

It preserves:

- `exports/.gitkeep`
- `backups/.gitkeep`
- `data/.gitkeep`

Note: `release/` is not currently listed in `.gitignore` in the observed file. Consider adding it if this project becomes a git repo with commits.

## 34. Known Limitations and Technical Debt

Important limitations:

- No Alembic migrations. Tables are created on startup. Schema changes need care.
- No auth. Single trusted user only.
- No cloud sync.
- No restore-from-backup.
- No true Windows installer.
- Python still required on target PC.
- Node/npm should not be required on owner PC if portable package is prepared correctly.
- Frontend has no automated tests.
- Reports use browser print, not PDF generation.
- CSV export/download exists, but no spreadsheet styling beyond CSV.
- The app is local-first but not yet a packaged desktop executable.
- Package script creates a clean blank-data package by default; `-IncludeData` copies current data/backups/exports.
- Another project's dev server may occupy port 8000 in the development environment. Identify the owning process before stopping anything.
- Some older docs may contain stale statements from earlier phases. Trust `docs\BUILD_NOTES.md`, `README.md`, and this handoff for current state.

## 35. Coding Style and Future Work Rules

When modifying backend:

- Keep endpoints under `/api`.
- Preserve existing response shapes unless intentionally versioning or updating frontend.
- Add/adjust backend tests for calculation or validation changes.
- Use existing `crud.py` patterns unless there is a clear reason to add a service layer.
- Be careful with SQLAlchemy model changes because no migrations exist.
- Do not silently change cost allocation rules.

When modifying frontend:

- Keep simplified nav.
- Keep Operations as the day-to-day workspace.
- Keep dark purple/blue visual language.
- Use existing helpers/components.
- Do not add a heavy UI framework.
- Keep forms simple and owner-friendly.
- Use `N/A` for missing values.
- Use NAD/N$ formatting for money.
- Run `npm run build`.

When modifying portable workflow:

- Keep scripts relative-path safe.
- Do not hardcode `H:\AI stuff\truck-insights`.
- Do not delete user DB, exports, or backups.
- Stop only processes that were started by the launcher and recorded in `data\truck_insights.pid`.

## 36. Recommended Next Work for Claude

If Claude is asked to improve the app, recommended next options are:

### Option A: Real-world dad testing fixes

Use one real truck, one driver, three to five routes, one month of trips/fuel/costs, then fix confusing fields or calculation mismatches.

Docs to use:

```text
docs\FIRST_REAL_WORLD_TEST.md
docs\FEEDBACK_LOG_TEMPLATE.md
docs\CALCULATION_CHECKLIST.md
```

### Option B: Portable package polish

Improve `scripts\prepare_usb_package.ps1`:

- exclude old script logs from package
- optionally offer demo-data vs blank-data package modes
- add `release/` to `.gitignore`
- add package verification script
- create a short `START HERE.txt` in the package

### Option C: Migration readiness

Before real data grows, introduce simple migration strategy:

- Alembic
- or a controlled SQLite schema upgrade script
- or at least a versioned app setting such as `schema_version`

### Option D: Frontend usability pass

Improve owner workflow:

- clearer form ordering
- better inline validation
- better truck/driver/route labels
- edit summaries
- filter persistence
- mobile layout checks
- empty-state guidance for first data entry

### Option E: Backup and restore planning

Restore is intentionally not implemented. If requested, design it carefully:

- create backup before restore
- validate backup contents
- stop server or close DB connections if needed
- restore DB atomically
- provide clear warnings

### Option F: Import workflows

Possible future feature:

- CSV import for fuel, trips, costs
- preview/validate rows before committing
- do not overwrite existing records accidentally

## 37. Good First Prompt for Claude

Suggested prompt:

```text
You are working on Truck Insights at H:\AI stuff\truck-insights. Read docs\CLAUDE_HANDOFF.md, README.md, docs\BUILD_NOTES.md, and docs\CODEX_WORKFLOW.md first. Work only inside this project folder. Do not touch unrelated files under H:\AI stuff. Preserve the simplified navigation and local-first MVP scope. Before editing, inspect the relevant files. Keep changes small, run backend tests and frontend build where relevant, and report changed files, commands, results, assumptions, and next options.
```

## 38. Verification Checklist Before Handing Back Work

For backend changes:

```powershell
cd "H:\AI stuff\truck-insights\backend"
.\.venv\Scripts\python.exe -m pytest
```

For frontend changes:

```powershell
cd "H:\AI stuff\truck-insights\frontend"
npm run build
```

For local production changes:

```powershell
cd "H:\AI stuff\truck-insights"
.\Start Truck Insights.bat
```

Then verify:

- `http://127.0.0.1:8000` loads frontend.
- Dashboard loads.
- Operations loads.
- Reports loads.
- Settings loads.
- API status is online.
- Status panel says local production when served from port 8000.

Stop afterward:

```powershell
.\Stop Truck Insights.bat
```

For package changes:

```powershell
cd "H:\AI stuff\truck-insights"
.\scripts\prepare_usb_package.ps1
```

Verify:

- `release\Truck Insights Portable\backend\app`
- `release\Truck Insights Portable\backend\requirements.txt`
- `release\Truck Insights Portable\frontend\dist\index.html`
- `release\Truck Insights Portable\Setup First Time.bat`
- `release\Truck Insights Portable\Start Truck Insights.bat`
- `release\Truck Insights Portable\Stop Truck Insights.bat`

## 39. Final Mental Model

Truck Insights is not a generic fleet app. It is a practical local-first owner tool for a refrigerated distribution business. The most important business rule is the separation between vehicle cost per kilometer and driver allowances. Vehicle cost/km is for truck economics. Allowances are driver/trip payments and must stay separate, while still appearing in trip and monthly reports.

Do not optimize for flashy UI or enterprise architecture. Optimize for:

- correct calculations
- reliable local data
- clear owner workflows
- easy backup/export
- safe portable handoff
- small, understandable code changes
- confidence before Dad uses real data

