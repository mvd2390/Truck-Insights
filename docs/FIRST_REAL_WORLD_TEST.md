# First Real-World Test

## Purpose

The first real-world test checks whether Truck Insights is understandable and useful with real business data. The goal is not to enter everything in the business yet. The goal is to test one small, realistic month and find what must be fixed before daily use.

## Create a backup first

Before entering real business data, open Reports and create a backup. Keep the backup ZIP somewhere safe.

## Data to prepare before testing

Prepare these records before sitting down to test:

- 1 truck VIN, license plate, fleet number, insurance amount, finance amount if any, service interval, and last service details.
- 1 driver name and allowance rates.
- 3 to 5 regular routes with approximate default distances.
- 1 month of trips for that truck.
- Fuel slips or totals for the same month.
- Repair, maintenance, tyre, license, insurance, and finance costs if available.
- Out-of-town allowances if applicable.

## Recommended test scope

Keep the first test small:

- 1 truck.
- 1 driver.
- 3 to 5 routes.
- 1 month of trips.
- Fuel entries for that month.
- Costs that apply to that truck and month.
- Allowances only if they happened.

## Step-by-step testing flow

1. Start the backend and frontend.
2. Confirm the sidebar says Backend: online.
3. Open Reports and create a backup.
4. Open Settings and check the business/report settings.
5. Open Operations, choose Drivers, and add the test driver.
6. Open Operations, choose Trucks, and add the test truck.
7. Open Operations, choose Routes, and add the test routes.
8. Open Operations, choose Trips, and add the month of trips.
9. Open Operations, choose Fuel, and add fuel entries for that month.
10. Open Operations, choose Costs, and add available repair, maintenance, tyre, license, insurance, finance, and other costs.
11. Open Operations, choose Allowances, and add out-of-town allowances if any.
12. Open Dashboard and review totals, alerts, and truck ranking.
13. Open Reports and load the monthly owner report.
14. Load the truck monthly report.
15. Print or save the reports as PDF using the browser print dialog.
16. Create another backup after the test data is entered.

## What to check on each page

Dashboard:
- Does the total distance look reasonable?
- Does running cost/km look believable?
- Do alerts make sense?
- Is the truck ranking understandable?

Trucks:
- Is it easy to find the truck?
- Are VIN, plate, fleet number, driver, insurance, finance, and service fields enough?

Drivers:
- Are allowance rates clear?

Routes:
- Are default distances easy to enter?
- Are route names clear enough for trip entry?

Trips:
- Is it easy to enter the month of trips?
- Does route distance/manual distance/odometer distance make sense?

Fuel:
- Does price per liter match the receipt?
- Are liters and total paid easy to enter?

Costs:
- Are the cost categories enough?
- Are license valid-from and valid-until dates clear?
- Are tyre allocation months clear?

Allowances:
- Are days out, daily rate, kilometers, and kilometer rate clear?
- Is it clear that allowances are separate from vehicle cost/km?

Reports:
- Do printable reports look professional enough?
- Are truck, route, and driver names readable?
- Are allowances shown separately?

## Reports to generate

- Monthly owner report for the test month.
- Truck monthly report for the test truck.
- Monthly CSV export if spreadsheet review is useful.
- Backup ZIP after entering test data.

## Numbers to manually verify

- Trip distance for several trips.
- Fuel price per liter: total paid divided by liters.
- Fuel consumption if there is enough trip and fuel data.
- Running cost/km.
- Total cost/km.
- Insurance and finance monthly allocation.
- License yearly allocation if license dates are entered.
- Tyre allocation if tyre cost is entered.
- Allowance total: days out times daily rate plus kilometers times kilometer rate.

## Questions to ask the business owner

- What felt easy?
- What felt confusing?
- Which fields are missing?
- Which fields are unnecessary?
- Which calculation does not look right?
- Which page would be used daily?
- Which report would be useful monthly?
- What should be printed or exported for accountant/admin use?
- What must be fixed before daily use?

## Feedback to write down

Use `docs/FEEDBACK_LOG_TEMPLATE.md` after the test. Write down confusing wording, missing fields, suspected calculation problems, slow steps, report feedback, and must-fix items.

