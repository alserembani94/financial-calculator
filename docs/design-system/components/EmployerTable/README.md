# EmployerTable

Compares what you and your employer each pay into EPF, SOCSO and EIS. It's the one place the product uses a table, because it's a true comparison across columns.

## Provide
- Rows of `{ contribution, employee, employer }`; the table adds the Total column and row.
- The employer's total cost, shown under the table.

## Rules
- Header row on `surface-neutral` in `small`, `content-secondary`. Amounts right-aligned, tabular figures, always two decimals, never wrapping. Column headers carry the unit ("You (RM)", "Your employer (RM)", "Total (RM)") and cells show bare figures, each with a visually hidden "RM ".
- The first column is a row header (`th scope="row"`), left-aligned.
- Under 600px the table keeps its columns and scrolls sideways inside its own focusable region; the page never scrolls sideways. Alternatively a `SegmentedControl` switches between "Your side" and "Employer's side" and shows a `BreakdownList`.
- PCB isn't in this table: only you pay it.
