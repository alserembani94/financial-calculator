# RadioGroup

Picks one of four to about seven options, all visible at once, such as marital status. Every option is one tap and can be compared with the others without opening anything.

## Choosing a control for one-of-many
- **Two or three short options:** `SegmentedControl`.
- **Four to about seven, or any options too long for a segment:** `RadioGroup`.
- **About eight to twenty, or a list people know by name (state, bank, country):** a select. Not specified yet; it's added when the first long list needs one.
- **More than about twenty:** a select you can type to search.

## Provide
- A visible group label, given as the `<legend>` of a `<fieldset>`, and optional help under it.
- The options: a label each, sentence case, and an optional one-line hint ("Your spouse has no income, or you're taxed jointly").
- The selected value and `onChange`. One option is always selected when there's a sensible default; otherwise none is, until the person picks.

## Rules
- Native `<input type="radio">` elements inside their `<label>`, so screen readers, arrow keys and form autofill behave as people expect. Restyled with `appearance: none`.
- Each option row is at least `target-min` (44px) tall and the whole row is the hit area. Rows sit `space-1` apart.
- The circle is 24px: 2px `interactive-secondary` ring at rest; selected, a 2px `interactive-primary` ring with a 12px `interactive-primary` dot. Selection never relies on colour alone: the dot shows it.
- The label is 16px `content-primary`, starting 12px after the circle. Hints are 14px `content-secondary` under the label. Labels wrap; they never truncate.
- Hover fills the row with `interactive-subtle`. Keyboard focus draws the focus ring around the circle.
- Stacked vertically, one option per row. Never in columns: the reading order becomes unclear at 200% text.
- Changing the option recalculates straight away, like every other field.
- In forced-colours mode, the ring uses `CanvasText` and the dot `Highlight`, so the choice stays visible.
