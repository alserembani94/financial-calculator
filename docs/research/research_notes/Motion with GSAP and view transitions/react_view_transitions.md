# React View Transitions (`<ViewTransition>`, `addTransitionType`) and the browser View Transition API, for Petawang (as of 6 November 2026)

Context: React 19.3.1 / react-dom 19.3.1, TanStack Router 1.170 (client SPA, Vite 8), React Aria Components 1.22, Tailwind v4, React Compiler. Research covered roughly 25 primary-source fetches and searches carried out on 2026-11-06. Claims that may change are dated. Claims I could not confirm are marked **[unconfirmed]**.

## 1. What `<ViewTransition>` does, what activates it, its props and callbacks, `addTransitionType`, and when it became stable

### Takeaway
`<ViewTransition>` is stable in React 19.3, announced 9 Sep 2026. It calls `document.startViewTransition` itself. Only Transition-priority updates activate it: `startTransition`, `useDeferredValue`, Suspense reveals, and Activity toggles done inside a Transition. Plain `setState` never does. It picks one of enter, exit, update or share per boundary. Class props (`default`/`enter`/`exit`/`update`/`share`) take `"auto"`, `"none"`, a class name, or a `{[transitionType]: class}` map. Before stabilisation, the canary `className` prop was renamed to `default`.

