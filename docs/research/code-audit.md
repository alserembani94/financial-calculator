# Code audit: frontend, React, security, readability, complexity, reuse

Checked twice on 2026-12-22 (Malaysia time): first on `main` at `5bb5726`, just after the Your map overview landed, then again with React's Strict Mode on. Turning it on, and one fault it exposed, are the only app changes, and they come in the same pull request ([What Strict Mode found](#what-strict-mode-found)). Every other finding is research only. The test suites are out of scope; a separate audit covers them.

## Verdict

The code meets industry standard, and is above it on security, type safety and duplication. It isn't uniformly good: four form components are far too complex, one shared script is too heavy for phones, and a crash leaves people on a bare English page with no way back.

| Question | Verdict | Main reason |
|---|---|---|
| Frontend practice | Good, two gaps | Pages load 324 to 393 KB of JavaScript; no crash page of our own |
| React practice | Good | Compiler on and strict, no hook-dependency errors; Strict Mode, now on, exposed one fault, now fixed |
| Security | Strong | Strict policy live, no injection routes found; automated dependency and code scanning are thin |
| Readability | Good, uneven | Clear names and reasons, but 273 comment codes nobody can look up |
| Complexity | Mixed | 60 functions over a complexity of 15; the worst is 122 |
| Reuse and composability | Good, one gap | 0.45% duplicated lines; the forms and saved records don't share a base |

## What to fix, in order

