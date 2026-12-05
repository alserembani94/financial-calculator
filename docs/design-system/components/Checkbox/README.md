# Checkbox

Turns one option on or off, such as "Include LINDUNG 24 Jam (SKBBK)" or "Include the deduction for a wife". The label says what's included when it's ticked.

## Provide
- A label in sentence case that reads as a statement when ticked: "Include the deduction for a wife". Never a question, never a negative ("Don't include").
- `checked` and `onChange`.
- Optional one-line hint under the label.

## Rules
- A native `<input type="checkbox">` inside its `<label>`, restyled with `appearance: none`.
- The box is 24px, radius 6px. At rest: 2px `interactive-secondary` border on `surface-elevated`. Ticked: `interactive-primary` fill with a 2px `on-interactive` tick. The tick shows the state, not the colour alone.
- The row is at least `target-min` (44px) tall and the whole row, box and label, is the hit area.
- The label is 16px `content-primary`, 12px after the box, and wraps under itself, not under the box.
- Keyboard focus draws the focus ring around the box. Hover fills the row with `interactive-subtle`.
- A checkbox that changes the result sits next to the figure it changes (the SKBBK box in the SOCSO row), and the result updates straight away.
- Use a checkbox, not a switch: there's no "save" to imply, and a switch's on/off reads ambiguously at small sizes.
- In forced-colours mode, the border uses `CanvasText` and the ticked fill `Highlight`.
