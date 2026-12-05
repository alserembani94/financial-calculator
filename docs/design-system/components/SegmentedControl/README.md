# SegmentedControl

Picks one of two or three short, related options, such as the financial year. Four or more options, or options too long for a segment, use a `RadioGroup` (see its "Choosing a control" list).

## Provide
- A visible group label and 2 to 3 options, each one or two words.
- The selected value and `onChange`.

## Rules
- Track `surface-neutral`; the selected option sits on `surface-elevated` with `content-primary` text and a `line-neutral` outline, so selection doesn't rely on colour alone.
- Each option is at least `target-min` (44px) wide and 40px tall inside a 48px track.
- Never stretch to full width on desktop. On phones it may fill the width when it's the only control in its row.
- Changing it recalculates straight away; it never needs a separate Apply button.
