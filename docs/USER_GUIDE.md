# Truck Insights User Guide

Truck Insights is a local-first app for tracking refrigerated truck costs and cost per kilometer. It is meant for one business owner using the app on the local computer.

## Start the app

For normal owner use, open the Truck Insights folder and double-click:

```text
Start Truck Insights.bat
```

If this is the first time on a computer, double-click this first:

```text
Setup First Time.bat
```

When finished, double-click:

```text
Stop Truck Insights.bat
```

Developer mode is:

```powershell
cd "H:\AI stuff\truck-insights"
.\scripts\start_app.ps1
```

This opens the backend, the frontend, and the browser.

If you want to start each part manually, open two PowerShell windows:

```powershell
.\scripts\start_backend.ps1
.\scripts\start_frontend.ps1
```

Then open `http://127.0.0.1:5173` in the browser.

Portable handoff instructions are in `docs\PORTABLE_HANDOFF.md`. Copy the folder to the computer before running it; running directly from USB is not recommended.

## Main navigation

- Dashboard: owner overview of fleet cost, alerts, trends, and truck ranking.
- Operations: daily data entry for trips, fuel, costs, allowances, trucks, drivers, and routes.
- Reports: monthly previews, printable owner reports, CSV exports, and backups.
- Settings: business details, report wording, calculation settings, app help, and status.
- Audit Log: tracked report, backup, settings, and delete actions.

## Operations tabs

Operations has internal tabs:

- Trips: record delivery trips and review trip-level cost summaries.
- Fuel: enter manual fuel fills. Price per liter is calculated automatically.
- Costs: enter repairs, maintenance, tyres, license/registration, and other vehicle costs.
- Allowances: enter driver out-of-town allowances separately from vehicle cost/km.
- Trucks: add and maintain truck records, insurance, finance, service details, and assigned driver.
- Drivers: add drivers and default allowance rates.
- Routes: save regular delivery routes and default distances.

## Recommended workflow

Daily:
- Open Operations and add completed trips.
- Add fuel entries after refueling.
- Add driver allowances for out-of-town work.

Weekly:
- Add repair, maintenance, tyre, or other cost invoices in Operations.
- Check Dashboard alerts and missing data.
- Create a backup before major cleanup.

Monthly:
- Review Dashboard trends.
- Open Reports and load the monthly owner report.
- Print or save the report as PDF from the browser print dialog.
- Create a backup and keep it somewhere safe.

## Add a truck

Open Operations, choose Trucks, fill in VIN and license plate, and add fleet number if used. Assign a current driver if known. Add monthly insurance and finance details so total cost/km can include fixed costs.

## Add a driver

Open Operations, choose Drivers, enter the driver's name, phone if useful, default daily allowance rate, and default kilometer allowance rate.

## Add a route

Open Operations, choose Routes, and add a route name, origin, destination, and default distance. The default distance is used for trips unless you override the trip distance.

## Add a trip

Open Operations, choose Trips, and select route, truck, driver, and dates. Distance can come from the route default, a manual override, or start/end odometer readings.

## Add fuel

Open Operations, choose Fuel, then choose the truck, date, liters, and total paid. Do not enter price per liter manually; the backend calculates it.

## Add costs

Open Operations, choose Costs, then select the truck, date, category, and amount. Use license valid-from and valid-until dates for yearly license costs. Tyre costs can use allocation months so the cost spreads over time.

## Add allowances

Open Operations, choose Allowances, then choose driver, truck, optional trip, dates, days out, daily rate, kilometers, and kilometer rate. Allowances are reported separately from vehicle running cost.

## Dashboard

Use Dashboard as the home screen. It shows cost per kilometer, alerts, quick actions, cost breakdown, trends, and truck ranking.

## Reports and backups

Use Reports to create CSV exports, manual backups, and printable owner reports. Backup before major data cleanup. Restore is not implemented yet, so keep backups safe.

## Print or save PDF reports

Load a monthly or truck report from Reports, then click the print button. In the browser print dialog, choose a printer or choose Save as PDF.

## Cost meanings

Running cost/km includes fuel, repairs, maintenance, tyres, and other running costs.

Total cost/km includes running costs plus allocated license/registration, insurance, and active finance costs.

Driver allowances are separate because they are driver/trip payments, not vehicle running costs. Reports show them separately and include a grand total with allowances where useful.
