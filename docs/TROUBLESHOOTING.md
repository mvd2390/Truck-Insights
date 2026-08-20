# Truck Insights Troubleshooting

## Portable handoff

See `docs\PORTABLE_HANDOFF.md` for the USB copy process.

For owner use, run:

```text
Setup First Time.bat
Start Truck Insights.bat
Stop Truck Insights.bat
```

## Backend not starting

Run:

```powershell
cd "H:\AI stuff\truck-insights"
.\scripts\start_backend.ps1
```

If it says `.venv` is missing, create the virtual environment and install requirements from the backend folder.

## Frontend not starting

Run:

```powershell
cd "H:\AI stuff\truck-insights"
.\scripts\start_frontend.ps1
```

If it says `node_modules` is missing, run `npm install` from the frontend folder.

## Browser says backend error

Start the backend first. The app status panel should show Backend online. In local production mode the app opens at `http://127.0.0.1:8000`. In development mode the app opens at `http://127.0.0.1:5173` and talks to the backend at `http://127.0.0.1:8000`.

## Port 8000 already in use

Another backend may already be running. If it was started with `Start Truck Insights.bat`, run `Stop Truck Insights.bat`. If another app is using port 8000, close that app or restart the computer.

## Port 5173 already in use

Another frontend may already be running. Close the old frontend PowerShell window or stop the process using port 5173, then run `start_frontend.ps1` again.

## PowerShell script blocked

Run the scripts from PowerShell with:

```powershell
powershell -ExecutionPolicy Bypass -File "H:\AI stuff\truck-insights\scripts\start_app.ps1"
```

## npm not recognized

Install Node.js, then reopen PowerShell. After that, run `npm install` from the frontend folder.

## Python, venv, or backend environment missing

Install Python, then from the backend folder run:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

## Data not showing

Check that the backend is online, then refresh the browser. Make sure filters are not hiding the records. For trips, clear date, truck, driver, and route filters.

## Reseed demo data

From the backend folder:

```powershell
cd "H:\AI stuff\truck-insights\backend"
.\.venv\Scripts\python.exe scripts\seed_dev_data.py
```

To replace only known demo records, use the seed script's reset flag if you intentionally want fresh demo data.

## Backups and exports location

Exports are stored in:

```text
H:\AI stuff\truck-insights\exports
```

Backups are stored in:

```text
H:\AI stuff\truck-insights\backups
```

Keep important backups somewhere safe outside the project folder too.

Before moving or copying the project, create a backup from Reports. The main database is `data\truck_insights.db`.
