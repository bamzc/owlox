# Exports

## Refunded orders are exported with a negative amount
- Why: finance adds up the column to get net revenue
- Source: finance team, example data
- Affects: any export that contains amounts

## Text cells must not start a formula
- Why: spreadsheets run cells that start with `=`, `+`, `-` or `@`. Put a single quote in front of such text. Amounts are numbers and stay as they are
- Source: security review, example data
- Affects: any CSV export with text typed by users
