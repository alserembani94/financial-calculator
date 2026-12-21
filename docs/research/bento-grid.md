# Bento grid: library or our own (#413)

Researched 2026-12-20 for #413. It answers how to build the "Your map" bento that #410 decided on: a 2D grid, tiles with their own allowed sizes, drag and resize, and a keyboard and button way to do the same. **Research only:** no code, dependency, CSP or ADR was changed.

**Short answer: build it ourselves**, from parts Petawang already ships. The layout engine is a small pure TypeScript module. Desktop drag and corner resize, phone press-and-hold, and the keyboard and button path all come from React Aria's interaction hooks (`useMove`, `useLongPress`, `usePress`), which are in the bundle already (ADR-0004). Announcements use the app's own `role="status"` pattern with EN+MS strings. Tiles are placed with CSS grid through React's `style` prop, which the CSP allows. None of the libraries covers more than about half of #410. Each of them still leaves the accessible path, the Malay strings, the snap-to-allowed-sizes rule and the app's motion setting for us to build. Two of them would also need new CSP hashes, and one is a pre-1.0 rewrite. If the layout engine's tests get hard, `react-grid-layout/core` (4.2 kB gzip, MIT, pure functions) can replace our engine without bringing in anything else from that library.

## Sources and how they're cited

| Tag | Source |
|---|---|
| **[npm]** | The npm registry (`npm view <pkg> --json`), read 2026-12-20: versions, release dates, licences and dependencies. |
| **[pkg]** | Published package files, installed with `bun add` into the throwaway `/tmp/bento` directory (never the repo). Paths are given as `<package>@<version>/<file>:<line>`. |
| **[size]** | Bundle sizes: `bun build --minify --target browser` (bun 1.4.4) on a small entry that imports what Petawang would use, with `react`/`react-dom` external and `NODE_ENV=production`, then `gzip -9`. bundlephobia.com is not reachable from this session (proxy 403), so these are our own figures. They will not match bundlephobia exactly. |
| **[raw]** | Files from `raw.githubusercontent.com` (repo READMEs, the CSP spec, the HTML Standard). |
| **[repo]** | This repo at `origin/main` 2c7164a. |
| **[E1]** | An experiment, described in [Experiment](#experiment-react-grid-layoutcore-mutates-the-moved-item). |

**Not reached:** GitHub's API and issue pages for the libraries' repos (403: this session only has GitHub access to Petawang's own repo). So open-issue counts and searches for known React Compiler issues were **not checked**. Maintenance is judged from npm release history instead.

## The constraints from this repo

- **CSP** ([repo] `public/_headers:28`): `style-src 'self' 'sha256-38Rh…' 'sha256-gYiS…'`. There is **no `'unsafe-inline'`** and no `'unsafe-hashes'`. The two hashes belong to the two `<style>` blocks React Aria writes, and `e2e/headers.spec.ts:1450-1500` fails if they drift ([repo] ADR-0006, Consequences para 1). The e2e suite fails a test on **any** CSP violation (ADR-0006, para 2).
- **What that CSP blocks and what it allows:**
  - **Blocked:** an inline `<style>` element whose hash isn't listed ([raw] CSP3 `index.bs`, `style-src` item 3, "Inline `<style>` blocks MUST pass through should-block-inline"). Also any `style="…"` attribute, whether it comes from markup or from `setAttribute('style', …)`. The HTML Standard applies the CSP check "when the attribute is added or has its value changed" ([raw] `whatwg/html` `source`, the `style` attribute section, ~line 15607).
  - **Allowed:** writing to an element's style object from script (`el.style.left = …`, `el.style.setProperty(…)`). Browsers don't put these through the inline check. CSP3 says in principle that CSSOM `cssText` and `insertRule` are gated on `'unsafe-eval'`, but it marks this as an open issue that "needs to be better explained", and says that "CSSOM [doesn't] give us any hooks" ([raw] CSP3 `index.bs`, `style-src` item 4 and its ISSUE note, w3c/webappsec-csp#212). Repo evidence: React DOM 19.3.1 applies the `style` prop with `style.setProperty` and `style[name] =` ([pkg] `react-dom@19.3.1/cjs/react-dom-client.development.js:2900-2914`). The app's React Aria components already use that `style` prop under this policy, and the e2e suite passes. Keep away from `cssText` and `insertRule` anyway, because of the spec text.
  - So: a library is **CSP-safe** when it sets styles only through `el.style`. It **needs work** if it writes `<style>` elements. Those can be hashed only if their text is fixed, and the hash then has to be re-checked on every update, as is already done for React Aria.
- **React Compiler** ([repo] `react-compiler.ts`: `panicThreshold: "all_errors"`). `@vitejs/plugin-react` 6.2.1 excludes `/node_modules/` from the compiler by default ([pkg] `@vitejs/plugin-react/dist/index.js:56-59,194`). So library code is never compiled and can't fail the build. The risk is in **our** code: passing a library a value from props or state that the library then mutates (CLAUDE.md product rule), or a library that mutates a value the compiler has memoised.
- **Motion:** the app has its own motion setting ("Same as device", "Less motion", "Full motion"), exposed as `data-motion` on `<html>` and `isMotionReduced()` ([repo] ADR-0005, Consequences para 3). In-page reorders use React's `<ViewTransition>` (ADR-0005, opening paragraph). A library that only checks the OS's `prefers-reduced-motion` doesn't see "Less motion" chosen in the app.
- **Strings:** every label and announcement ships in EN and MS (CLAUDE.md). A library's built-in English strings would have to be replaced in full.
- **Live regions:** the app already uses a visually hidden `<div role="status">` for announcements ([repo] `src/design-system/patterns/ResultFigure.tsx:224-225`, `src/simulator/SimulatorScreen.tsx:643-644`).

## The options

Sizes are minified and gzipped ([size]). The import sets are in `/tmp/bento/entry-*.js`.

| | gridstack | react-grid-layout | dnd-kit (legacy) | dnd-kit (new) | Pragmatic DnD | Own code |
|---|---|---|---|---|---|---|
| Version, date [npm] | 14.1.1, 2026-11-17 | 3.1.0, 2026-12-17 | `@dnd-kit/core` 6.3.1, 2024-12-05; `sortable` 10.0.0 | `@dnd-kit/react` 0.5.4, 2026-12-12 (0.6.0 beta) | `@atlaskit/pragmatic-drag-and-drop` 4.0.2, 2026-12-20 | n/a |
| Stable releases in 2026 [npm] | 13 | 7 (+5 `react-draggable`) | **0** | 12 | 13 | n/a |
| Licence [npm] | MIT | MIT (deps MIT) | MIT | MIT | Apache-2.0 | ours |
| What it is | Imperative dashboard grid that owns the DOM, plus a React wrapper | React 2D grid with compaction, drag and resize | Sortable lists and grids, order-based | Rewrite of dnd-kit, framework-agnostic core | Low-level wrapper over native HTML5 drag and drop | Layout engine + React Aria hooks |
| 2D grid, vertical compaction | Yes | Yes | No (order only) | No (order only) | No | Ours (~100–200 lines, pure) |
| Per-tile allowed sizes (1×1, 2×1, 2×2, not 1×2) | Min/max only | Min/max plus pluggable constraints | No resize | No resize | No resize | Ours (a list per tile) |
| Corner-drag resize | Yes | Yes | No | No | No | `useMove` on the handle |
| Touch press-and-hold | Yes, 300 ms | No (drag starts on touch) | Yes (`TouchSensor` delay) | Yes | Browser's native touch drag | `useLongPress` |
| Auto-scroll | Yes | Yes (edge scroll) | Yes | Yes | Yes (separate package) | Ours (~40 lines, rAF) |
| Keyboard move | **No** | **No** (resize only) | Yes, plus live region | Yes, plus live region | **No** (recommends button alternatives) | Buttons and arrow keys |
| Built-in strings | None | English resize labels, hard-coded | English, replaceable | English, replaceable | You supply them | EN+MS |
| CSP with our policy | Safe (CSSOM, CSS variables) | **Writes a `<style>`** (fixable) | Safe | **Writes 3 `<style>`s** | Safe | Safe |
| Sees the app's motion setting | No (`animate` option) | No (CSS transitions) | No | No (reads OS setting only) | n/a | Yes (`isMotionReduced()`) |
| Size, gzip [size] | 27.4 kB (React wrapper 29.8 kB) + 1.5 kB CSS | 32.7 kB | 15.2 kB | 39.4 kB | 9.9 kB (core, auto-scroll, live region) | ~0 new library code; React Aria is already shipped |

### gridstack.js 14.1.1

- **What it does well:** a complete dashboard engine with float-up compaction (`_packNodes`), drag, resize, a 300 ms touch hold before dragging (`touchDragDelay = 300`, cancelled by a 10 px move), and auto-scroll while dragging ([pkg] `gridstack@14.1.1/dist/dd-touch.js:25-27,102`; `dist/dd-draggable.js:44-52`). It has no dependencies [npm].
- **Accessibility:** none built in. The only `keydown` handlers are Escape-to-cancel during a pointer drag or resize ([pkg] `dist/dd-draggable.js:447`, `dist/dd-resizable-handle.js:89`). There are no ARIA attributes in `gridstack.js`, `utils.js` or `dd-*.js` (grep for `aria`/`role` finds nothing). So keyboard moving, announcements and focus handling would all be ours.
- **CSP:** safe. Since v12 it positions items with CSS variables set through `style.setProperty` ([pkg] `dist/gridstack.js:1897-1901,2178-2183`; README: "v12+ uses CSS variables instead of classes"). It needs `gridstack.min.css` (1.5 kB gzip), which is bundled like any other CSS.
- **React Compiler:** a risk. The engine mutates node objects in place (`moveNode`, `_packNodes` assign `x`/`y` and `push` into `nodes`; [pkg] `dist/gridstack.js`, engine section). `GridStack.init` deep-clones its options ([pkg] `dist/gridstack.js`, `init`: `new GridStack(el, Utils.cloneDeep(options))`). The React wrapper (`gridstack/dist/react`, shipped in the main package since v13, [pkg] `README.md`, "Migrating to v13") runs init in `useLayoutEffect`, with `exhaustive-deps` turned off, and renders widgets through portals ([pkg] `dist/react/gridstack.js:100-140`). Two sources of truth (gridstack's engine and our React state) is the pattern the compiler and our rules make fragile.
- **Fit:** good for mouse, poor for #410's accessibility requirements, and it owns the DOM.

### react-grid-layout 3.1.0

- **What it does well:** the closest match to the pointer half of #410. It has a vertical compactor, drag with others reflowing, corner resize, edge auto-scroll, pluggable size constraints, and React components ([pkg] `react-grid-layout@3.1.0/README.md`, "What's new in v3" table and "Pluggable Constraints"). v3 (2026-12-15) moved to `react-draggable`/`react-resizable` 5.0.0. They use `nodeRef` and don't need `findDOMNode`, so they work with React 19 ([pkg] `react-draggable@5.0.0/build/cjs/chunk-BLNSZ7GD.mjs:226-231`).
- **Accessibility:** resize handles are focusable `role="slider"` elements that change size with the arrow keys. Their labels are hard-coded English ("Resize southeast") ([pkg] `dist/chunk-MKSMXGAI.mjs:218-227,585-631`). There is **no keyboard move** and no live region (grep for `announce`/`live` finds nothing). We would replace the default handle with our own (`resizeConfig.handleComponent`, [pkg] `README.md:786-789`) for Malay labels. Moving by keyboard and the announcements would be ours.
- **Touch:** drag starts on `touchstart` with a 3 px threshold (`defaultDragConfig.threshold: 3`; [pkg] `dist/chunk-UACNJJSA.mjs`). There is no press-and-hold, so in arrange mode a finger on a tile drags instead of scrolling the page. The `allowMobileScroll` option of `react-draggable` turns off dragging rather than adding a hold ([pkg] `react-draggable/README.md:108`). Press-and-hold would be ours.
- **CSP:** **fails as shipped.** On the first drag or resize, `react-draggable` adds `<style id="react-draggable-style-el">` to `<head>` (the "user-select hack", default `enableUserSelectHack: true`) ([pkg] `react-draggable@5.0.0/build/cjs/chunk-BLNSZ7GD.mjs:69-84,335`). RGL passes `dragConfig.enableUserSelectHack` through ([pkg] `react-grid-layout/dist/chunk-MKSMXGAI.mjs:581,647,2261-2262`). Fix: set it to `false` and prevent text selection with our own Tailwind class, or add a third hash (the text is fixed).
- **React Compiler:** the components take a `layout` and report a new one. But the pure `moveElement` **mutates the item it moves** ([E1]), so any direct use has to clone first (`cloneLayout`).
- **Fit:** the best library for the pointer path. We would still build the keyboard path, announcements, Malay labels, press-and-hold, allowed-size snapping and motion, and switch off one CSP violation.

### dnd-kit, legacy packages (`@dnd-kit/core` 6.3.1 + `@dnd-kit/sortable` 10.0.0)

- **What it does well:** accessibility. It has a keyboard sensor, a live region whose announcements and instructions are all replaceable (`announcements`, `screenReaderInstructions`), a `TouchSensor` with a `delay`/`tolerance` activation constraint, and auto-scroll ([pkg] `@dnd-kit/core@6.3.1/dist/core.esm.js:40-91,1380-1551,1705,1751`). It is CSP-safe (no `<style>` element; styles go through React's `style` prop).
- **Gaps:** it sorts an **ordered list**. `rectSortingStrategy` animates by swapping neighbours' rects in list order and scaling items to each other's sizes ([pkg] `@dnd-kit/sortable@10.0.0/dist/sortable.esm.js:145-166`). That doesn't model 2D positions, compaction or resize. Its default announcements are English ("Picked up draggable item …", `core.esm.js:43-48`).
- **Maintenance:** no stable release since 2024-12-05 [npm]. The repo's README now documents only the new `@dnd-kit/dom`/`@dnd-kit/react` packages ([raw] `clauderic/dnd-kit` `README.md`).
- **Fit:** not a grid. Adopting a line the author has moved on from is a bad trade.

### dnd-kit, new packages (`@dnd-kit/react` 0.5.4 on `@dnd-kit/dom`)

- **What it does well:** under active development (12 releases in 2026), supports React 18 and 19 (peer `^18 || ^19`) [npm]. It has keyboard and pointer sensors, an accessibility plugin, auto-scroll, and its feedback animation respects `prefers-reduced-motion` ([pkg] `@dnd-kit/dom@0.5.4/index.js:935,1172,2394-2398`).
- **CSP:** **fails as shipped.** `StyleInjector` is always loaded (`plugins: [ScrollListener, Scroller, StyleInjector, …]`). It prepends `<style>` elements to `<head>` for the drag feedback rules, the `cursor: grabbing` rule and a user-select rule ([pkg] `index.js:490-520,579-581,607-667,1693-1701,2408`). It accepts a `nonce`, but static hosting has none (ADR-0006). These are three more hashes, re-checked on every 0.x update. The feedback styles are needed for the drag to look right, so we can't just drop them.
- **Gaps:** like the legacy packages it is order-based sortable, with no 2D compaction or resize. It is **pre-1.0**, with a 0.6.0 beta out [npm]. It also checks the OS reduced-motion setting, not the app's.
- **Fit:** not yet. Revisit at 1.0 if a list-style arrangement is ever wanted.

### Pragmatic drag and drop 4.0.2 (Atlassian)

- **What it does well:** small (9.9 kB with auto-scroll and live region), headless, framework-agnostic, attaches to elements in an effect (compiler-friendly). It is CSP-safe: every style is written through `el.style` / `Object.assign(el.style, …)` ([pkg] `@atlaskit/pragmatic-drag-and-drop@4.0.2/dist/esm/honey-pot-fix/make-honey-pot-fix.js:148,194`, `public-utils/element/custom-native-drag-preview/set-custom-native-drag-preview.js:60`; `pragmatic-drag-and-drop-live-region@2.1.0/dist/esm/index.js`, `Object.assign(node.style, …)`). It claims "Full feature support in Firefox, Safari, and Chrome, iOS and Android" ([raw] `atlassian/pragmatic-drag-and-drop` `README.md`).
- **Gaps:** it is built on the **browser's native drag and drop** (`dragstart`, [pkg] `dist/esm/adapter/element-adapter.js`). So the hold delay, drag image and scrolling on phones are the browser's to decide, and #410's press-and-hold feel can't be tuned. It has no resize (resize isn't a drag-and-drop operation) and no grid model. It provides no keyboard path: its README says assistive "controls" are optional and point to button-based flows ([raw] same README, "Optional assistive technology controls"). That is what #410 already asks for, so we'd build it either way.
- **Fit:** a clean desktop drag layer, but it covers only one of #410's interactions.

### Also looked at, and ruled out

- **React Aria drag and drop** (`useDragAndDrop` on `GridList layout="grid"`, already a dependency). It is built for reordering collections, inserting "before/after/on" an item, so it has no 2D positions or resize. Its announcements come from React Aria's own strings in 34 locales, **with no Malay** ([pkg] `react-aria@3.54.0/dist/private/intl/dnd/`, and the repo's installed 3.53.1 is the same). A Malay page would read English.
- **swapy** 1.0.5: GPL-3.0 [npm]. **muuri** 0.9.5: last release 2022 [npm].

## Recommendation: own code, on React Aria's hooks

Why:

1. **Every library leaves the hard half to us.** None offers a keyboard **move** in a 2D grid. None supports allowed-size sets like "1×1, 2×1, 2×2 but not 1×2", none uses the app's motion setting, and none speaks Malay. The parts a library would save us, pointer drag and compaction, are the smallest ones.
2. **The pieces we need are already shipped.** React Aria 3.53.1 in the repo exports `useMove` (pointer, touch **and** arrow-key deltas from one hook, [repo] `node_modules/react-aria/dist/private/interactions/useMove.mjs:119-141,204-210`) and `useLongPress` ([repo] `node_modules/react-aria/dist/types/exports/index.d.ts:59-61`). Both work like the rest of the app's components (ADR-0004). On their own they are 7.6 kB gzip [size], and much of that is shared with what is already in the bundle.
3. **CSP stays as it is.** Positions go into `grid-column`/`grid-row` through React's `style` prop (CSSOM, allowed). Your map's tiles render in the browser from localStorage, so ADR-0006's warning about prerendered `style=` attributes doesn't apply.
4. **One source of truth.** The layout is plain data in React state, `{ id, x, y, w, h }[]` per device. Each move goes through a pure function that returns a new array. That fits the React Compiler and the no-mutation rule, and is easy to unit-test.
5. **Motion stays ADR-0005-shaped.** Reflow animates with `<ViewTransition>` and switches off with `isMotionReduced()`, with no second motion system.

### What Petawang builds

1. **Layout engine** (pure TS, unit-tested): place, collide, push down, compact up, resize to the nearest allowed size, and "move one step" for keys and buttons. It also covers adding a tile at the end, hiding and restoring, the default layouts for 4 and 2 columns, and checking a saved layout on load (unknown tiles dropped, new tiles added at the end, #410 item 7). An alternative is to depend on `react-grid-layout/core` for collide and compact: 4.2 kB gzip [size], no DOM or React code. If we do, clone before `moveElement` ([E1]).
2. **Grid view:** CSS grid (`grid-template-columns: repeat(4|2, 1fr)`, `grid-auto-rows`), with tile positions set through the `style` prop. A placeholder shows where the tile will land during a pointer drag.
3. **Desktop drag:** `useMove` on the tile. Convert pointer movement to a grid cell, run the engine, and render the preview. Pressing Escape restores the start layout.
4. **Corner resize:** `useMove` on a handle of at least 24×24 px (SC 2.5.8). It snaps to the tile's allowed sizes and announces each size.
5. **Phone:** `useLongPress` to pick up, then follow the touch. Auto-scroll near the viewport edges, with a `requestAnimationFrame` loop of about 40 lines, and `touch-action: none` only on a tile that is being dragged. A size button (S/M/L) resizes the tile.
6. **Keyboard and buttons (SC 2.5.7):** in arrange mode a tile can be selected. Arrow keys or on-tile buttons move it one cell, and the size button cycles its allowed sizes. Focus stays on the tile after each change (React keys stay stable while the order changes). Grab mode is visible and Escape cancels it.
7. **Announcements:** reuse the app's `role="status"` pattern with EN+MS templates, such as "Net worth, row 2 column 3, size medium" (#410 item 4).
8. **Storage:** two localStorage keys, one for the desktop layout and one for the phone layout, included in "clear saved details" and never in prefilled links (#410 items 5–6). Add "Back to the usual order" (#410 item 8).
9. **Motion:** `<ViewTransition>` for reflow, turned off by `isMotionReduced()` and the `motion-reduce:` variant.
10. **Tests:** engine unit tests; component tests for the keyboard path and announcements in EN and MS; an e2e test under the CSP at 320 px and 200% text, plus a touch drag in Playwright with `hasTouch`.

### If a library is wanted anyway

Pick **react-grid-layout 3.1.0**. Set `dragConfig.enableUserSelectHack: false` (or hash its `<style>`), replace the resize handle to get Malay labels, and still build items 5–7 and 9 above. Expect about 33 kB gzip added and two sources of drag behaviour: RGL for the pointer, ours for keys and buttons.

## Experiment: react-grid-layout/core mutates the moved item

**[E1]**, Node, with the published `react-grid-layout@3.1.0/dist/core.mjs` (script `/tmp/bento-scripts/t.mjs`):

- `verticalCompactor.compact(frozenLayout, 4)` works on a deep-frozen layout and returns a new array.
- `moveElement(frozenLayout, frozenLayout[2], 2, 0, true, false, 'vertical', 4)` throws `Cannot assign to read only property 'x'`.
- The same call on `cloneLayout(layout)` works. So clone before moving, or the move changes the state object in place.

## Open points

- Open-issue counts and searches for known React Compiler issues in each library's GitHub repo were not checked (no GitHub access to those repos from this session).
- Pragmatic DnD's behaviour on iOS and Android touch wasn't tested on a device. It only matters if that option is reopened.
- The sizes above are our own builds, not bundlephobia's.
- `docs/research/README.md` doesn't list this file yet. (Listed since #427.)

## How the build departed from this research (#419-#426, noted in #427)

The recommendation held: Your map's bento is our own code on React Aria's hooks, with no grid or drag library and no CSP change. Where the build differs from the plan above:

- **Columns follow the grid's own width, 1 to 4, not the screen's 4 or 2.** `BentoGrid` (design system, display only) places each tile at every column count with CSS custom properties set through the `style` prop and picks the count with container queries: 1 under 18rem, 2, 3 from 49.5rem and 4 from 68rem (an 840px and a 1160px screen on Your map, the owner's call on #411). It measures the count it drew (a ResizeObserver on its tracks) only to put the DOM in the order the tiles are seen.
- **Two layouts, "phone" (1 and 2 columns) and "desktop" (3 and 4), in one localStorage key**, `petawang-map-layout` (versioned), not two keys. "Clear saved details" removes it; links never carry it.
- **No react-grid-layout/core:** the layout engine (`src/map/overview/layout.ts`) is ours: first fit with no holes, moveTo, resize to the sizes each tile allows at each count, neighbour, hide, show and reset, all returning new values.
- **The keyboard and button path is a ⋯ menu on each tile** (design-system `Menu`: Move earlier, Move later, the tile's sizes with a small shape and a tick, Hide) plus Space, the arrow keys and Escape on the picked tile, at every width. There is no separate S/M/L size button on phones: the menu's sizes are the phone's too.
- **Motion is FLIP** (`src/design-system/motion/flip.ts`, with its test), honouring `isMotionReduced()`, not `<ViewTransition>`.
- **Press and hold is 500ms** (`useLongPress`) at every width with a finger, not only on phones; a mouse drags on 3 and 4 columns. Auto-scroll is a `requestAnimationFrame` loop as planned.
- **Print** (#427): the tiles print in the order seen, one to a cell in two columns (one at 200% text), without arrange controls. The grid isn't measured again while printing, so the printed columns never swap in the other layout's order.
