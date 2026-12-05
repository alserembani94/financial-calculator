# TakeHomeHero

Shows the take-home figure, the one result each screen exists for. Use it once per screen, above the breakdown.

## Provide
- `amount` (sen), the `period` ("a month"), and a one-line summary of what it's based on: share of gross, year of rules, and the key assumptions.

## Rules
- Background `surface-accent`, radius `radius-lg`, padding `space-6`. Nothing else on the screen uses `surface-accent`.
- Amount in `amount-hero` on phones and `amount-hero-lg` from `bp-md`; tabular figures; never wraps. Shown as "RM 4,268.20" with a no-break space.
- The amount is in a polite live region (`aria-live="polite"`) so screen readers hear the new figure after an edit, as one text node: "RM 4,268.20 a month".
- The summary line is `small` in `content-secondary` and states the rules year, so an old screenshot can't mislead.
- No celebration, confetti or display face. The number is the moment.
