# GSAP (and alternatives) for subtle UI animation in Petawang — state as of 6 November 2026

Scope: GSAP licence, package/size, React 19 + React Compiler integration, relevant plugins, accessibility, performance, and how GSAP compares with CSS / WAAPI / Motion alongside React Aria Components (RAC) and React `<ViewTransition>`. Research only; no implementation recommendations beyond what sources state.

Method notes used throughout:
- npm registry data was queried live with `npm view` on 2026-11-06.
- Bundle sizes were **measured by me** on 2026-11-06, not taken from bundlephobia. Method: `npm i gsap@3.15.1 @gsap/react@2.1.2 motion@14.9.1 react@19.3.1`. For each case, a one-line ESM entry was bundled with `esbuild 0.28.2 --bundle --minify --format=esm`, with react/react-dom external, then `gzip -9`. The entries imported the named API and assigned it to `window` so tree-shaking couldn't drop it. Sizes from Vite 8 / Rolldown will differ slightly. Treat them as approximate, ±a few %.
- Source-code claims come from the published npm tarballs (`node_modules/gsap`, `node_modules/@gsap/react`, `node_modules/motion`, `node_modules/framer-motion`), which I read directly.

---

## 1. Licence and terms after the Webflow acquisition

### Takeaway
GSAP is free of charge, including commercial use, and that covers every former Club plugin (SplitText, MorphSVG, DrawSVG, ScrollSmoother, Flip, etc.). It is **not** open source: the proprietary "Standard 'no charge' license" bars using GSAP in visual, no-code animation builders that compete with Webflow, and Webflow can revoke or amend it. The licence page still shows effective date 30 Apr 2025 and last modified 30 May 2025, so I found no change to the licence text in 2026. The 2026 news is releases: 3.15.0 (Apr 2026), 3.15.1 (4 Nov 2026) and a GSAP 4 beta (5 Nov 2026).

