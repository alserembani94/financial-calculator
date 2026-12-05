# NumberStepper

A whole number in a small range, changed one at a time or typed, such as the number of children (0 to 20).

## Provide
- A visible label and optional help, as for `TextInput`.
- `value`, `min`, `max` and `onChange`.
- A noun for the button labels: "Fewer children", "More children".

## Rules
- Three parts in a row: a − button, a `TextInput` (`inputmode="numeric"`), a + button. Each is `control-height` (48px) square or taller; the field is 4.5rem wide with the number centred.
- The buttons are secondary-style: `interactive-secondary` border, `interactive-primary` icon, `interactive-subtle` on hover. Their accessible names are "Fewer [noun]" and "More [noun]", not "minus" and "plus".
- At `min` the − button, and at `max` the + button, use `aria-disabled="true"` and `content-tertiary`, and stay focusable so keyboard focus isn't lost. Pressing one does nothing.
- The field stays typeable. A value outside the range shows an error after the person leaves the field ("Please enter a number from 0 to 20"); it's never silently clamped.
- Up and Down arrow keys in the field change the value by one, within the range.
- A tap on a button changes the value once and recalculates straight away; holding a button down doesn't repeat.
- Use it only for small counts. Anything else is a `TextInput` or `MoneyInput`.
