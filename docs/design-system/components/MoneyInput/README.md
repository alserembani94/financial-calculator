# MoneyInput

The field for a ringgit amount, such as monthly gross salary. Use it for every amount someone types.

## Provide
- `label` (always visible, sentence case): "Monthly gross salary".
- `value` in sen or as a number, and `onChange`, called with each valid value once typing pauses (about 300ms), so the result recalculates live without flickering through partial amounts.
- Optional `help` text, and `error` text when the value can't be used.

## Rules
- "RM" is a fixed prefix inside the field, in `content-secondary`. The value uses `amount-row` weight only once formatted; while typing it's plain `body`.
- `inputmode="decimal"`; accept digits, one decimal point and thousands commas; strip anything else, including pasted "RM".
- Format to "5,000.00" when the field loses focus, never while typing.
- No negative values. An empty field means "no result yet", not zero.
- Recalculate once typing pauses, with no loading indicator; the sums are instant.
- Font size stays 16px so phones don't zoom in on focus.
- Border `interactive-secondary` at rest, `interactive-primary` when focused, `negative` with an error. The error sits under the field, starts with what to do, and never blames: "Please enter a number that's 1 or more." Never "Oops".
- Height `control-height`, radius `radius-md`, fill `surface-elevated`.
- Help text sits under the label, before the field, as in `TextInput`.
