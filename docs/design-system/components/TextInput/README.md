# TextInput

The base field for anything someone types: age, a name, a count. `MoneyInput` and `NumberStepper` are built on it and follow the same rules.

## Provide
- `label`: always visible, sentence case, and the same words as the field's accessible name ("Age").
- `value` and `onChange`.
- Optional `help` text (shown under the label, before the field) and `error` text.
- `inputmode` for the keypad: `numeric` for whole numbers, `decimal` for amounts, none for text.

## Rules
- Height `control-height` (48px), radius `radius-md`, fill `surface-elevated`, text 16px so phones don't zoom in on focus.
- Text starts `space-4` (16px) from the left edge. Every field in a form lines up on that edge, including radio and checkbox labels.
- Border 1px `interactive-secondary` at rest, 2px `interactive-primary` when focused (drawn inside, so nothing shifts), 2px `negative` with an error. Plus the standard focus ring on keyboard focus.
- Full width of its form column on phones. Never sized to the expected length of the answer: a short field for a short answer looks like an error at 200% text.
- Whole numbers use `type="text"` with `inputmode="numeric"`, never `type="number"`: it changes the value on scroll and its arrows are too small to tap.
- Help is linked with `aria-describedby`. The error sits under the field, has `role="alert"`, starts with what to do, and is added to `aria-describedby`; `aria-invalid="true"` is set with it.
- Show "required" errors only after the person leaves the field, never on a field they haven't reached.
- No placeholder text in place of a label or help. A placeholder, if any, is an example in `content-tertiary`.
