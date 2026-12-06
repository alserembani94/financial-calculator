---
paths:
  - "src/**/*.tsx"
  - "src/**/*.ts"
  - "src/styles.css"
---

# Design system rules

Each rule has its reason. Use the reason to decide cases the rule doesn't name.

## Tokens

- Use role tokens only: `bg-surface-elevated`, `text-content-secondary`, `rounded-control`, `p-(--padding-card)`. Never raw hex, px or arbitrary values such as `text-[13px]` or `bg-[#fff]`. Stray values are how a system drifts; every value needs a reason to exist.
- Never use the raw palette (`--teal-700`, `--ink-900`) in components. It only feeds the role tokens, so light and dark stay a mapping, not a second set of values.
- A value marked "Proposed" in `src/styles.css` isn't settled. Ask before relying on it; guesses quietly become the product.
- A new text style, radius role, shadow or font token also goes into `src/design-system/lib/tv.ts`. Otherwise class merging silently drops it.

## Colour

- `interactive-primary` is the only colour of action, and only on things you can act on. One colour of action is what lets people find it.
- Use one primary button per screen. If everything is important, nothing is.
- Signals use `signal-concern` and `signal-clear` only, never `negative` (red) or `positive` (green). Petawang describes numbers, not people; red and green read as "you failed" and "you won".
- `negative`, `positive` and `warning-*` are for real system states only: an input error, "Saved on this device", a note that changes a result. Status colour as decoration teaches people to ignore it.
- Colour never carries meaning alone. Pair it with an icon shape and words, because some people can't tell the colours apart.

## Components

- Build every interactive primitive on React Aria Components (ADR-0004). Never re-implement focus, keyboard or overlay behaviour by hand; that's where accessibility breaks.
- Style states through React Aria's data attributes with Tailwind's `data-*` variants (`data-hovered:`, `data-pressed:`, `data-focus-visible:`, `data-disabled:`, `data-invalid:`, `data-selected:`, `data-pending:`), not `:hover` or `:focus`. React Aria normalises them across mouse, touch and keyboard.
- Include `focusRing` in every focusable component. Keyboard users must always see where they are.
- Define styles with `tv` from `src/design-system/lib/tv.ts`, and merge a caller's `className` with `composeTailwindRenderProps`. Callers adjust; they never replace our styles wholesale.
- Every visible or accessible string is a prop with an English default. Malay comes later, and hard-coded words would block it.
- Take money as whole sen and format it with `formatRinggit`. Rounding belongs to the calculator, not the view.
- Add a variant or size prop only when a real alternative exists. Unused options get used.
- Write a JSDoc block on every component (when to use it and when not to, the default variant, one good and one bad example, every state) and on every prop. Agents and people read the file, not the showcase.
- Document only what exists. A described-but-unbuilt variant gets used anyway.
- Put a test next to each component, `Name.test.tsx`, covering behaviour and an axe check. Show every state as a row in `/showcase`.
- Never import from `src/showcase/` outside the showcase. It's demo code for the catalogue, not part of the app.
- Finance patterns (`src/design-system/patterns/`) display data and nothing else: no screens, flows or fetching. Screens compose them, so the UX can change without touching the patterns.

## Motion

- Component states, overlays and figures move with CSS only, on the motion tokens. CSS handles reduced motion for free, and figures must never wait for an animation to show their true value.
- GSAP is for the ambient brand layer only (ADR-0005). Import it only inside `src/design-system/motion/`, through a dynamic `import()`, so it never lands in the main bundle. Use `useAmbientDrawIn` and mark the lines to draw with `data-draw`.
- Ambient motion plays once and settles within 5 seconds, never loops, and doesn't play under reduced motion. Anything longer would need a pause control (WCAG 2.2.2), and repeated motion stops meaning anything.
- Never animate behind or on top of figures, results or signals, and never celebrate an outcome. Motion near numbers pulls attention from the numbers, and celebration takes a side Petawang doesn't take. One exception (ADR-0005): the contour lines behind the take-home figure draw in once when the breakdown first appears, and never replay when the figure changes.
- One animation owner per element: GSAP, CSS, React Aria and `<ViewTransition>` never animate the same element at the same time, or they fight and jump.
- Gate movement with `motion-reduce:` or `motion-safe:` (they follow both the device and the in-app `MotionSwitcher`), and gate JavaScript animation with `isMotionReduced()` and `watchMotionPreference()`. Never read `prefers-reduced-motion` directly: it would ignore the person's choice in the app.
- Less motion keeps short fades and colour changes but drops movement: slides, travel, height changes, rotation, springs, draw-ins. WCAG 2.3.3 counts movement, not fades, and fades still show that something changed.
- Keep `import()` and variables reassigned from callbacks out of components and hooks; put them in a plain module-level function. The React Compiler can't compile them yet, and the build fails if it can't.
