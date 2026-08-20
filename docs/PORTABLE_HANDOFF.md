# Portable Handoff

Truck Insights can be carried on a USB drive as a practical portable Windows folder for first real-world use. It is not a full installer and it is not a true no-dependency executable yet.

## Prepare the USB drive

The whole `truck-insights` project folder is the portable app. Copy the entire folder to the USB drive:

```text
truck-insights\
```

Everything the owner needs is in the folder except Python, which is installed once on the target computer (see below). The folder ships with an empty database, so the owner starts with no records.

If `backend\.venv` or `frontend\node_modules` folders exist from development, they can be left out when copying — `Setup First Time.bat` rebuilds the backend environment, and the built frontend is already included in `frontend\dist`.

## What Dad Should Do

1. Copy the `truck-insights` folder from the USB drive to the computer, for example:

```text
C:\Truck Insights
```

2. Open that folder.
3. Double-click `Setup First Time.bat`.
4. When setup completes, double-click `Start Truck Insights.bat`.
5. The app should open in the browser at:

```text
http://127.0.0.1:8000
```

6. When finished, double-click `Stop Truck Insights.bat`.

`START HERE.txt` in the folder repeats these steps in plain language.

## Python Requirement

Python 3.10 or newer is still required on the target computer. The first-time setup script uses Python to create the local backend environment.

If Python is missing, install Python first, then run `Setup First Time.bat` again.

Backend package installation may require internet unless the packages are already cached on that computer.

## Node/npm Requirement

Node/npm should not be needed on Dad's computer when the package was prepared correctly. The built frontend is included in `frontend\dist`.

Node/npm is only needed by the developer when building or preparing the package.

## Do Not Run Directly From USB

Running directly from USB is not recommended. The app writes to the local SQLite database and creates exports, backups, logs, and a PID file. Copy the folder to the computer first.

## Data Location

The main database is:

```text
data\truck_insights.db
```

Exports are stored in:

```text
exports
```

Backups are stored in:

```text
backups
```

Create a backup before moving, copying, or cleaning real business data.

## Starting Data

The folder ships without a database. The app creates a fresh blank database on first start, so the owner begins with no records and enters real trucks, drivers, and routes from scratch.

## Troubleshooting

If the app does not open, run `Start Truck Insights.bat` again and check whether a browser opens at `http://127.0.0.1:8000`.

If the backend is not reachable, run `Setup First Time.bat` again and confirm Python installed correctly.

If Python is not found, install Python 3.10 or newer and make sure it is available from PowerShell.

If port 8000 is in use, close the other app using that port, or restart the computer and try again.

If PowerShell blocks scripts, right-click the `.bat` files and run them normally, or ask the developer to run the PowerShell script with execution policy bypass.
