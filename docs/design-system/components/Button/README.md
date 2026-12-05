# Button

Starts an action. One primary button per screen; everything else is secondary or tertiary.

## Provide
- A label that says what happens, verb first, sentence case: "Calculate take-home", "Compare another salary". Never "OK", "Submit" or "Click here".
- `variant`: `primary` (one per screen), `secondary` (other actions), `tertiary` (low-emphasis links such as "How we work this out").
- `fullWidth` on phones for the screen's main action.

## Rules
- Height `control-height` (48px), radius `radius-md` (12px). Not pills.
- Primary: `interactive-primary` fill with `on-interactive` text; hover `interactive-primary-hover`, pressed `interactive-primary-active`. In dark mode the fill lightens and the text turns dark (`on-interactive`).
- Secondary: transparent with a 1px `interactive-primary` border and text.
- Focus: 2px `focus-ring` with a 2px gap, shown on keyboard focus only.
- On phones, a must-take action is full width and pinned above the safe area. On desktop it's as wide as its label.
- No disabled button without a reason on screen. Prefer keeping it enabled and explaining what's missing when pressed.
- Labels never truncate; let them wrap to two lines on narrow screens.
