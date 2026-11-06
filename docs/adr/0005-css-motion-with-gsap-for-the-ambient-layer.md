# CSS for component and data motion, GSAP only for the ambient brand layer

Component states, overlays and figures move with CSS transitions on React Aria's state attributes, driven by the motion tokens in `src/styles.css`; in-page swaps (a card expanding, a short list reordering, a Suspense reveal) use React's `<ViewTransition>`. GSAP is used only for the ambient brand layer, such as contour lines drawing in or a map sketch on an empty state, and is loaded lazily so it costs nothing on screens that don't use it. We chose this split after the motion research (`docs/research/reports/Motion with GSAP and view transitions.md`) and a spike under the strict React Compiler: CSS covers every planned component and data animation at no cost and with built-in reduced-motion handling, while GSAP's DrawSVG makes the brand's line drawings easy and is free for commercial use, though under a proprietary licence Webflow can revoke. Section-to-section navigation doesn't use React's `<ViewTransition>`, because TanStack Router 1.170 navigations don't trigger it.

## Consequences

- Only `src/design-system/motion/` imports GSAP, and only through a dynamic `import()`, so it lands in its own chunk. GSAP is pinned to an exact version (3.15.1), so a licence change can't arrive through an update.
- Ambient motion is finite: it plays once, the first time a drawing is on screen, and the whole sequence settles within 5 seconds (enforced in code), so it never needs a pause control under WCAG 2.2.2. It never runs behind figures or results, never loops, and never celebrates an outcome.
- Under reduced motion, ambient motion doesn't load or play; drawings simply show. If GSAP fails to load, they show too.
- Each element has one animation owner: GSAP never touches component states, overlays or figures, and nothing GSAP animates sits inside a view transition at the same time.
- Revisit if GSAP's licence changes, or if drag gestures, scroll-linked scenes or multi-step sequences appear; Motion (MIT) would be the first alternative to weigh.
