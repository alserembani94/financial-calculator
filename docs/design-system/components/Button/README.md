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

## Link or button
- **A link goes somewhere** (another screen, a source, a section of this page). **A button does something here** (opens a control, clears details, shows or hides).
- An action that looks like a link is a `tertiary` button: `interactive-primary` text, underlined, no border. It is still a `<button>`.
- A link inside a sentence can stay the size of the text: WCAG allows inline links to be small. Anything that stands on its own, including a tertiary button at the end of a line such as "2026 rules", has a hit area of at least `target-min` (44px) both ways. Grow the hit area with padding or an invisible `::after` layer, not by enlarging the text.
- A button that opens or closes something next to it has `aria-expanded`, and `aria-controls` pointing at what it opens.