### Cited Findings
**Status and versioning**
- React 19.3 blog post, dated 2026-09-09: "We're excited to announce that both of these [View Transitions and Fragment Refs] are now stable in React 19.3!" It also says: "We shared it as an experimental API last year, and in 19.3 it's stable and ready to use." — [React 19.3 blog](https://react.dev/blog/2026/09/09/react-19-3)
- The 19.3 changelog items quoted in the post include: "`react-dom`: Fix a `<ViewTransition>` crash in Mobile Safari [#35337]", "Fix a `<ViewTransition>` crash with `SuspenseList` [#35520]", and "`react`: Render Transitions independently instead of entangling them into a single render, so a slow Transition no longer holds up unrelated ones [#37290]". — [React 19.3 blog](https://react.dev/blog/2026/09/09/react-19-3)
- History: the React Labs post of 2025-04-23 introduced `<ViewTransition>` and `addTransitionType` in `react@experimental` and `react@canary`. It said the features had been tested in production but "the final API may still change". — [React Labs: View Transitions, Activity, and more](https://react.dev/blog/2025/04/23/react-labs-view-transitions-activity-and-more)
- React 19.2 (2025-10-01) did not stabilise ViewTransition. Its only mention is a Suspense SSR batching fix that "prepares apps for supporting `<ViewTransition>` for Suspense during SSR". — [React 19.2 blog (via search)](https://react.dev/blog/2025/10/01/react-19-2)
- **Canary rename.** PR #31999, merged 8 Jan 2025, added a `className` prop that set `view-transition-class`. PR #32734 renamed it to `default`, and dev builds warn that the prop "has been renamed to 'default'". — [facebook/react PR #32734](https://github.com/facebook/react/pull/32734/files); [PR #31999](https://github.com/facebook/react/pull/31999). The exact canary in which #32734 landed is **[unconfirmed]**. The stable 19.3 docs document only `default`.
- **Doc inconsistency on a `layout` prop.** The `addTransitionType` reference still lists "`enter`/`exit`/`update`/`layout`/`share`" class props. The `<ViewTransition>` reference lists only `enter`, `exit`, `update`, `share` and `default`, and says resize/reposition caused by a sibling counts as "update". — [addTransitionType ref](https://react.dev/reference/react/addTransitionType); [ViewTransition ref](https://react.dev/reference/react/ViewTransition). Whether `layout` was removed or merged into `update` is **[unconfirmed]**. Treat `update` as the documented prop.
- React Router's docs say React's `<ViewTransition>` "requires React and React DOM 19.3 or later". — [React Router: View Transitions](https://reactrouter.com/how-to/view-transitions)

**Activation**
- "By default, `setState` updates immediately and does not activate `<ViewTransition>`, only updates wrapped in a Transition, `<Suspense>`, or `useDeferredValue` activate ViewTransition." — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- From the 19.3 post: "Updates outside of a Transition don't trigger animations, as those are meant to be urgent and reflected immediately in the UI." — [React 19.3 blog](https://react.dev/blog/2026/09/09/react-19-3)
- `<Activity>`: when a boundary inside becomes visible, enter runs, and when it is hidden, exit runs. The docs' examples wrap the toggle in `startTransition`. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- Suspense: React waits for data, stylesheets (`<link rel="stylesheet" precedence>`), fonts and visible images (up to 500 ms) before animating. The recommended pattern is `<ViewTransition update="auto" default="none"><Suspense …>`, following the principle "Fallbacks should appear immediately _without animation_" and the advice to avoid animating cached UI. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition); [React 19.3 blog](https://react.dev/blog/2026/09/09/react-19-3)
- React "calls `startViewTransition` itself". The reference also says "if you have something else on the page running a ViewTransition React will interrupt it." — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- React sets `view-transition-name` on the nearest DOM node inside the boundary, and only when that boundary participates. Without `name`, React generates a unique one. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)

**Triggers**
- **enter** fires for "the first component inserted in this Transition". **exit** fires for "the first component deleted". **update** fires on DOM mutations inside the boundary, or when the boundary changes size or position "due to an immediate sibling". A nested boundary takes the mutation instead of its parent. **share** fires when a named boundary is deleted and another with the same name is inserted in the same Transition, and share takes precedence over enter and exit. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- "`<ViewTransition>` only activates exit/enter if it is placed _before_ any DOM nodes". A wrapping `<div>` disables enter and exit. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)

**Props**
- `name` (string or object) is only for shared elements. Class props are `enter`, `exit`, `update`, `share` and `default`. Each takes `"auto"` (the browser cross-fade), `"none"` (disables that trigger), `"<classname>"` (applied as the view-transition class during the animation), or an object `{[type]: value, default: value}`. "If `default` is `"none"` then all other triggers are turned off unless explicitly listed." — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- Type maps: when several types match, their classes are joined. When none match, the `"default"` key is used. If any matching type maps to `"none"`, "that wins and the `ViewTransition` is disabled (it is not assigned a name)". — [addTransitionType ref](https://react.dev/reference/react/addTransitionType)

**Callbacks**
- `onEnter`, `onExit`, `onUpdate` and `onShare` all have the signature `(instance, types) => cleanup`, where `types: string[]`. Only one event fires per boundary per Transition, and `onShare` beats `onEnter`/`onExit`. The callbacks run "after the ready Promise of the `startViewTransition` is resolved". The returned cleanup runs when the transition finishes, which "allows the browser to cancel the animation when the View Transition is interrupted." — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- `ViewTransitionInstance` exposes `old` (`::view-transition-old`), `new` (`::view-transition-new`), `group`, `imagePair`, and `name`. Example: `instance.new.animate([{opacity:0},{opacity:1}],{duration:500})`. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)

**`addTransitionType`**
- Signature: `addTransitionType(type: string): void`, called inside `startTransition`. Types are used in three ways: browser view-transition types (`:root:active-view-transition-type(x)`), class-prop maps, and the `types` argument of the event callbacks. Multiple types accumulate. "Transition Types are reset after each commit", so a Suspense reveal after a `startTransition` does not carry the types. — [addTransitionType ref](https://react.dev/reference/react/addTransitionType)
- "React also adds every Transition Type to the element as a browser view transition type, so you can scope animations in CSS with `:active-view-transition-type(...)`." — [React 19.3 blog](https://react.dev/blog/2026/09/09/react-19-3)

**Lists and shared elements**
- Give each list item its own keyed `<ViewTransition>` to get per-item reorder (update) animations. A wrapper `<div>` between the boundary and the items breaks enter, exit and reorders, and one boundary around the whole list only cross-fades it. Use `<ViewTransition update="none">` to opt out a subtree. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- Shared pairs do not form if either side is outside the viewport; each side then animates as a plain enter or exit. If a Transition unmounts one side and a Suspense fallback shows before the other mounts, there is no share. Keep name constants in a shared module. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- Snapshots are images: the boundary "creates an image that can be moved around, scaled and cross-faded", so inner elements do not animate their own positions unless they have their own boundaries. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)

**Queueing and interruption**
- If a View Transition is running, the next one waits, and updates made meanwhile batch together ("B->D"). A `flushSync` mid-sequence makes React skip that Transition. `useEffect` runs after `finished` resolves, but this is "not a guarantee". — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)

### Inferences
- For the take-home figure, a direct `setState` from `onChange` will never animate, and that is desirable. Animating the number would need `useDeferredValue` or `startTransition`, and every keystroke would then queue and batch view transitions behind the running one. This argues against wrapping keystroke-driven updates in a `<ViewTransition>` (see section 5).
- Section moves (Salary, Commitments, Savings and investments, Your map) map naturally onto `addTransitionType('nav-forward' | 'nav-back')` plus `enter`/`exit` maps. This depends on router navigations being Transitions (see section 4).
- Measure-card expanding to a detail view is a `share` (same `name` on card and detail) as long as both sides are in the viewport.

### Gaps
- Exact canary versions of the `className` to `default` rename and of any `layout` removal: the PR merge status was not fetched.
- Release notes for 19.3.1 specifically (a patch after 2026-09-09) were not found. The full CHANGELOG.md could not be read because GitHub served page chrome only.
- The React reference does not explicitly say what React does when `document.startViewTransition` is missing (see section 3).

## 2. Styling: pseudo-elements, the default cross-fade, custom keyframes, `view-transition-class`, reduced motion, and CSS-variable tokens

### Takeaway
All animation runs as CSS animations on the `::view-transition-*` pseudo-element tree, which sits in a top-level overlay. React's class props map to `view-transition-class`, so selectors such as `::view-transition-new(.slide-in)` are the intended hook. React does not honour reduced motion automatically, so the app needs a `prefers-reduced-motion` rule. Driving durations from `--motion-panel` is plausible, but no fetched source documents it explicitly.

### Cited Findings
- Pseudo tree: `::view-transition` > `::view-transition-group(name)` > `::view-transition-image-pair(name)` > `::view-transition-old(name)` and `::view-transition-new(name)`. "The `::view-transition` sits in an overlay, over everything else on the page." — [Chrome: same-document view transitions](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
- Default behaviour: "By default, the old snapshots animate from `opacity` 1 to 0, and the new snapshots animate from `opacity` 0 to 1, which creates a cross-fade". Size changes get "a smooth scaling animation", and position/transform changes get "a smooth movement animation". — [MDN: Using the View Transition API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using)
- Styles on `::view-transition-group()` are inherited by `old` and `new` "because of the pseudo-element hierarchy and default user-agent styling". Example: `::view-transition-group(root) { animation-duration: 0.5s; }`. The `*` wildcard targets all groups. — [MDN: Using](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using)
- `view-transition-class` applies one rule to many named elements, e.g. `html::view-transition-group(.card)`. Support: Chrome 125, Edge 125, Firefox 144, Safari 18.2. — [Chrome: same-document](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
- React recommends styling by class, not by raw `view-transition-name`: `::view-transition-old(.slow-fade) { animation-duration: 500ms; }`. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- The Labs post example is `::view-transition-old(*) { animation: 300ms ease-out fade-out; }`. — [React Labs post](https://react.dev/blog/2025/04/23/react-labs-view-transitions-activity-and-more)
- Reduced motion: "React doesn't automatically disable animations for this case." Use `@media (prefers-reduced-motion)`. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- React Router's recommended rule is `@media (prefers-reduced-motion: reduce) { ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; } }`. — [React Router: View Transitions](https://reactrouter.com/how-to/view-transitions)
- Chrome adds a nuance: "a preference for 'reduced motion' doesn't mean the user wants *no motion*". It suggests subtler animation, such as a cross-fade instead of movement. — [Chrome: same-document](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
- Chrome's article uses `var(--bounce)` inside a view-transition animation declaration, which shows that custom properties are usable in these rules. It does not explain inheritance. — [Chrome: same-document](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
- Type-scoped CSS: `:root:active-view-transition-type(my-type) { &::view-transition-…(…) {…} }`. — [addTransitionType ref](https://react.dev/reference/react/addTransitionType)

### Inferences
- The pseudo-elements hang off the document element. Custom properties set on `:root`/`html`, such as Tailwind v4 `@theme` tokens like `--motion-panel: 200ms`, should therefore resolve in `::view-transition-*` rules via `animation-duration: var(--motion-panel); animation-timing-function: var(--ease-standard)`. This is standard CSS inheritance reasoning, not stated in a fetched source. **[unconfirmed; verify in each engine]**
- Tokens scoped to a component element, rather than `:root`, are unlikely to reach the pseudo-elements. Define view-transition motion tokens at `:root`.
- Under reduced motion, prefer replacing slides and scales with a short cross-fade, or `animation: none`, rather than removing the transition logic. `group` animations (the position/size morph) are the motion part to suppress.

### Gaps
- No primary source found that explicitly documents custom-property inheritance into `::view-transition-*` pseudo-elements.
- No source specifies the UA default duration for the cross-fade. The commonly cited 0.25s was not confirmed in the fetched pages.

## 3. Browser support for same-document view transitions (Nov 2026), scoped transitions, unsupported-browser fallback, and Malaysian browser share

### Takeaway
Same-document view transitions are Baseline Newly available as of 14 Oct 2025: Chrome/Edge 111+, Safari/iOS 18.0+, Firefox 144+, Samsung Internet 23+, about 93% global usage per caniuse. Firefox's first implementation lacked view-transition types. Element-scoped (nested or concurrent) transitions shipped in Chrome 147 (stable around spring 2026) and are Chromium-only as far as found. In Malaysia, Chrome (~57–65%) and Safari (~30–37%) dominate mobile, so almost all Petawang users will see transitions.

### Cited Findings
- caniuse (fetched 2026-11-06) lists first support as Chrome 111, Edge 111, Safari 18.0, iOS Safari 18.0, Firefox 144 (143 "disabled by default"), Firefox for Android 159, Samsung Internet 23 and Opera 97. Global usage is 93.17%. — [caniuse: View Transitions](https://caniuse.com/view-transitions)
- web.dev (2025-10-16): same-document view transitions are "available in all three major browser engines, and is Baseline Newly available as of October 14, 2025". Firefox 144 shipped `startViewTransition`, `view-transition-name`, `view-transition-class`, `match-element` and `:active-view-transition`. "The initial implementation of same-document view transitions in Firefox does not include view transition types." — [web.dev Baseline post](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available)
- `view-transition-class` support: Chrome 125, Firefox 144, Safari 18.2. — [Chrome: same-document](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
- Element-scoped view transitions: blog of 2026-03-27, "Chrome 147 introduces element-scoped view transitions", via `Element.startViewTransition()`. They allow concurrent and nested transitions, resolve "layering issues with `position: fixed` content", keep "the rest of the page interactive", and auto-apply `contain: layout` and `view-transition-scope: all` to the scope root. They were tested behind a flag from Chrome 140. — [Chrome blog: element-scoped VTs](https://developer.chrome.com/blog/element-scoped-view-transitions); [Chrome docs](https://developer.chrome.com/docs/css-ui/view-transitions/element-scoped-view-transitions)
- Only one document view transition runs at a time: "Only one view transition is allowed to run at a time." — [Chrome: same-document](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
- Fallback pattern for non-supporting browsers: `if (!document.startViewTransition) { update(); return; }`, which "will still work in non-supporting browsers but without the nice animation." — [MDN: Using](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using)
- A transition is skipped if the page is `hidden` when `startViewTransition` is called. — [MDN: Using](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using)
- Malaysia, StatCounter (via search snippets): for mobile, tablet and console in Jul 2026, Chrome 56.45%, Safari 36.94%, Samsung Internet 1.9%, UC Browser 1.87%, Opera 1.38%, Firefox 0.57%. For mobile only in Jun 2026, Chrome 64.88%, Safari 29.75%, Samsung 1.67%. — [StatCounter MY mobile/tablet/console](https://gs.statcounter.com/browser-market-share/mobile-tablet-console/malaysia); [StatCounter MY mobile](https://gs.statcounter.com/browser-market-share/mobile/malaysia). The figures come from search snippets and vary slightly across URL variants, so treat them as approximate.

### Inferences
- React's DOM bindings feature-detect `startViewTransition` and commit the update without animation when it is absent. This matches the 19.3 post's framing ("using the browser's View Transition API") and React Router's deprecation story. React's own docs do not state it in the fetched text. **[unconfirmed; likely]** UC Browser (~1.5–1.9% in MY) and old iOS (<18) are the main no-animation populations.
- The one-at-a-time rule for document transitions means React's queueing (section 1) is the platform constraint surfacing. React 19.3 does not, per the fetched docs, use element-scoped transitions.
- On Firefox, transition-type CSS (`:active-view-transition-type`) may not apply if types are still unsupported. React's class-prop maps are resolved by React into classes and should still work. **[unconfirmed for Nov 2026 Firefox]**

### Gaps
- Exact Safari release dates were not fetched (Safari 18.0 is believed to be Sept 2024 and 18.2 Dec 2024 **[unconfirmed]**). Whether Firefox has shipped view-transition types by Nov 2026 is unknown. Safari and Firefox status for element-scoped transitions was not found.
- caniuse lists Firefox for Android "159", likely just the tracked current version rather than a first-ship version. **[unconfirmed]**
- No official React statement on whether `<ViewTransition>` uses `Element.startViewTransition` where available.

## 4. TanStack Router: `viewTransition` / `defaultViewTransition`, `startTransition`, and combining with React `<ViewTransition>`

### Takeaway
TanStack Router's `viewTransition`/`defaultViewTransition` options make the router call `document.startViewTransition` itself, outside React's coordination. As of Sep–Nov 2026, TanStack Router navigations do **not** reliably activate React's `<ViewTransition>`. The router commits the final match through a `startTransition`, but reactive reads go through `useSyncExternalStore`, which React schedules at SyncLane. There is no merged fix or official guidance: there are RFCs (#8188, #8345) and a Mixcloud proof of concept. Enabling both mechanisms risks interrupted or double transitions, which React Router explicitly warns about for its own equivalent.

### Cited Findings
- From `router-core/src/router.ts` (main, fetched 2026-11-06): `startViewTransition = (fn) => { … }` resolves `this.shouldViewTransition ?? this.options.defaultViewTransition`. It guards on `typeof document.startViewTransition === 'function'`. The object form with `types` applies only if `CSS.supports('selector(:active-view-transition-type(a))')`. `types` can be an array or a function of `{fromLocation, toLocation, pathChanged, hrefChanged, hashChanged}` returning strings or `false` (false means no transition). It calls `document.startViewTransition({update: fn, types})` or `startViewTransition(fn)`, returns `.updateCallbackDone`, and otherwise falls back to `fn()`. The file contains no `prefers-reduced-motion` check. — [TanStack router.ts](https://raw.githubusercontent.com/TanStack/router/main/packages/router-core/src/router.ts)
- In core, `startTransition` is a class property defaulting to `async (fn) => { fn(); return false }`, overridden by the framework adapter. `invalidate` sets `shouldViewTransition = false`. — [TanStack router.ts](https://raw.githubusercontent.com/TanStack/router/main/packages/router-core/src/router.ts)
- The `startTransition` navigate option is deprecated, with the note "all navigations use transitions under the hood now". — [TanStack commit 811df9c (via search)](https://github.com/TanStack/router/commit/811df9c)
- The `viewTransition` option: when true, "the router will wrap the resulting navigation in a document.startViewTransition() call". When types are unsupported it falls back to a plain transition. — [TanStack docs/kotlin-wrapper mirror (via search)](https://jetbrains.github.io/kotlin-tanstack-router-core/tanstack.router.core/-navigate-option-props/view-transition.html); [TanStack view-transitions example](https://tanstack.com/router/latest/docs/framework/solid/examples/view-transitions)
- **RFC #8188 (2026-08-28, matclayton/Mixcloud):** "Enable React ViewTransition and fix the useSyncExternalStore issue". `Transitioner.tsx` overrides `router.startTransition` with `React.startTransition`. However, `useStore` → `useSyncExternalStore` updates are scheduled at hardcoded `SyncLane` ("2 === SyncLane"), "so the route update is never a transition", and `<ViewTransition>` never fires. In the PoC (opt-in, off by default), `document.startViewTransition` call counts for `router.navigate()` and `<Link>` went from 0 to 1. Maintainer schiller-manuel required fine-grained selectors to keep working. — [TanStack discussion #8188](https://github.com/TanStack/router/discussions/8188)
- **Discussion #8345 (2026-09-10, ryansolid):** the client pipeline writes location first and runs `beforeLoad` and loaders outside React's async flow. "Only the final commit goes through `startTransition`." The `useSyncExternalStore` issue is "a blocker on React side". The author is "explicitly not proposing this pre-Start-stable". No release or timeline. — [TanStack discussion #8345](https://github.com/TanStack/router/discussions/8345)
- **RFC #5670 (2025-10-28, updated Apr/Aug 2026):** proposes element-level router transitions (`transitionComponent`, `defaultViewTransition.mode: "element" | "document"`). It notes React's `<ViewTransition>` around `<Outlet />` as a React-only alternative whose drawback is that it is always on. No maintainer reply. — [TanStack discussion #5670](https://github.com/TanStack/router/discussions/5670)
- **Bug, router-driven transitions:** the router discards the `ViewTransition` object, so skipped transitions (hidden tab, superseded) produce unhandled `AbortError`/`InvalidStateError` rejections. Seen with `@tanstack/react-router@1.170.18` on 2026-07-26, open with PR #7907. Duplicates include #8776, PR #8802 and discussion #7733 ("spamming Sentry"). Merge status as of Nov 2026 is **[unconfirmed]**. — [TanStack issue #7906](https://github.com/TanStack/router/issues/7906); [issue #8776](https://github.com/TanStack/router/issues/8776); [PR #8802](https://github.com/TanStack/router/pull/8802); [discussion #7733](https://github.com/TanStack/router/discussions/7733)
- **Analogous guidance from React Router** (not TanStack): its `viewTransition` options are deprecated in favour of React's `<ViewTransition>`. "React coordinates `document.startViewTransition()` itself; enabling both implementations can interrupt animations." It also says to keep router updates in `React.startTransition` and to wrap the outlet in a persistent, unkeyed `<ViewTransition>` in a layout route. Back/Forward may not animate because React skips sync `popstate` updates. — [React Router: View Transitions](https://reactrouter.com/how-to/view-transitions)
- From React's docs: "React will skip animations from popstate and animations won't run for the back button" (fixed via the Navigation API). Routers must unblock in `useLayoutEffect`, because `useEffect` deadlocks while React waits on a pending navigation. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)

### Inferences
- With TanStack Router 1.170 there are two coherent options. (a) Use the router's `defaultViewTransition`/`viewTransition` with plain CSS `view-transition-name`s, and do not rely on React `<ViewTransition>` for route changes. (b) Avoid the router option and use React `<ViewTransition>` only for in-page Transitions, such as list reorder, card expand via local state in `startTransition`, and Suspense reveals. Mixing the router's option with React boundaries that also activate in the same update risks React interrupting the router's transition, or vice versa.
- Because the four sections are probably sibling routes, section animations via React `<ViewTransition>` would likely need the unmerged TanStack fix. A fallback is to model sections as in-route state, or as `<Activity>` panes switched in `startTransition`, which does activate React boundaries.
- If using the router option, wrap or ignore the unhandled rejection (e.g. a global `unhandledrejection` filter for `AbortError`/`InvalidStateError`) until #7906/#8776 lands.
- Neither path animates Back/Forward by default on the React side. The router's own `document.startViewTransition` path may animate popstate, since it is outside React. **[unconfirmed]**

### Gaps
- No official TanStack documentation or maintainer statement on React `<ViewTransition>` compatibility was found. No release notes after 1.170 confirming a fix were found.
- Whether TanStack's React adapter in 1.170.x already wraps commits in `React.startTransition` by default (RFC #8188 implies `Transitioner.tsx` does) was not verified against the 1.170 source.
- Whether the router's `viewTransition` path respects reduced motion: no check exists in core, so it is presumably left to CSS.

## 5. Interaction with other animation, overlays, interactivity, and typing

### Takeaway
A document view transition overlays the whole page with snapshots. The outgoing state is a static image, and only one document transition runs at a time. React Aria overlays render in portals and animate through their own CSS keyframes or transitions keyed on `data-entering`/`data-exiting`, so a page-level snapshot can capture them mid-animation or cover them. Keep overlay open and close out of Transitions, or give them `default="none"`. Do not trigger view transitions from keystrokes. GSAP or Motion animating the same element as a view-transition snapshot will fight it.

### Cited Findings
- "The snapshot of the old UI state is a static image, so that the user can't interact with it as it animates 'out'". "The snapshot of the new UI state is an interactive DOM region". After `finished`, the new view is "visible and interactive". — [MDN: Using](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using)
- While the update callback is pending, "the page is frozen, so delays here should be kept to a minimum." — [Chrome: same-document](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
- Element-scoped transitions are notable precisely because they keep "the rest of the page interactive" and fix `position: fixed` layering, which implies document-scoped transitions affect both. — [Chrome blog: element-scoped](https://developer.chrome.com/blog/element-scoped-view-transitions)
- React: "View Transitions are meant to be used for UI transitions such as navigation, expanding, opening, or re-ordering. They are not meant to replace all the animations in your app." — [React Labs post](https://react.dev/blog/2025/04/23/react-labs-view-transitions-activity-and-more)
- React: if "something else on the page [is] running a ViewTransition React will interrupt it". A running transition makes subsequent Transitions wait and batch. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- React Aria overlays expose `data-entering`/`data-exiting` for CSS transitions or keyframes. `data-entering` lasts only one frame with CSS transitions. Keyframe animations "are not interruptible". Motion can wrap overlays via `motion.create(Modal)`. — [React Aria styling / Popover / Modal docs (via search)](https://react-aria.adobe.com/styling); [Modal](https://react-spectrum.adobe.com/react-aria/Modal.html)
- No React Aria documentation or issue on View Transition API interaction was found (search on 2026-11-06). — [search results](https://react-spectrum.adobe.com/react-aria/Popover.html)
- An imperative alternative to CSS: animate `instance.new`/`instance.old`/`instance.group` with WAAPI in `onEnter` etc., returning a cleanup that cancels. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)

### Inferences
- **Typing and the take-home figure.** Keep input `onChange` as urgent `setState`, with no Transition, so neither the input nor the figure is ever snapshotted. If the figure is derived via `useDeferredValue` inside a `<ViewTransition>`, every keystroke becomes a view transition. While one runs, the page shows a snapshot overlay over the old state, and further updates queue and batch, causing input lag and visual staleness. Animate the number with a non-VT technique (CSS or a JS tween) instead. Put `update="none"` on any ancestor boundary that would otherwise capture it.
- **React Aria overlays.** They portal to `body`, outside route-level boundaries, but a document transition still snapshots the whole page (the `root` group). An overlay opening or closing during a navigation transition may be frozen in the old snapshot. Do not open overlays inside `startTransition`, and close dialogs before navigating. If an overlay must animate via view transitions, set React Aria's CSS animation to none for that case to avoid double animation. Focus management runs on the live DOM and should be unaffected, though focus rings may appear late. **[unconfirmed; test]**
- **GSAP or Motion on the same element.** A view transition animates a snapshot of the element in the pseudo-element overlay, not the element itself. A concurrent GSAP or Motion tween on the live element produces a snapshot/live mismatch or a jump at `finished`. Choose one owner per element and per interaction, using GSAP or Motion for continuous or scrubbed motion and VTs for discrete state swaps.
- Fixed or sticky headers under a document transition can cross-fade with the page unless they are given their own `view-transition-name` (e.g. a boundary with `default="none"`, or a static name) so they stay put.

### Gaps
- No primary source on React Aria Components plus `startViewTransition`, covering focus restoration, `inert`, and top-layer `<dialog>` interplay.
- No primary source detailing pointer-event behaviour on the `::view-transition` overlay for document transitions, for example whether clicks are swallowed during animation. MDN's "new snapshot is an interactive DOM region" wording is ambiguous.
- No GSAP or Motion official guidance on coexisting with view transitions was fetched. This is out of scope here and may be covered by a sibling researcher.

## 6. Performance and pitfalls: snapshot cost, long lists, fixed/sticky headers, scroll, portal z-index, duplicate names, text artefacts, and accessibility

### Takeaway
The main hard failure is duplicate `view-transition-name`. The browser skips the whole transition, and React dev warns with stack traces. The main soft failures are text-stretch artefacts from the image-pair scaling, per-frame layout when animating group size, and over-use, such as boundaries on every list item of a long list, or Suspense animations for cached UI. React adds no reduced-motion or announcement handling.

### Cited Findings
- "If two rendered elements have the same `view-transition-name` at the same time, `ViewTransition.ready` will reject and the transition will be skipped." — [MDN: Using](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using); [Chrome: same-document](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
- React dev error: "There are two `<ViewTransition name=%s>` components with the same name mounted at the same time." The fix is unique names such as `name={`item-${id}`}`. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- Animating group size "is generally frowned upon in web performance circles as it runs layout per frame". An off-main-thread optimisation "hasn't been implemented yet" (date of article not captured). — [Chrome: same-document](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
- Text artefacts: old and new images are "100% width of the group, and auto height, meaning they keep their aspect ratio". Changing aspect ratio "un-crops" images. Headers need `width: fit-content` or the text visibly shrinks or stretches. — [Chrome: same-document](https://developer.chrome.com/docs/web-platform/view-transitions/same-document)
- Element-scoped transitions fix "layering issues with `position: fixed` content", which confirms fixed content is a known problem for document transitions. — [Chrome blog: element-scoped](https://developer.chrome.com/blog/element-scoped-view-transitions)
- The `::view-transition` overlay "sits above all other page content", including top-layer and portalled content during the animation. — [MDN: Using](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using)
- Shared elements outside the viewport do not pair (they enter or exit instead). There is a known edge case of a deeply nested unmounted boundary animating as an exit. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- `flushSync` mid-sequence skips the Transition's animation. Popstate is skipped. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)
- 19.3 fixed a Mobile Safari crash (#35337), which matters for Petawang's ~30–37% Safari share in MY. — [React 19.3 blog](https://react.dev/blog/2026/09/09/react-19-3)
- Suspense animations "work best when they're used sparingly, and avoided for cached UI that would otherwise appear instantly." — [React 19.3 blog](https://react.dev/blog/2026/09/09/react-19-3)
- Reduced motion is not automatic in React. — [ViewTransition ref](https://react.dev/reference/react/ViewTransition)

### Inferences
- Every named participant is rasterised into a snapshot, so many keyed boundaries in a long list means many snapshots and groups. For the measures list, keep boundaries to visible, reorderable items and keep lists short or virtualised. Off-screen items do not pair anyway.
- Generate shared names from stable IDs (`measure-${id}`), and never render the same card in two places at once, such as a list plus a pinned summary. Otherwise the whole transition, including any concurrent route animation, is silently skipped in production.
- Scroll: document transitions snapshot the viewport. A route change that resets scroll can make shared-element pairs fail because one side is off-screen. Scroll restoration timing with TanStack Router should be tested. **[unconfirmed]**
- Accessibility: view transitions are visual only, with no ARIA semantics. Section changes still need focus moved to the new heading and/or a live-region announcement, which the router or app must do. React Aria's live announcer is independent of VTs. Reduced-motion CSS must cover both the React-driven and any router-driven transitions, because the same pseudo-elements are used.
- React Compiler: no source found indicating any interaction. VT activation depends on update priority, not memoisation. **[unconfirmed]**

### Gaps
- No quantitative benchmarks of snapshot cost (memory or time per participant) were found.
- No source on scroll-position handling for SPA view transitions with TanStack Router's scroll restoration.
- No source on screen-reader behaviour during view transitions (e.g. whether the overlay affects the accessibility tree).
