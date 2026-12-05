# TermHint

Explains a term in a sentence or two: "What is EIS?" A popover on desktop, a bottom sheet on phones.

## Provide
- The trigger text, phrased as the question someone would ask.
- A title and at most two sentences, under 160 characters.

## Rules
- Opens on tap or click, never on hover. The trigger is a button with a dotted underline in `interactive-primary` and at least `target-min` tall.
- Desktop: a popover on `surface-elevated` with `line-neutral` border, `radius-sm`, `shadow-overlay`.
- Phones (under `bp-sm`): a bottom sheet built on `<dialog>`, with `radius-xl` top corners, a 40 by 4px grab handle, a visible full-width close button, and `scrim` behind it. It leaves at least 4rem of the page showing above it, sits above the safe area, and goes full screen at 320px wide or at large text sizes. Never stack two sheets or navigate inside one.
- Opening moves focus into it; closing returns focus to the trigger. Escape and the close button both close it.
- Never put anything needed to understand the result in a hint. If people need it, it belongs on the screen.
- Animates in over `duration-overlay` with `ease-standard`; appears instantly when reduced motion is on.