| # | Finding | Impact | Effort |
|---|---|---|---|
| 1 | [Two tabs overwrite each other's saved list](#1-two-tabs-overwrite-each-others-saved-list) (already #351) | High: loses what someone entered | Medium |
| 2 | [A crash shows a bare English page](#2-a-crash-shows-a-bare-english-page) | High when it happens, rare | Small |
| 3 | [One shared script is 669 KB](#3-one-shared-script-is-669-kb) | Medium: slower first load on phones | Medium |
| 4 | [Four forms are too complex to change safely](#4-four-forms-are-too-complex-to-change-safely) | Medium: slows and endangers every form change | Large, one form at a time |
| 5 | [Dependency and code scanning are thin](#5-dependency-and-code-scanning-are-thin) | Medium | Small |
| 6 | [Nothing automatic runs under Strict Mode](#6-nothing-automatic-runs-under-strict-mode) | Low to medium | Small |
| 7 | [Saved records are read and written in different ways](#7-saved-records-are-read-and-written-in-different-ways) | Low to medium | Medium, partly #351 |
| 8 | [Comment codes that lead nowhere](#8-comment-codes-that-lead-nowhere) | Low | Small |
| 9 | [Smaller items](#9-smaller-items) | Low | Small |

## How it was checked

- **Read:** the Worker, headers, workflows, build settings, storage, prefilled-link reader, the calculator tool, and the largest screens, forms and hooks. Not every one of the 309 files was read line by line; the tools below covered all of them.
- **Measured, both times:** 309 app and Worker source files, 58,885 lines, without tests, generated files or the showcase. ESLint 10.17 (complexity, `react-hooks` 7.1, `jsx-a11y`), Biome 2.4.5, jscpd 5.4 (60-token minimum), madge 8, knip 6.57, `tsc`, `bun audit`.
- **Tried for real:** the production build in Chromium, served with the real security policy and Brotli compression, plus read-only checks of the live site, the GitHub settings and the Cloudflare rate limit.
- **Sources:** official documentation. Most documentation sites were blocked from this session, so those pages were read through search extracts limited to the official domain, not opened in full. Sources marked † were read that way. Tool defaults were read in the tools' own source.

Tool warnings are leads, not findings. Six "component defined during render" warnings and the 12 `autoFocus` ones were left out: the first are render props passed to `InlineConfirm` and similar, and the second are on controls the person has just opened.

## Findings

### 1. Two tabs overwrite each other's saved list

**Seen.** With Commitments open in two tabs, adding a loan in the second tab and then one in the first left only the first tab's loan. The second was gone, with no message. Tax relief does the same: a second entry replaced the first, as both tabs gave it the same id.

**Cause.** `keep` in `src/commitments/CommitmentsScreen.tsx` saves the tab's own copy of the whole list, and `saveCommitments` (`src/commitments/storage.ts:282`) writes it without merging. The page doesn't listen for changes from other tabs. Tax relief saves the same way (`saveTax`, `src/tax/storage.ts:486`).

**Standard.** Browsers send a `storage` event to other open pages when saved data changes, so they can stay in step ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event)†).

**Suggested fix.** #351 already describes it: move Commitments onto `listRecord` in `src/site/device-list.ts`, as What you own does. This audit only confirms it's real and puts it first.

### 2. A crash shows a bare English page

**Seen.** With a page's script made to fail, and separately with a calculation made to throw, `/ms/commitments` and `/ms/salary` showed only "Something went wrong!" and a "Show Error" button. No header, no menu, no Malay, no reload, and no way to clear saved details. No real input that causes a crash was found; the failures were forced.

**Cause.** No route sets `errorComponent` and `src/router.tsx` sets no `defaultErrorComponent`, so TanStack Router's built-in component shows (`CatchBoundary.tsx` in the installed package).

**Why it matters here.** If a saved record ever caused the crash, reloading would crash again, and the "Clear saved details" button would be out of reach. It also breaks the rule that every screen ships in both languages.

**Standard.** React says to choose where an error message makes sense, so one failed part doesn't take down the whole page ([React](https://react.dev/reference/react/Component)†). TanStack supports a default and per-route error page ([TanStack Router](https://tanstack.com/router/latest/docs/framework/react/guide/data-loading)†).

**Suggested fix.** One Petawang error page in English and Malay, with the header, Reload, and Clear saved details. It should never print the error text, which could hold a figure.

**Already handled.** A script missing after a new release makes the router reload the page once by itself (`lazyRouteComponent.tsx` in the installed package).

### 3. One shared script is 669 KB

**Measured.** `SiteHeader-*.js` is 669 KB (202 KB compressed), and every measured page loads it. About half ran while each page loaded.

| Page | JavaScript downloaded | Largest content shown |
|---|---|---|
| `/salary` | 324 KB | 3.3 to 3.6 s |
| `/epf` (a reading page) | 342 KB | 3.3 to 3.6 s |
| `/map` | 393 KB | 3.3 to 3.5 s |

These are two lab runs each on a simulated slow phone (1.6 Mbps, 150 ms delay, processor slowed 4 times). They show the direction, not what real visitors get. Layout shift was 0.

**Standard.** Largest content within 2.5 seconds is good, measured at the 75th percentile of real visits ([web.dev](https://web.dev/articles/lcp)†). Code the first view doesn't need belongs in a separate file loaded later ([web.dev](https://web.dev/articles/top-cwv)†).

**Cause.** React Aria is the biggest part and is needed. The rest comes along through imports from the header:

- `#/design-system` is one index for everything, so the header's file also holds the projection chart and the tiles.
- `#/breakdown` brings the SOCSO table (30 KB).
- `#/seo/pages` brings the savings guide's sources.
- `#/salary/shown` leads to the Tax relief and What you own storage code.

Separately, each `words.ts` imports both languages, so an English page also downloads the Malay text. In the shared What you own script, wording is 40 KB of 71 KB.

**Suggested fix.** First let the header read the page list and the saved salary from small modules that don't import the pages' data. Then split the design-system patterns from the basic components. Load one language per page last, as it touches the most files. Measure after each step.

### 4. Four forms are too complex to change safely

Complexity counts the separate paths through a function. ESLint's own default limit is 20 (its `complexity` rule source). Biome's similar measure defaults to 15 and is off unless turned on ([Biome](https://biomejs.dev/linter/rules/no-excessive-cognitive-complexity)†).

| Component | Where | Complexity | Lines | `useState` calls |
|---|---|---|---|---|
| `OwnForm` | `src/what-you-own/WhatYouOwnScreen.tsx:1717` | 122 | 538 | 22 |
| `CommitmentForm` | `src/commitments/CommitmentsScreen.tsx:1184` | 98 | 442 | 16 |
| `EpfForm` | `src/what-you-own/EpfForm.tsx:245` | 83 | 406 | 18 |
| `ReliefForm` | `src/tax/PaidInYear.tsx:549` | 58 | 307 | 5 |

Across the app, 60 functions score above 15. The next ones are `UnsavedBand` (68), `ArrangedTiles` (52) and `readLink` (47). `readLink` is a flat list of checks and reads well, so the number overstates it. `useTileDrag` is a 570-line hook with a lot of hand-tuned touch behaviour: leave it alone unless it needs a change.

**Why the forms score high.** One component handles every kind. `OwnForm` serves bank accounts, fixed deposits, units, property and SSPN, so each field, error and saved value has its own "is it this kind?" test. Adding a kind means touching all of them.

**Standard.** React suggests a reducer to bring many related state variables and their logic together ([React](https://react.dev/learn/choosing-the-state-structure)†, [React](https://react.dev/learn/escape-hatches)†).

**Suggested fix.** For each form:

1. Move the values, checks and save step into a plain function file with no React in it, tested directly.
2. Give each group of kinds its own small field component, as `ClassBField` and `OwnRateField` already are.
3. Keep the outer form to layout, focus and Save.

Start with `OwnForm`. Do it when a form next needs a change, not as one large rewrite. Turning on Biome's rule at a high limit would stop the numbers growing meanwhile.

**Large files.** 13 files are over 800 lines. `WhatYouOwnScreen.tsx` (2,292) and `CommitmentsScreen.tsx` (1,828) each hold a page, a picker and a form, which could be separate files with no change in behaviour.

### 5. Dependency and code scanning are thin

- `.github/dependabot.yml` watches GitHub Actions only. The app's own packages get no update pull requests, though Dependabot supports Bun ([GitHub](https://github.blog/changelog/2025-02-13-dependabot-version-updates-now-support-the-bun-package-manager-ga/)†).
- `bun audit` runs only on a push. A weakness published in a quiet week isn't noticed until the next push. Today it finds none in 451 packages.
- CodeQL code scanning isn't set up. It's available for public repositories, which this is ([GitHub](https://docs.github.com/en/code-security/code-scanning/enabling-code-scanning/configuring-default-setup-for-code-scanning)†).
- Private vulnerability reporting is off and there's no `SECURITY.md`, so someone who finds a hole has no stated private route.

**Suggested fix.** Add Bun to Dependabot monthly, grouped into one pull request; add a weekly `bun audit`; switch on CodeQL's default setup and private reporting in the repository settings. Whether Dependabot now sends *security* updates for Bun wasn't confirmed, so keep `bun audit` either way.

### 6. Nothing automatic runs under Strict Mode

Strict Mode works only in development, and the end-to-end tests run the production build. The unit tests render without it unless told to. So a new fault of the kind described in [What Strict Mode found](#what-strict-mode-found) shows only if someone notices it while developing.

**Suggested fix.** Set `reactStrictMode: true` in `src/design-system/test/setup.ts`. All but one of the existing tests already pass that way. The exception, in `ProjectionChart.test.tsx`, counts how many times a size watcher is created and needs to allow for the second mount. This is a test change, so it belongs with the test audit.

### 7. Saved records are read and written in different ways

`listRecord` in `src/site/device-list.ts` is the best version: it keeps entries it can't read, never overwrites a newer version's data and copes with full storage. Only What you own uses it. Salary, Commitments, Tax relief, the Simulator and the tile layout each have their own reading, saving or fallback code; the "does storage work?" check alone exists four times.

**Suggested fix.** After #351, take the small shared parts (storage check, this-tab copy, safe JSON read) into one module. The records themselves differ enough that a single design for all of them would be forced.

### 8. Comment codes that lead nowhere

22% of the source lines are comments, and most explain a reason, which is their best use. But they cite 399 different review codes such as `CR307-14` or `QA425-3`, and 273 of those appear nowhere in the repository's documentation. The reviews are in project files that a new reader can't open.

**Suggested fix.** Don't clean them all up. In new comments, keep the reason and cite the issue number (`#307`), which anyone can open.

### 9. Smaller items

- **README.** `README.md` is still TanStack's starter text and describes demo pages that don't exist. It should say what Petawang is, how to run it, and point to `CONTEXT.md`, `docs/adr/` and `docs/brand.md`.
- **A React rule the linter misses.** `useTileDrag.ts:681` calls an Effect Event from a long-press callback. React allows them only inside Effects ([React](https://react.dev/reference/react/useEffectEvent)†). Biome passes it; React's own ESLint plugin catches it. No fault was seen.
- **Undeclared package.** `useTileDrag.ts:30` imports `react-aria`, which isn't in `package.json`. It works only because another package brings it.
- **State set in effects.** `SalaryScreen.tsx:132`, `useSalary.ts:221` and `TaxReliefScreen.tsx:163` set state inside an effect, which causes an extra render. Low priority: each follows a save or a focus change.
- **Unchecked list lookups.** TypeScript's `noUncheckedIndexedAccess` is off. Turning it on reports 239 places outside the tests, 30 of them in `ProjectionChart.tsx`. Worth doing for the calculation folders first, if at all.
- **Unused exports.** knip lists many exports used only inside their own file. Harmless; tidy them when passing.

## What Strict Mode found

Strict Mode renders components and runs effects an extra time in development, to expose code that isn't safe to repeat. It changes nothing in production ([React](https://react.dev/reference/react/StrictMode)†). `src/main.tsx` now wraps the whole app in it.

| Check | Result |
|---|---|
| All 3,887 component tests, run under Strict Mode | 3 failed: 2 from one real fault, 1 from the test itself. The other 4 not passing are skipped as usual |
| 18 pages in both languages, in development: new visitor, saved details, prefilled link, and both (72 cases) | Same text, saved data, address, title and focus with Strict Mode on and off; no page errors or React warnings with it on |

**The fault, now fixed.** `ResultFigure`, the large take-home figure, marked an amount as heard by screen readers before announcing it. If its effect ran again in the 0.6 seconds between, the announcement was dropped. Strict Mode always causes that, but production could too: if the figure's label changed just after its amount, a screen reader never heard the new amount. Now it's marked as heard only when it's announced. Two new tests failed before the fix and pass after it.

**The test, left as it is.** The chart's size watcher is created twice under Strict Mode and the first is properly closed, so the app is right. See finding 6.

**The link reader is safe.** `useLinkArrival` (`src/prefill/useLinkArrival.ts`) deliberately writes to the browser's storage while rendering, though React expects rendering to have no side effects ([React](https://react.dev/learn/keeping-components-pure)†). Its comment says the write is safe to repeat. The prefilled-link cases above bear that out: rendering twice left the same data as rendering once.

## What's already right

**Security**

- The live policy starts from `default-src 'none'` and allows only the site's own scripts, with no inline scripts and no framing. OWASP recommends a strict policy and `frame-ancestors 'none'` ([CSP](https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html)†, [clickjacking](https://cheatsheetseries.owasp.org/cheatsheets/Clickjacking_Defense_Cheat_Sheet.html)†). HTTPS is forced, and the live headers match the repository.
- No `dangerouslySetInnerHTML`, `eval` or outgoing request with user data was found in the app. Article HTML and the structured data are escaped at build.
- Prefilled links are checked key by key against fixed lists and limits, are capped in length, and never replace saved details without the person pressing Save.
- Everything read from the browser's storage is checked again before use.
- The calculator tool accepts POST only, refuses browser origins, limits the request to 8 KB, checks every input and never repeats a value in an error. The Model Context Protocol asks servers to check the origin and inputs, and to limit the rate ([transport](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)†, [tools](https://modelcontextprotocol.io/specification/draft/server/tools)†). **The Cloudflare limit is live**: 100 requests per 10 seconds per address on `/mcp`. #241 still shows that step unticked.
- GitHub Actions are pinned to exact commits with read-only tokens, `main` needs both checks to pass, and secret scanning with push protection is on.

**One accepted risk.** OWASP advises against keeping sensitive information in local storage, because anyone using the device, or any script that gets in, can read it ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)†). Petawang keeps salary there by decision (ADR-0002). The strict policy and Clear saved details are the right protections, and moving it to a server would be worse for privacy.

**React and frontend**

- The React Compiler fails the build on anything it can't compile. React's lint rules report no missing effect dependencies.
- React Aria provides keyboard, focus and screen-reader behaviour instead of hand-made versions.
- TypeScript is strict, with no `any` in hand-written app code, and types, lint and build are clean.
- Each route is its own script, and GSAP loads only when needed.

**Structure and reuse**

- 0.45% of lines are duplicated (16 small matches in 59,228 lines). The clearest repeats are between the Commitments and What you own screens.
- There are no circular imports at runtime. madge lists 26, all through type-only imports.
- Calculations are plain functions apart from the screens, which is why the page and the calculator tool share one.
- Decisions, terms and wording rules are written down in `docs/adr/`, `CONTEXT.md` and `docs/brand.md`.

## Not covered

- The test suites, and accessibility beyond static checks. #19 tracks the VoiceOver and TalkBack check.
- Whether the statutory figures are right. That needs its own check against the published rules.
- Real visitors' speed: Petawang has no analytics, by decision. Chrome's public data may have some once traffic is high enough.
- A penetration test. This was a code and configuration review.
