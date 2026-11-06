# React Aria Components for component behaviour

Petawang's components get their behaviour (focus, keyboard, screen-reader semantics, overlays, number entry) from React Aria Components, and their look from our own Tailwind tokens. We chose it over hand-built behaviour and over Radix-based kits such as shadcn/ui for two reasons. The overlay and form parts (popover, bottom sheet, radio group, select) are where hand-built accessibility usually breaks. And React Aria handles locale-aware number and currency entry and right-to-left layout, which Petawang needs for amounts in ringgit and for the planned Malay and Jawi versions. The cost is a larger dependency and an API that's less common than Radix's, so fewer examples exist online.

## Consequences

- Every primitive wraps a React Aria component and is styled through its state attributes (`data-hovered`, `data-pressed`, `data-focus-visible`, `data-invalid`, …). Nothing re-implements focus or keyboard handling by hand.
- shadcn/ui and other Radix-based components aren't used, even as a starting point. The design-system method from `docs/research/design-system-standard.md` (layers, per-component docs, rules with reasons) is adopted without its library.
- Changing the behaviour library later means rewriting every primitive, so this is reviewed only if React Aria stops being maintained or blocks a needed feature.
