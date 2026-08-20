# Calculation Checklist

Use this checklist during the first real-world test to compare Truck Insights results with manual calculations.

## Trip distance

- Route default distance is used when no override is entered.
- Manual distance replaces the route default when entered.
- Odometer distance equals end km minus start km.

## Fuel price per liter

Formula:

```text
total paid / liters
```

Check against one or two fuel slips.

## L/100km

Formula:

```text
liters used / kilometers driven * 100
```

This only makes sense when fuel and trip data cover a comparable period.

## km/L

Formula:

```text
kilometers driven / liters used
```

## Running cost/km

Running cost includes:

- Fuel.
- Repairs.
- Maintenance.
- Tyres.
- Other running costs.

Formula:

```text
running cost total / kilometers driven
```

## Total cost/km

Total cost includes running costs plus allocated fixed costs:

- License/registration.
- Insurance.
- Finance if active.

Formula:

```text
total vehicle cost / kilometers driven
```

## License yearly allocation

Check that yearly license/registration costs are spread over the valid period or year, not charged fully to one trip unless that is expected.

## Insurance monthly allocation

Check that monthly insurance is included in total vehicle cost for the month.

## Finance monthly allocation

Check that monthly finance is included only when finance is active.

## Tyre allocation

Check that tyre costs are spread over the configured allocation months.

## Repair allocation

For MVP, repair costs can be allocated across the repair month. Check that repair cost appears in the correct month.

## Allowances shown separately

Allowances should not be included in vehicle running cost/km. They should appear separately in trip and report totals.

## Trip grand total with allowance

Formula:

```text
total vehicle cost for trip + allowance total
```

Check one trip manually.
