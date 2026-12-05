# BreakdownList

Lists every part of the calculation as a row: gross salary, then each deduction, then one total. This is how the product shows its working.

## Provide
- Rows of `{ title, subtitle?, amount }`, in a fixed order: gross salary, EPF, SOCSO, EIS, PCB, then the total.
- Optional section labels such as "Deductions".

## Rules
- Each row is a two-column grid: the title and subtitle on the left, the amount right-aligned (`text-align: end`) in a `max-content` column. Amounts never wrap and always show two decimals. They're bare figures ("550.00"), with "Amounts in RM, a month" under the list's heading and a visually hidden "RM " before each figure.
- Titles pair the plain name with the acronym: "Employees Provident Fund (EPF)", "Income tax (PCB)". Sentence case, no full stop.
- The subtitle states the basis in `small`, `content-secondary`: "11% of RM 5,000.00", "Includes LINDUNG 24 Jam, RM 37.15".
- Deductions show as positive amounts under a "Deductions" label. Don't add minus signs; if a sign is ever needed, use the true minus "−" (U+2212), not a hyphen.
- One total row, `body-strong`, on `surface-neutral`. The take-home figure lives in `TakeHomeHero`, not here.
- Rows are dividers of `line-neutral` on `surface-elevated`; no card per row, no shadows, no colour on amounts.
- Reading order for screen readers: title, amount, then subtitle.
- Rows reflow under 320px: the amount drops under the title rather than truncating.
