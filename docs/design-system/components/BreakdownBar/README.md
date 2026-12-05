# BreakdownBar

A single stacked bar showing how the gross salary splits between take-home and each deduction. It sits beside `BreakdownList`, never instead of it.

## Provide
- The same rows as `BreakdownList`, as amounts. The bar computes each part's share of gross.

## Rules
- Segment colours are fixed by deduction, in this order: `chart-takehome`, `chart-epf`, `chart-socso`, `chart-eis`, `chart-pcb`. A colour follows its deduction, never its size or rank.
- 2px gaps between segments; each segment at least 4px wide so tiny ones (EIS) still show.
- A deduction of RM 0.00 has no segment at all, but stays in the legend at RM 0.00. Zakat is never a segment: it isn't a deduction.
- A legend with every segment's name and amount is always present, because small segments can't hold a label. Legend amounts are bare figures under an "Amounts in RM" heading (issue #6); a name and its amount may wrap onto two lines.
- The bar has `role="img"` and an `aria-label` listing every share in words. The list beside it is the table view.
- In a comparison of two offers, use the same colours in the same order for both bars.