### Cited Findings
- Licence URL: https://gsap.com/standard-license. The npm `license` field for gsap 3.15.1 reads: `Standard 'no charge' license: https://gsap.com/standard-license.` For @gsap/react 2.1.2 it reads `SEE LICENSE AT https://gsap.com/standard-license`. — [npm registry, `npm view gsap license`](https://www.npmjs.com/package/gsap); [npm @gsap/react](https://www.npmjs.com/package/@gsap/react)
- Grant: "Webflow grants you a non-exclusive, worldwide license to use, reproduce, display, and implement GSAP Products" for Permitted Uses. — [GSAP Standard License](https://gsap.com/standard-license)
- Permitted Uses: "the implementation and/or use of GSAP Products on any website, web application, or digital interface". This may include "those of companies that compete with Webflow in other areas of business." — [GSAP Standard License](https://gsap.com/standard-license)
- Prohibited Uses: tools that let users build animations without code and that "materially assist in creating a solution that competes with Webflow's visual animation" capabilities. "Competitive Products" are tools that let users "create, edit, or manage animations through a visual interface." Such uses are barred "without prior written consent." — [GSAP Standard License](https://gsap.com/standard-license)
- Other restrictions: you may not "Reverse engineer any GSAP Products for the purpose of creating Competitive Products" or "Remove or alter any proprietary notices or branding." — [GSAP Standard License](https://gsap.com/standard-license)
- Termination and amendment: Webflow "may terminate this GSAP License and revoke your access in its discretion" for non-compliance, after which you must stop using GSAP and destroy copies. Webflow may amend the terms at any time, and continued use counts as acceptance. If you reject a revision, you can keep using versions released before it under the earlier terms. — [GSAP Standard License](https://gsap.com/standard-license); [GSAP Licensing page](https://gsap.com/licensing/)
- Ownership: Webflow keeps the IP, and the licence "does not transfer any ownership rights in GSAP Products to you." — [GSAP Licensing page](https://gsap.com/licensing/)
- Plugins: "GSAP Products" include "the GSAP animation library and related plugins, tools, or extensions." The FAQ says "All of GSAP including the plugins that were formerly 'members-only' like SplitText and MorphSVG" can be used in commercial projects at no charge. "Commercial usage is covered under the standard license." — [GSAP Standard License](https://gsap.com/standard-license); [GSAP Licensing](https://gsap.com/licensing/)
- AI FAQ: "AI-generated code is not a 'Prohibited Use'." — [GSAP Licensing](https://gsap.com/licensing/)
- Dates: effective 30 April 2025, last modified 30 May 2025, copyright 2025 Webflow. These dates were still shown when fetched on 2026-11-06. — [GSAP Standard License](https://gsap.com/standard-license)
- The licensing page does not describe GSAP as open source and gives no OSI licence. — [GSAP Licensing](https://gsap.com/licensing/)
- Announcement: Webflow announced on 30 Apr 2025 that GSAP is "100% free" for everyone, including non-Webflow customers, with the former Club plugins included. — [Webflow blog: "Webflow makes GSAP 100% free"](https://webflow.com/blog/gsap-becomes-free); [Webflow updates](https://webflow.com/updates/gsap-becomes-free)
- GSAP 3.13 (the free release) added all bonus plugins to the public GitHub repo and npm package. Club members were told to move off the private registry by 1 June 2025. This is from a search-result summary of the post, which I did not fetch in full. — [GSAP 3.13 blog](https://gsap.com/blog/3-13/)
- Release dates, read from `npm view gsap time` on 2026-11-06: 3.14.0 on 2025-12-08, 3.14.2 on 2025-12-12, 3.15.0 on 2026-04-13, 3.15.1 on 2026-11-04, and 4.0.0-beta.3 on 2026-11-05 under the `beta` dist-tag (`latest` = 3.15.1). — [npm gsap versions](https://www.npmjs.com/package/gsap?activeTab=versions)
- The GSAP 4 beta README restates the free licence: "GSAP is 100% free—including all plugins … free for personal and commercial use under the GSAP standard license." The `license` field reads "See https://gsap.com/standard-license". The README also asks testers to "please hold off on public sharing" ahead of an official announcement, and warns that "APIs and behavior may change". — gsap@4.0.0-beta.3 README in npm tarball ([npm](https://www.npmjs.com/package/gsap/v/4.0.0-beta.3))
- File headers in gsap 3.15.1 read "Copyright 2008-2026, GreenSock … Subject to the terms at https://gsap.com/standard-license". The @gsap/react 2.1.2 header still mentions "or for Club GSAP members, the agreement issued with that membership" (copyright 2008-2025). — npm tarballs (source files `gsap/Flip.js`, `@gsap/react/dist/index.js`)

### Inferences
- Not OSI open source. A field-of-use restriction (no competing visual animation builders), a discretionary revocation right and unilateral amendment don't fit the Open Source Definition. In particular, OSD criterion 6 bars discrimination against fields of endeavour. I did not fetch the OSD in this session, so this is my reading of the licence.
- A neutral, education-only finance web app is squarely a "Permitted Use" (a website or web application). The Prohibited Use clause only matters if Petawang ever shipped a visual animation-authoring tool, which isn't planned. Because of the revocation and amendment clauses, the licence carries a supplier-dependency risk that an MIT library doesn't. The clause letting you keep pre-revision versions under earlier terms limits that risk.

### Gaps
- I found no 2026 blog post or changelog describing licence changes. The licence page's dates suggest there were none, but I couldn't check a changelog for the 3.14 and 3.15 releases, so their content is unverified.
- Whether GSAP 4's stable release will change the licence is unknown. The beta says the same standard licence applies.

---

## 2. Package, size, tree-shaking, registerPlugin

### Takeaway
There's a single public package, `gsap` (3.15.1 stable), with every plugin inside it, plus `@gsap/react` (2.1.2) for the hook. Core with CSSPlugin is about **28.5 kB min+gz** and doesn't tree-shake internally: you pay for the whole core once. Each plugin is a separate ES module and adds roughly 1.7–9 kB gz (ScrollTrigger about 18 kB). Plugins must be registered with `gsap.registerPlugin()`.

### Cited Findings
- Package metadata for gsap 3.15.1: `"sideEffects": false`, `"module": "index.js"`, `"main": "dist/gsap.js"`, types included. The exports map has `"./*"` → ESM `./*.js`, so `import { Flip } from "gsap/Flip"` resolves to ESM. Unpacked size is about 6.27 MB, mostly UMD/minified duplicates. — [npm gsap](https://www.npmjs.com/package/gsap) (`npm view gsap@3.15.1`, package.json)
- Plugin files shipped in gsap 3.15.1: CSSPlugin, CSSRulePlugin, CustomBounce, CustomEase, CustomWiggle, Draggable, DrawSVGPlugin, EasePack, EaselPlugin, Flip, GSDevTools, InertiaPlugin, MorphSVGPlugin, MotionPathHelper, MotionPathPlugin, Observer, Physics2DPlugin, PhysicsPropsPlugin, PixiPlugin, ScrambleTextPlugin, ScrollSmoother, ScrollToPlugin, ScrollTrigger, SplitText, TextPlugin, all.js. — npm tarball listing
- `index.js` registers CSSPlugin and keeps a reference "to protect from tree shaking". The core's built-in modifier plugins (`roundProps`, `modifiers`, `snap`) are also declared "to prevent the core plugins from being dropped via aggressive tree shaking". — source `gsap/index.js`, `gsap/gsap-core.js` 3.15.1 ([npm](https://www.npmjs.com/package/gsap))
- `@gsap/react` 2.1.2 peerDependencies are `gsap: ^3.12.5` and `react: >=17`. — [npm @gsap/react](https://www.npmjs.com/package/@gsap/react)
- Registration: the official React guide says to call `gsap.registerPlugin(useGSAP)` "to avoid React version discrepancies". SplitText docs show `gsap.registerPlugin(SplitText)`. — [GSAP React guide](https://gsap.com/resources/React/); [SplitText docs](https://gsap.com/docs/v3/Plugins/SplitText/)
- SplitText's 3.13.0 rewrite: "Major rewrite in v3.13.0 - half the size, 14 new features!" — [SplitText docs](https://gsap.com/docs/v3/Plugins/SplitText/)

**Measured sizes** (method at top; "Δ" is the plugin's increment over core):

| Bundle | min | min+gz | Δ gz over core |
|---|---|---|---|
| `gsap` (core + CSSPlugin) | 72.2 kB | **28.5 kB** | — |
| `gsap/gsap-core` (no CSSPlugin) | 52.8 kB | 20.8 kB | — |
| + `@gsap/react` useGSAP | 73.3 kB | 28.9 kB | +0.45 kB |
| + DrawSVGPlugin | 76.4 kB | 30.2 kB | +1.7 kB |
| + TextPlugin | 82.7 kB | 31.6 kB | +3.1 kB |
| + SplitText | 80.0 kB | 31.7 kB | +3.2 kB |
| + CustomEase | 79.4 kB | 31.7 kB | +3.2 kB |
| + ScrambleTextPlugin | 83.8 kB | 32.0 kB | +3.6 kB |
| + Observer | 81.8 kB | 32.3 kB | +3.8 kB |
| + ScrollSmoother (excl. ScrollTrigger, which it needs) | 85.4 kB | 33.5 kB | +5.0 kB |
| + MotionPathPlugin | 93.8 kB | 37.4 kB | +8.9 kB |
| + Flip | 97.7 kB | 37.4 kB | +8.9 kB |
| + MorphSVGPlugin | 93.3 kB | 37.5 kB | +9.0 kB |
| + ScrollTrigger | 117.3 kB | 46.4 kB | +17.9 kB |
| `gsap/all` (everything) | 342.2 kB | 128.7 kB | — |

- GSAP 4 beta (4.0.0-beta.3) adds new modules, including Spring, WAAPIPlugin ("Let the browser render eligible animations while GSAP manages timing and control. Unsupported cases fall back to GSAP rendering"), LiveValue, ScrollEffect, ScrollNormalizer, ThreePlugin, Legacy, Diagnostics and a `css-free` entry. The expanded `@gsap/react@beta` adds "animation components, entrance and exit choreography, layout transitions, dragging and reordering, and timeline hooks". — gsap@4.0.0-beta.3 README ([npm](https://www.npmjs.com/package/gsap/v/4.0.0-beta.3)); beta docs at https://gsap4-demos.webflow.io/docs/

### Inferences
- For Petawang's planned pieces, a plausible GSAP footprint is core + useGSAP (~29 kB gz), plus Flip (~9 kB) and DrawSVG (~2 kB) if those are used. That's roughly 30–40 kB gz. Splitting it into a lazily loaded route chunk would only help if animation isn't on the first screen; the take-home figure is likely to be on the first screen.
- Vite 8's Rolldown should handle the ESM deep imports (`gsap/Flip`) the same way esbuild does. I didn't test this.

### Gaps
- I didn't measure GSAP 4 beta sizes. It's a pre-release and the README asks testers not to share previews publicly.
- I didn't cross-check against bundlephobia or pkg-size.

---

## 3. React integration: @gsap/react / useGSAP, StrictMode, React Compiler

### Takeaway
`useGSAP` is a thin wrapper around `useLayoutEffect` (or `useEffect` without a DOM) plus `gsap.context()`. It reverts everything created inside it on unmount, which is what makes React StrictMode's double effect invocation safe. Official GSAP docs and the @gsap/react README say **nothing about the React Compiler or React 19**. I found no GitHub issues or forum threads on it. Reading the library source shows `useGSAP` itself breaks Rules of React internally: it reads `ref.current` during render, calls a hook conditionally, and creates a context in the `useRef` initialiser on every render. The compiler normally compiles app code, not `node_modules`, so these violations shouldn't fail an app build. Whether the compiler accepts the app-side call patterns, especially `contextSafe(fn)` called during render with a ref-reading `fn`, is **unconfirmed**.

### Cited Findings
- README signatures: `useGSAP(func, config)`, `useGSAP(func)`, `useGSAP(func, dependencies)`, `const { context, contextSafe } = useGSAP(config)`. Scope: "You may optionally define a `scope` for selector text". `contextSafe()` "accepts a function and returns a new context-safe version of that function." It "Automatically handles cleanup using `gsap.context()`" and "Implements `useIsomorphicLayoutEffect()` technique". The README doesn't mention StrictMode, React 19 or the React Compiler. — [greensock/react README](https://github.com/greensock/react)
- React guide: `useGSAP()` is a drop-in replacement for `useEffect()`/`useLayoutEffect()` and is scoped via `{ scope: container }`, where `container` is a `useRef()`. Animations created later, such as in click handlers, "are not recorded in the context" unless wrapped with `contextSafe` or created via the callback's second argument `useGSAP((context, contextSafe) => { … })`. Manually added listeners need a returned cleanup. `revertOnUpdate` defaults to `false`, so dependency changes don't revert. Strict mode makes Effects run twice, which without reverts "can cause duplicate or conflicting animations, and problems with `from` tweens", and the hook is designed to handle this. Animations, ScrollTriggers, Draggables and SplitText instances created during execution are reverted on unmount. The guide also doesn't mention React 19 or the Compiler. — [GSAP React guide](https://gsap.com/resources/React/)
- Forum guidance from the pre-useGSAP era: because strict mode calls `useEffect()` twice, `.from()` tweens can break, and the suggested fix was `.fromTo()`. — [GSAP forum search result](https://gsap.com/community/forums/topic/40585-usegsap-not-registering-useref/) (search-result summary, not fetched; older)
- Closed issue #13 (Nov 2024): "context.current.revert() is called incorrectly when dependencies are updated for the first time in production mode". — [greensock/react#13](https://github.com/greensock/react/issues/13)
- A `gh` search of greensock/react issues for "compiler" returned no results on 2026-11-06. — [greensock/react issues](https://github.com/greensock/react/issues)
- **useGSAP 2.1.2 source** (`@gsap/react/dist/index.js`), relevant lines verbatim:
  ```js
  let useIsomorphicLayoutEffect = typeof document !== "undefined" ? useLayoutEffect : useEffect, ...
  const { scope, revertOnUpdate } = config,
        mounted = useRef(false),
        context = useRef(_gsap.context(() => { }, scope)),
        contextSafe = useRef((func) => context.current.add(null, func)),
        deferCleanup = dependencies && dependencies.length && !revertOnUpdate;
  deferCleanup && useIsomorphicLayoutEffect(() => { mounted.current = true; return () => context.current.revert(); }, emptyArray);
  useIsomorphicLayoutEffect(() => {
    callback && context.current.add(callback, scope);
    if (!deferCleanup || !mounted.current) { return () => context.current.revert(); }
  }, dependencies);
  return { context: context.current, contextSafe: contextSafe.current };
  ```
  — [npm @gsap/react 2.1.2](https://www.npmjs.com/package/@gsap/react)
- Rules of React on refs: "**Do not write _or read_ `ref.current` during rendering.**" The exception is lazy initialisation. "You can read or write refs **from event handlers or effects instead**." Also, `useRef(new VideoPlayer())` calls the constructor "on every render", even though React keeps only the first value. — [react.dev useRef](https://react.dev/reference/react/useRef)

### Inferences
- In the library source, `return { context: context.current, contextSafe: contextSafe.current }` reads refs during render. `deferCleanup && useIsomorphicLayoutEffect(...)` is a conditional hook call. It's stable only if the dependency array's emptiness never changes between renders. `useRef(_gsap.context(...))` builds a throwaway GSAP Context on every re-render, which the react.dev note calls wasteful. None of this should fail the app build if the compiler is limited to app source. Babel-based React Compiler setups usually exclude `node_modules`, but I didn't verify that the oxc/native port in Vite 8 does the same.
- App-side patterns that fit the Rules of React as documented: passing the ref object (not `.current`) as `scope`, and reading `ref.current` or mutating the DOM inside the `useGSAP` callback, which is an effect. react.dev explicitly allows refs in effects.
- Risky or unconfirmed pattern: calling `const handler = contextSafe(() => { ... ref.current ... })` in the component body. The compiler might treat passing a ref-reading closure to an arbitrary function during render as a possible render-time ref access. The documented alternative, which creates context-safe functions inside the hook callback `useGSAP((context, contextSafe) => …)`, keeps that work inside the effect. Test this against the strict compiler before relying on it.
- Auto-memoisation: `useGSAP` returns stable values (`context.current`, `contextSafe.current` from refs), so compiler memoisation of the returned object shouldn't change behaviour. Not tested.
- DOM ownership conflict: if GSAP tweens `textContent` or `innerText` of a node whose children React renders, React's next render overwrites it, and GSAP's writes are invisible to React. A common pattern is a GSAP-owned node that React doesn't put children into, or tweening a plain object and writing the result in `onUpdate`. That pattern comes from general GSAP/React practice, not from a source fetched here.
- GSAP 4's `@gsap/react@beta` adds presence and layout components that may change these answers. Its docs are pre-release.

### Gaps
- I found no official statement, forum thread or issue about useGSAP with the React Compiler, in either Babel or oxc form, or about React 19.3 specifically.
- I didn't verify whether the native or oxc React Compiler skips `node_modules`, or whether "strict" mode would flag `contextSafe` called during render.

---

## 4. Plugins relevant to the planned pieces

### Takeaway
For the **take-home figure**, core GSAP alone is enough. Tween a plain number with the built-in `snap` modifier (or `roundProps`, still present) and format it in `onUpdate`, or use TextPlugin. **Flip** fits stacked-bar and marker layout changes, but its React usage needs care around render timing. **DrawSVG** reveals a chart line by animating `stroke-dasharray`/`stroke-dashoffset`. **MorphSVG** is the tool if the projection band's path changes shape. **SplitText** has a built-in aria mode but isn't needed for numbers. **CustomEase** could reproduce the existing `cubic-bezier(0.2,0.8,0.2,1)` token. A plain cubic-bezier may also be expressible without it, but that's unverified here.

### Cited Findings
- Core includes modifier plugins `roundProps`, `modifiers` and `snap`. Tween vars type: `snap?: string | SnapVars`. — source `gsap-core.js` line ~4484 and `types/gsap-plugins.d.ts` line 71 in gsap 3.15.1 ([npm](https://www.npmjs.com/package/gsap))
- `gsap.utils.snap()` example: "with a snapping increment of 10, snap the number 23.5 gsap.utils.snap(10, 23.5); // 20". — [gsap.utils.snap docs](https://gsap.com/docs/v3/GSAP/UtilityMethods/snap()/)
- Flip usage: `const state = Flip.getState(squares);` → change the DOM or classes → `Flip.from(state, {duration: 2, ease: "power1.inOut"});`. Options include `absolute`, `scale: true` (scale instead of width/height), `nested: true`, `onEnter: elements => gsap.fromTo(elements, {opacity: 0}, {opacity: 1})` and `onLeave`. Leaving elements "won't be visible unless you also set `absolute: true`." — [Flip docs](https://gsap.com/docs/v3/Plugins/Flip/)
- Flip and React: "frameworks often **DON'T** render changes immediately", so call `Flip.from` after render, e.g. `useLayoutEffect(() => batch.run(true), [...])` or `requestAnimationFrame(() => Flip.from(...))`. Pass `targets` explicitly because re-rendered elements are new instances. — [Flip docs](https://gsap.com/docs/v3/Plugins/Flip/)
- DrawSVG: `gsap.from('.draw-me', { duration: 1, drawSVG: 0 });`. "If you use a single value, `0` is assumed for the starting value, so `"100%"` is the same as `"0 100%"`". It works on `<path>`, `<line>`, `<polyline>`, `<polygon>`, `<rect>` and `<ellipse>` "by controlling the `stroke-dashoffset` and `stroke-dasharray` CSS properties". It "does not animate the fill", needs a stroke applied, and prefers single-segment paths. Firefox path-length miscalculation may need anchor points or about 102%. Adding `"live"` recalculates length every tick for resizing elements. — [DrawSVGPlugin docs](https://gsap.com/docs/v3/Plugins/DrawSVGPlugin/)
- SplitText: `aria: "auto"` (default) adds an aria-label to the split element and aria-hidden to the pieces. `"hidden"` hides the container and all pieces. `"none"` adds nothing, which suits nested links paired with a screen-reader-only copy. `aria`, `autoSplit`, `mask` and `onSplit()` are v3.13.0+. `revert()` restores the original innerHTML. — [SplitText docs](https://gsap.com/docs/v3/Plugins/SplitText/)
- SplitText source confirms the behaviour. With `aria === "auto"` it runs `element.setAttribute("aria-label", (element.textContent || "").trim())`, and on each piece `aria !== "none" && el.setAttribute("aria-hidden", "true")`. Revert restores the original `aria-label`/`aria-hidden`. — source `gsap/SplitText.js` 3.15.1 ([npm](https://www.npmjs.com/package/gsap))
- SplitText docs contradict themselves on `mask`: one section says `overflow: clip`, the config entry says `visibility: clip`. — [SplitText docs](https://gsap.com/docs/v3/Plugins/SplitText/)

### Inferences
- A SplitText `aria-label` set once at split time would be stale if the number later changes, since SplitText isn't designed for live-changing numbers. This is inferred from the source.
- DrawSVG's dasharray approach is also achievable with plain CSS or WAAPI and `pathLength="1"` on the SVG path. That's general SVG knowledge, not sourced here.

### Gaps
- I couldn't fetch verbatim official docs for the `snap` tween property, `roundProps` deprecation status, TextPlugin, MorphSVG or CustomEase. The SnapPlugin doc URL returned 404. Their existence in 3.15.1 is confirmed from the source and types.

---

## 5. Accessibility

### Takeaway
GSAP doesn't respect `prefers-reduced-motion` automatically. The documented pattern is `gsap.matchMedia()` with a `reduceMotion: "(prefers-reduced-motion: reduce)"` condition. It re-runs the handler, with an automatic revert, whenever the query flips, and it creates a `gsap.context()` internally. Motion's `MotionConfig reducedMotion="user"` disables transform and layout animations automatically but keeps opacity and colour. For tweened numbers, a live region announcing every intermediate value would be noisy. No GSAP or Motion source documents a pattern for this.

### Cited Findings
- matchMedia example, verbatim and abridged:
  ```js
  let mm = gsap.matchMedia(), breakPoint = 800;
  mm.add({
    isDesktop: `(min-width: ${breakPoint}px)`,
    isMobile: `(max-width: ${breakPoint - 1}px)`,
    reduceMotion: "(prefers-reduced-motion: reduce)",
  }, (context) => {
    let { isDesktop, isMobile, reduceMotion } = context.conditions;
    gsap.to(".box", {
      rotation: isDesktop ? 360 : 180,
      duration: reduceMotion ? 0 : 2, // skip to the end if prefers-reduced-motion
    });
  ```
  When a condition toggles, it will "revert and run the handler function again". `gsap.matchMedia()` internally creates a `gsap.context()`, so calling `revert()` on it is equivalent, and the docs say not to call `revert` inside the cleanup function. — [gsap.matchMedia docs](https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/)
- The GSAP 4 beta README says: "Use `gsap.context()` for cleanup and `gsap.matchMedia()` for responsive animation and reduced-motion preferences." — gsap@4.0.0-beta.3 README ([npm](https://www.npmjs.com/package/gsap/v/4.0.0-beta.3))
- No `prefers-reduced-motion` string appears in gsap 3.15.1's top-level JS files, so the core has no automatic handling. — grep of npm tarball ([npm](https://www.npmjs.com/package/gsap))
- Motion: `reducedMotion="user"` means "all `motion` components will **automatically** disable transform and" layout animations, "while preserving the animation of other values like `opacity` and `backgroundColor`". `"always"` and `"never"` allow a per-site override. The `useReducedMotion()` hook "returns `true`/`false`". — [Motion accessibility docs](https://motion.dev/docs/react-accessibility)
- SplitText aria handling: see §4. — [SplitText docs](https://gsap.com/docs/v3/Plugins/SplitText/)
- Motion's AnimateNumber docs page has no accessibility notes. — [Motion AnimateNumber](https://motion.dev/docs/react-animate-number)

### Inferences
- If the visible tweened figure sits inside an `aria-live` region, assistive tech may announce intermediate frames. A commonly used approach, not sourced here, is to keep the animated visual `aria-hidden` and expose the final formatted value separately, for example in a visually hidden element updated once, possibly debounced while typing.
- Petawang already has a reduced-motion CSS approach. GSAP tweens bypass CSS media queries, so they'd need their own `matchMedia` gating to stay consistent.

### Gaps
- I found no official GSAP or Motion guidance on live regions with animated numbers.

---

## 6. Performance

### Takeaway
GSAP runs a single `requestAnimationFrame` ticker on the main thread. Lag smoothing is on by default (threshold 500 ms, adjusted lag 33 ms), the ticker can be capped below the native rAF rate, and it sleeps when idle. Motion's docs state that layout animations use transforms to avoid paint. Neither source gives numbers for low-end Android phones.

### Cited Findings
- `gsap.ticker.lagSmoothing()` defaults: "if the `threshold` is `500` and the `adjustedLag` is `33` (those are the defaults)". "In most real-world scenarios, the defaults of 500 and 33 are ideal." Set it to 0 to disable. `gsap.ticker.fps()` can only lower the rate, not raise it above rAF. Updates throttle in background tabs because the browser throttles rAF, with a `setTimeout` fallback if rAF is missing. `gsap.ticker.deltaRatio()` is for custom loops. — [gsap.ticker docs](https://gsap.com/docs/v3/GSAP/gsap.ticker/)
- Source: `lagSmoothing(threshold, adjustedLag)` sets `_lagThreshold = threshold || Infinity; // zero should be interpreted as basically unlimited`. Core config default is `autoSleep: 120`, so the ticker sleeps after about 120 idle ticks with no listeners. — `gsap-core.js` 3.15.1 ([npm](https://www.npmjs.com/package/gsap))
- Motion: "Motion performs all layout animations using the CSS `transform` property for the highest possible performance". "Animating transforms can entirely avoid triggering paint." — [Motion layout animations](https://motion.dev/docs/react-layout-animations)
- The GSAP 4 beta adds a WAAPIPlugin so "the browser render[s] eligible animations while GSAP manages timing and control". This suggests GSAP 3.x renders everything from JS each frame. — gsap@4.0.0-beta.3 README ([npm](https://www.npmjs.com/package/gsap/v/4.0.0-beta.3))

### Inferences
- GSAP 3.x writes inline styles from JS every frame, so a busy main thread can make its animations jank. On a low-end Android phone, that could happen while the user types and a tax recalculation plus React re-render runs. CSS transitions and WAAPI on `transform`/`opacity` can run on the compositor and avoid this. This is general browser behaviour, not sourced here. For Petawang's short 150–200 ms motions, the difference is mostly about whether animations stay smooth during input-driven re-renders.
- Animating a bar's `width` or a marker's `left` causes layout. Transforms (`scaleX`, `translateX`) don't. Flip and Motion `layout` both turn layout changes into transforms.

### Gaps
- I found no benchmark of GSAP vs CSS vs Motion on low-end Android hardware.

---

## 7. When GSAP is worth it vs CSS, WAAPI and Motion; combining with React Aria and `<ViewTransition>`

### Takeaway
For short hover and panel transitions and RAC overlay enter/exit, the docs and source give no reason to use GSAP over CSS. RAC already drives those through `data-entering`/`data-exiting` CSS, and adding a second animator to the same element risks conflicts. GSAP's strengths are timelines and sequencing, SVG tooling (DrawSVG, MorphSVG), Flip and imperative control. Motion (v14.9.1) is **MIT-licensed**. It has a React-first API (`motion/react`), `layout` animations, `MotionConfig reducedMotion`, a 3.7 kB `motion/mini` WAAPI animate, and an `AnimateView` component built on React 19.3's `<ViewTransition>`, which is now free. **AnimateNumber is still paid (Motion+)**.

### Cited Findings — Motion
- `motion` 14.9.1 (npm modified 2026-11-04), licence **MIT**: "Copyright (c) 2024 Motion B.V." It depends on `framer-motion` 14.9.1. peerDependencies are `react`/`react-dom` `^18.0.0 || ^19.0.0` (plus optional `remix ^3.1.0`). — [npm motion](https://www.npmjs.com/package/motion); LICENSE.md in tarball
- Entry points in 14.9.1: `motion`, `motion/react`, `motion/react-m`, `motion/react-mini`, `motion/mini`, `motion/react-animate-view`, `motion/react-client`, `motion/debug`, `motion/remix`, `motion/three`, `motion/vgpu`. — motion 14.9.1 package.json ([npm](https://www.npmjs.com/package/motion))
- **Measured Motion sizes** (same method):

  | Entry | min | min+gz |
  |---|---|---|
  | `motion/react` `motion` component | 141.5 kB | **48.5 kB** |
  | `m` + `LazyMotion` + `domAnimation` | 90.9 kB | 33.2 kB |
  | `m` + `LazyMotion` + `domMax` (adds layout) | 142.1 kB | 48.7 kB |
  | `m` + `LazyMotion` only (features loaded later) | 15.2 kB | 6.1 kB |
  | `motion` `animate` (hybrid) | 74.2 kB | 27.4 kB |
  | `motion/react` `useAnimate` | 75.4 kB | 27.9 kB |
  | `motion/mini` `animate` (WAAPI only) | 9.5 kB | **3.7 kB** |
  | `motion/react-mini` `useAnimate` | 10.0 kB | 3.9 kB |

  These are higher than figures Motion has historically advertised. I measured them for 14.9.1 and didn't cross-check them against motion.dev's current size claims.
- AnimateNumber: `import { AnimateNumber } from "motion-plus/react"`, used as `<AnimateNumber>{count}</AnimateNumber>`. It "Adds only 2.5kb on top of Motion" and uses "the built-in `Intl.NumberFormat`". It provides "distinct CSS classes for each part of the number (prefix, integer, fraction, suffix)". It's part of Motion+, "a one-time payment, lifetime membership", and the page gives no price. No accessibility notes. — [Motion AnimateNumber](https://motion.dev/docs/react-animate-number)
- Conflict: the `motion-plus` npm package (1.5.1, published 2025-07-23) has `license: "MIT"` but describes itself as "A collection of Motion functions and components, exclusive to Motion+ members". The licence status of Motion+ code is ambiguous. — [npm motion-plus](https://www.npmjs.com/package/motion-plus)
- Layout animations: "add the `layout` prop", plus `layoutId` for shared elements and `LayoutGroup` to sync siblings. It automatically corrects distortion for `border-radius`/`box-shadow` set via `style`. "changes to layout should be made via `style` or `className`, not via animation props like `animate`". — [Motion layout animations](https://motion.dev/docs/react-layout-animations)
- AnimateView: "Import `AnimateView` from `"motion/react-animate-view"`". It "requires **React and React DOM 19.3 or later**". "Wrap state changes in `startTransition` to trigger a view transition". Props are `enter`, `exit`, `update` and `share`, which apply "when an element leaves and another with the same `name` enters". "`AnimateView` no longer requires a Motion+ membership". "View transitions are **not interruptible**". The docs recommend view transitions for page-level transitions and layout animations for micro-interactions. — [Motion AnimateView docs](https://motion.dev/docs/react-animate-view)
- Its typings say: "Animate enter, exit, update and shared view transitions. Requires React and React DOM 19.3 or later." Animation types are `"enter" | "exit" | "share" | "update"`, with `onAnimationStart` and `onAnimationComplete` callbacks. — `framer-motion/dist/animate-view.d.ts` 14.9.1 ([npm](https://www.npmjs.com/package/framer-motion))
- A framework-agnostic `animateView()` exists in `motion`. — [Motion animateView docs](https://motion.dev/docs/animate-view) (search-result summary)

### Cited Findings — GSAP positioning
- GSAP describes itself as framework-agnostic, with "precise timing and control" and timelines to "control the whole sequence with one playhead". GSAP 4 adds springs and native browser animation support. — gsap@4.0.0-beta.3 README ([npm](https://www.npmjs.com/package/gsap/v/4.0.0-beta.3))
- Flip's React guidance needs render-timing workarounds (`useLayoutEffect`/rAF, explicit targets). — [Flip docs](https://gsap.com/docs/v3/Plugins/Flip/)

### Inferences
- **CSS transitions/keyframes:** zero JS, compositor-friendly, already tokenised in the app and already respecting reduced motion. They're the natural fit for hover and panel tokens, RAC overlays (`data-entering`/`data-exiting`), and signal chips. They can't tween a number's text, and interrupting or sequencing them is harder.
- **WAAPI** (`element.animate`, or `motion/mini` at 3.7 kB): imperative and interruptible, with an off-main-thread path for transform and opacity. Like CSS, it can't tween text content directly, but a rAF loop or a JS tween of a plain value could drive the number.
- **GSAP is most justified** if Petawang wants sequenced timelines, such as a chart line draw followed by the band and then a marker, or MorphSVG-style path interpolation of the projection band. Number tweening with snap and imperative control sit alongside those. The cost is a ~28.5 kB gz core, a proprietary licence, and an unverified fit with the strict React Compiler.
- **Motion is most justified** if declarative React props, `layout` animations (stacked bar, benchmark marker) and built-in reduced-motion handling are wanted, under an MIT licence. Its `<ViewTransition>` integration is official and targets exactly React 19.3. AnimateNumber is paid.
- **Two animators on one element:** RAC sets `data-entering`/`data-exiting` and relies on CSS transitions or animations for overlays. A GSAP or Motion tween writing inline `transform`/`opacity` on the same element would override or fight those CSS values. Motion's own docs warn against mixing `layout` with `animate`-driven layout changes. A safer separation would be RAC/CSS owning overlay shells, a JS library owning only inner content, and `<ViewTransition>` owning route- or page-level swaps.
- **`<ViewTransition>` plus JS tweens:** view transitions snapshot old and new states and animate pseudo-elements. A GSAP tween running on an element during a view transition may appear frozen in the snapshot, or jump. Motion's AnimateView docs say view transitions are not interruptible, which matters for a figure that changes on every keystroke. I didn't verify any of this with a GSAP-specific source.

### Gaps
- I didn't research React Aria's exact detection mechanism, or whether RAC waits for `getAnimations()` and so would also wait for WAAPI or Motion animations on `data-exiting` elements. Check the RAC source or docs.
- I found no GSAP documentation about React `<ViewTransition>` or the View Transitions API.
- Motion+ price, and whether Motion+ components are really MIT-licensed despite the paywall, remain unconfirmed.
- I didn't fetch Motion's own current bundle-size claims to reconcile with my measurements.
