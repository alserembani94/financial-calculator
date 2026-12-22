# G. e2e: site-wide specs and the map

> Part of the [test suite audit](../test-suite-audit.md), 2026-12-22, at 5bb5726. Written from reading the code. **Checked afterwards:** The five map files with no CI timing were timed afterwards in a full local run; see the main report.

Slice: 16 specs in `e2e/` (a11y, headers, language, site-header, site-menu, site-nav, stress, page-width, two-column-pages, `map-*`), the helpers they use, and `playwright.config.ts`. Repo at 5bb5726. 883 of the suite's 1,330 listed e2e tests, 13,281 spec lines. (The brief says about 1,000 e2e tests; Playwright's `--list` has 1,330.)

**How this was done.** Every line of the 16 specs, the helpers and the config was read. No test was run. Flake history comes from 348 CI logs in the downloaded CI logs. Durations are the latest passing time in the last 60 of those logs for each test whose title still exists. 1,194 of 1,330 tests could be timed; no timing was found for map-drag, map-hold, map-arrange, map-matrix or map-print.

**Not read in full:** the unit test bodies. For overlap with `src/` and `tests/` I worked from test titles, so each pair in the overlap map needs a look at the unit test's body before anything is deleted. Source files were read only where a claim needed them.

## Verdict

**1. Standards: mixed.** The basics are strong: real browser, public behaviour, mostly role locators, a suite-wide CSP check, 723 retrying assertions. Against that: 781 plain `expect(` calls (181 of them `expect(await …)`, one-shot reads of a live page), 42 `waitForTimeout`, 261 `evaluate`, 269 `.locator(`. Some CI flakes come straight from the one-shot reads.

**2. Readable: poor to mixed.** Comments explain why, often very well. But titles are full sentences joining several behaviours (median 134 characters in the list with the file prefix, longest 360), ticket ids such as QA217-1 stand in for reasons, and several tests are 100-line scenarios.

**3. Useful: good.** These tests have caught real defects (long lines on `/ms/salary`, a tight field at 314px). Few are tautologies. The problem is quantity per defect found, not worthless tests. A few can pass without checking what they claim.

**4. Coverage without overlap: poor on overlap, good on breadth.** Menus, drawer, hover timing, language switch, page shells and tile dragging are each proven in unit tests and again in e2e, sometimes twice in e2e. Matrices multiply by values that cannot change the result. The largest gap is engine coverage: Chromium only.

**5. Fragmentation: poor.** Files follow issues, not behaviours. `a11y`, `site-header`, `headers` and `stress` each hold several unrelated suites, while helpers are copied: 9 axe runners, about 10 "wait until at rest" variants, about 9 seed helpers.

## Per file

| File | Tests / lines | Standards | Readable | Useful | Overlap | Split | Note |
|---|---|---|---|---|---|---|---|
| a11y | 166 / 1,706 | Mixed | Mixed | Good | Mixed | Poor | Best checks in the suite (rings, obscured focus, targets), but about 1,117s of test time, a third of all timed e2e |
| headers | 52 / 1,501 | Good | Mixed | Good | Mixed | Poor | Excellent CSP and worker tests; build-output checks repeat unit tests and its own later block |
| language | 40 / 402 | Mixed | Good | Good | Mixed | Good | Holds the most frequent flake; `/` redirect history is worth a browser |
| site-header | 147 / 1,566 | Mixed | Poor | Mixed | Poor | Poor | Navigation marks, menus, hover, details, history and axe in one file |
| site-menu | 105 / 841 | Mixed | Mixed | Mixed | Poor | Mixed | 57,120 resizes in one group; 25 link tests through one code path |
| site-nav | 15 / 812 | Mixed | Mixed | Mixed | Poor | Mixed | Tests the showcase on a dev server; the real header repeats most of it |
| stress | 70 / 1,219 | Mixed | Mixed | Good | Poor | Poor | About a dozen unrelated layout suites; themes doubled where only layout is measured |
| page-width | 20 / 356 | Good | Good | Good | Mixed | Good | Page list comes from the routes with a guard; caught a real defect |
| two-column-pages | 38 / 328 | Mixed | Good | Good | Mixed | Good | Focus kept across the breakpoint is a real browser-only check |
| map-arrange | 16 / 507 | Mixed | Mixed | Good | Mixed | Good | Keyboard arranging largely repeats unit cases |
| map-drag | 32 / 1,076 | Mixed | Poor | Good | Mixed | Mixed | Necessary pointer tests; one is a scenario of about 125 lines |
| map-hold | 37 / 932 | Mixed | Mixed | Good | Good | Good | Right level, but built on real-time windows |
| map-matrix | 8 / 201 | Mixed | Good | Mixed | Poor | Mixed | 64 axe runs that other files mostly cover |
| map-net-worth | 12 / 361 | Mixed | Mixed | Mixed | Poor | Mixed | Hand-writes a record the shared builder already makes |
| map-overview | 118 / 1,202 | Mixed | Mixed | Good | Mixed | Poor | 66 of its tests are one overflow check |
| map-print | 7 / 271 | Good | Good | Good | Good | Good | Only print coverage in the repo |

Helpers: `fixtures.ts` is good (CSP check on every test) but covers only the default `page`. `settle.ts` is a justified workaround with a cost: every key press takes at least four animation frames, and it swallows errors. `map.ts:savedRecord` is the right idea, not used everywhere.

## Findings

### 1. The middle-click test has two failure modes; one is proven, the other cannot be diagnosed with what CI keeps

`language.spec.ts:217-237`. It failed alone in 15 logs, up to 21 Dec. (The commit-level count of 6 fail-then-pass cases is a subset.)

- **Proven, 2 logs** (150241710674, 156431726026): "Expected /ms/salary, Received blank". The test awaits `tab.waitForLoadState()`, then reads `tab.url()` once with a plain `expect`. A new tab starts on `about:blank`, whose load state is already complete, so the read can happen before the navigation.
  *Direction:* a retrying URL assertion on the new tab.
- **Unproven, 13 logs:** `context.waitForEvent("page")` timed out after 5s, although the click reported no error. *Suspected:* the click lands while the header is re-rendering or its fonts are swapping, so press and release hit different nodes and no tab opens; or the page event is just late. The 5s is not chosen for this event; it is inherited from `actionTimeout`. Issue #155 records 30 of 30 local passes, including with a slowed CPU and delayed fonts.
  *Direction:* on timeout, record whether the language was saved. `LanguageSwitch.tsx` saves in `onAuxClick`, so a saved choice means the click arrived and the tab was late or blocked; no saved choice means the click was lost.

The config has `trace: "off"` and `checks.yml` uploads nothing on failure, so evidence from each of these failures was lost. That applies to every flake below. Fixing only the URL read would leave most of the failures.

The saving half is already a unit test (`LanguageSwitch.test.tsx:245`). What remains for a browser is mostly native link behaviour.
**Confidence:** high on the first mode, low on the second. **Tests:** 1.

### 2. Matrices multiply by values that cannot change the result

| Group | Size | Cost found | What adds information | What does not |
|---|---|---|---|---|
| stress breakdown, `stress:206-359` | 5 widths × 2 themes × 2 text sizes × 113 cases, about 2,260 reloads | 298s | Narrow width, 200% text, longest figures | Theme: the file itself says themes change colours, not sizes (`:362`, `:618`). Most of the 102 salaries: layout depends on digit count. Correct figures: independent of width and theme, owned by calculator tests |
| stress `/map` | 8 cells × 95 cases, about 760 reloads | 116s | Text size, 320px | Most cases, for the same digit-count reason. Already one theme, with the reason given |
| site-menu one row, `site-menu:113-174` | 34 pages × 2 saved states × 840 widths = 57,120 resizes | 203s | Every width, for each distinct header | Most pages: it is one header component. Shapes are roughly (Salary or other) × (en or ms) × (saved or not), about 8 |
| a11y keyboard walk per page, `a11y:766` | 13 pages × 2 sizes, forwards and backwards | 306s | One walk per page | Overlaps the walks at `a11y:195` (145s) |
| site-header one row, `site-header:176-189` | 35 pages × 6 widths | 43s | Breakpoint edges | Pages, as above; `:1306-1339` nearly repeats it for 12 pages × 4 widths |
| site-header marks, `:366-443` | 35 tests | 22s | One per kind of mark | The rest; also in unit tests |
| map tile overflow, `map-overview:1113-1146` | 2 languages × 11 sizes × 3 data sets = 66 tests | 32s | 320px, 200%, each column change | Sizes between column changes; repeated by map-matrix, stress and map-arrange |
| map-matrix | 64 axe runs | not timed | Light and dark | Width × text size mostly does not change axe results |
| page-width | 12 widths × 37-47 pages | 60s for 16 of 20 | 839/840, 1159/1160, 1359/1360 | 768, 1280 and 1440, unless a layout changes there |
| two-column-pages | 8 cases × 2 languages | 19s | Both sides of the breakpoint | Language, mostly |

Evidence that cells are redundant: the one real long-line defect (`/ms/salary`, 75.6ch, 21 Dec) was reported by four page-width tests at once.

**Keep as axes:** breakpoint edges; 320px with 200% text in both languages, since Malay words are longer; light and dark for contrast only. The 314px cells exist to imitate CI's text width (`stress:494, 562`) and would be unnecessary if fonts were the same everywhere.
*Direction:* pick boundary cases for each axis and cross two axes only when they interact.
**Confidence:** high for theme and for pages sharing one header, medium for exact cells to drop. **Tests:** about 300.

### 3. One-shot measurements of a page that has not settled

This is the common mechanism behind most other isolated CI failures. Strength of evidence varies and is marked in "Flakiness risks".

- **Fonts not awaited:** `stress:993-1071`, `site-menu:113-174`, `site-header:160`. The same fault on `/commitments` was fixed by awaiting `document.fonts.ready`, with the reason in a comment (`a11y:732-734`).
- **"At rest" that passes too early:** "every animation is not running" is also true in the gap before a transition starts. Commit 7b802fd describes exactly this and `settle.ts` guards against it, but bare copies remain at `a11y:681`, `site-menu:108`, `site-header:1135, 1241, 1351` and `stress:845, 1022, 1104, 1165, 1208`.
- **Exact focus logs:** `site-menu:446-447` and `:565-566` require an exact sequence, so a brief extra focus event fails them even when focus ends in the right place.

*Direction:* one shared "ready to measure" helper (fonts, frames, finite animations), and retrying assertions for geometry.
**Confidence:** high on the pattern, medium on each case. **Tests:** about 150 exposed.

### 4. The same behaviour is tested at two or three levels

Navigation menus are proven in `SiteNav.test.tsx`, again on the showcase in `site-nav.spec.ts`, and again on the real header in `site-header.spec.ts`. The 100ms open and 300ms close delays are checked with fake timers in `SiteNav.test.tsx:529-640` and against the wall clock in e2e, where one check failed on CI (`site-header:1475-1478`, closed after 101ms). Pairs are listed in the overlap map.
*Direction:* unit tests own states, keys, timing and link lists; e2e keeps one journey per component plus what needs layout or real focus.
**Confidence:** medium-high; based on unit test titles. **Tests:** about 200.

### 5. Helpers are copied, and some tests bypass the safety net

- **Nine axe runners:** `a11y:656`, `site-header:1079`, `site-menu:749`, `map-drag:786`, `map-hold:866`, `map-overview:1148`, and in map-arrange, map-matrix and map-net-worth.
- **21 contexts made by hand** with `browser.newContext()`. Pages from these get neither the CSP check nor settled keys, which `fixtures.ts` puts only on its own `page`. For axe the CSP bypass is deliberate and commented.
- **`locator.press`** also skips the settling (`site-menu:834`, `map-drag:612`, `site-nav:146`).
- **Seeds:** `map.ts` calls `savedRecord` the one builder of the record for every spec, yet `map-net-worth` and `headers:1471-1480` write it by hand.
- **Within `headers.spec`,** `one`/`meta` are defined four times (`:784, 839, 879, 923`).

*Direction:* fixtures for axe, for extra contexts and for saved data.
**Confidence:** high. **Tests:** most of the slice, indirectly.

### 6. Files are organised by issue, and some tests are whole scenarios

The describe at `a11y:688` lists eleven issue numbers. Tools-menu axe checks live in both `a11y:1314-1384` and `site-header`. Scenario tests include `map-drag:365-490` (about 30 assertions), `map-hold:250` and `:550`, `site-header:518-585`, `map-overview:581-684` and `site-menu:333-433`. When one fails early, everything after it goes unchecked. The wrangler block of `headers` (`:323`) and all of `site-nav` run in serial mode, so one failure skips the rest; sharing one server is the reason.
*Direction:* split by behaviour (navigation, focus, reflow, contrast, security), and use steps inside journeys that must stay long.
**Confidence:** high. **Tests:** about 40 scenarios.

### 7. Some tests can pass without checking

- `a11y:214-217, 400-401`: `if (await edit.isVisible())` does not wait, so a slow render skips the step.
- `a11y:378-379`: a conditional `expect`.
- `stress:527-537`: `years.count()` is read once; if the control has not rendered, the count is 0 and years are not checked.
- `map-drag:440`: checks only `if (back !== null)`.
- `map-hold:478-482`: accepts either of two messages.
- `headers:473`: take-home only has to exceed RM 6,000.

By contrast, the walks in `a11y` require a minimum number of stops, which is the right guard.
**Confidence:** high that the code allows it; no evidence that it has hidden a defect. **Tests:** about 10.

### 8. Results depend on today's date

Many seeds hard-code December 2026 while the page uses the real clock. Only the tax tests in `map-overview` fix the clock, and three of those calls are not awaited (`:816, 865, 890`). The year change on 1 January 2027 is the first real test of this.
*Direction:* a fixed clock by default for anything with saved, dated data.
**Confidence:** medium; not simulated. **Tests:** unknown, mainly map and stress.

## Does each group need a real browser?

| Group | Needs a browser for | Repeats unit tests for |
|---|---|---|
| a11y | Rings, obscured focus, target size, reflow, sticky header, scrolling, contrast | Change display states (`:454-489`) |
| headers | Real worker responses, CSP enforcement in the page | Shells, sitemap, robots, icons, cards |
| language | `/` redirect and history, whole-page loads, no-JavaScript page | Choice saved, twin address, labels |
| site-header | One-row fit, panel geometry, Back and `#edit` history | Marks, menu keys, hover delays, Add/Edit details |
| site-menu | Fit at each width, focus on closing, drawer over the page | Link lists, marks, close paths |
| site-nav | Hover path across the gap, animation, focus into a popover | Keys, typing, timing |
| stress, page-width, two-column | All of it is layout | Figures compared with the calculator |
| map-arrange | Focus and order on a real grid, overflow | Most keyboard moves and announcements |
| map-drag, map-hold | Pointer, touch, scroll anchoring, hold against swipe | Order after a drop, saving, undo |
| map-matrix, map-net-worth, map-overview | Overflow, columns, tab order as seen, contrast | Tile content, amounts, states |
| map-print | All of it | Nothing found |

## Counts

Counted with a script that handles calls split over lines. "Retrying" is `await expect(`; "plain" is any other `expect(`, and "one-shot" is the part of those written `expect(await …)`. Plain includes legitimate checks on values already collected. "Loops" counts `for (const` in the file, both those that generate tests and those inside a test.

| File | waitForTimeout | evaluate | .locator( | getByRole | Retrying | Plain | One-shot | expect.poll | Loops | newContext |
|---|---|---|---|---|---|---|---|---|---|---|
| a11y | 4 | 25 | 31 | 64 | 38 | 84 | 38 | 6 | 56 | 9 |
| headers | 0 | 9 | 3 | 33 | 41 | 261 | 10 | 0 | 44 | 2 |
| language | 0 | 11 | 20 | 14 | 49 | 27 | 9 | 0 | 5 | 1 |
| site-header | 5 | 20 | 16 | 108 | 175 | 73 | 31 | 2 | 38 | 1 |
| site-menu | 1 | 20 | 17 | 38 | 67 | 29 | 10 | 0 | 13 | 1 |
| site-nav | 8 | 18 | 4 | 51 | 79 | 43 | 5 | 1 | 6 | 1 |
| stress | 0 | 37 | 18 | 24 | 24 | 21 | 1 | 0 | 62 | 0 |
| page-width | 0 | 4 | 1 | 3 | 4 | 11 | 0 | 0 | 23 | 0 |
| two-column-pages | 0 | 11 | 10 | 3 | 7 | 26 | 11 | 2 | 6 | 0 |
| map-arrange | 1 | 11 | 34 | 31 | 39 | 24 | 6 | 1 | 13 | 1 |
| map-drag | 11 | 33 | 26 | 3 | 89 | 56 | 20 | 5 | 11 | 1 |
| map-hold | 12 | 28 | 15 | 3 | 58 | 45 | 24 | 0 | 10 | 1 |
| map-matrix | 0 | 3 | 4 | 3 | 2 | 1 | 0 | 0 | 7 | 1 |
| map-net-worth | 0 | 5 | 9 | 3 | 11 | 9 | 3 | 0 | 10 | 1 |
| map-overview | 0 | 20 | 49 | 8 | 35 | 62 | 8 | 0 | 37 | 1 |
| map-print | 0 | 6 | 12 | 1 | 5 | 9 | 5 | 0 | 5 | 0 |
| **Total** | **42** | **261** | **269** | **390** | **723** | **781** | **181** | **17** | **346** | **21** |

`map-hold:171-189` also has raw timers (a 700ms hold and 16ms steps). Many fixed waits prove that nothing happens (no menu opens, no page moves), which auto-waiting cannot express; those are defensible, though a controlled clock would be firmer.

**Time.** The timed tests add up to 3,447s of test time, 2,400s of it in this slice (without the five map files that could not be timed). Largest: a11y 1,117s, stress 474s, site-menu 311s, site-header 205s. The three groups at `a11y:766`, `stress:210` and `site-menu:118` take 807s, about 23% of all timed e2e. These are sums over tests; CI spreads them over 3 shards with 2 workers each.

## Overlap map

Unit side taken from titles; confirm bodies before removing anything.

| Behaviour | Unit | e2e | Owner |
|---|---|---|---|
| Which page is marked | `SiteHeader.test.tsx:98-400, 787-1000` | `site-header:366-443` | Unit; keep 2 or 3 in e2e |
| More and Tools by keyboard | `SiteHeader.test.tsx:212, 898, 1018`; `SiteNav.test.tsx:165-201, 342, 788, 854` | `site-header:458-616, 696-736, 1384-1435`; `site-nav:110-286` | Unit; one e2e journey on the real header |
| Hover delays | `SiteNav.test.tsx:529-640` | `site-nav:318-509`; `site-header:821-860, 1170-1216, 1437-1492` | Unit for time; e2e for the pointer path |
| Add/Edit details | `SiteHeader.test.tsx:457-601` | `site-header:896-1052` | Unit; e2e keeps history at `:956` |
| Drawer content, marks, closing | `SiteMenu.test.tsx:78-409`; `Drawer.test.tsx:50-203` | `site-menu:333-747`; `site-nav:638-755` | Unit; one e2e journey |
| Following drawer links | same | `site-menu:495-576` (25 tests) | e2e, about 3 |
| Change display | `DisplaySettings` tests; `SiteHeader.test.tsx:601-651` | `a11y:454-489`; `site-header:1054-1077`; `site-menu:662` | Unit; one e2e |
| Language switch saves | `LanguageSwitch.test.tsx:127-256` | `language:143-313`; `site-menu:631` | Unit; e2e for the page load |
| `/` picks the language | `tests/seo-shells.test.ts:1408-1534` | `language:45-119` | e2e for history, unit for cases |
| Focus on headings and sections | `useHeadingFocus` tests | `site-header:1535`; `site-menu:825` | One e2e |
| Shells, sitemap, robots | `tests/seo-shells.test.ts:184-258, 373-447, 1482-1534, 1611` | `headers:102-261`, then again through the worker at `headers:781-953` | Unit for content; worker for delivery |
| Icons, cards, header rules | `icons.test.ts:72-109, 294`; `og-cards.test.ts:138`; `headers.test.ts:64-96` | `headers.spec.ts` | Unit; worker for real responses |
| Arranging by keyboard | `arrange-cases.tsx:221-597, 777` | `map-arrange` | Unit; e2e for focus and overflow |
| Dragging: order, saving, undo | `drag-cases.tsx:279-588, 706, 906, 1084, 1231-1463` | `map-drag`, `map-hold` | Unit for results; e2e for gestures |
| Net worth tile | `net-worth-cases.tsx:242, 341, 364` | `map-net-worth` and `map-overview:420-472` | Unit; one e2e file |
| Retirement tile | `retire-cases.tsx:190, 245, 458, 514` | `map-overview:581, 750` | Unit; e2e for layout |
| Tax tile | `tax-cases.tsx:223, 606-625` | `map-overview:809-880` | Unit |
| Header fits one row | none (layout) | `site-menu:113-174`, `site-header:176-189, 1306-1339`, `language:323-401`, `a11y:494-520` | One e2e suite |
| Tiles do not overflow | none (layout) | `map-overview:1113-1146` and `:521, 679, 746, 938`; map-matrix; map-arrange; stress | One e2e suite |
| axe on the map | none | map-matrix (64 runs), map-overview (24), map-arrange (8), map-net-worth (8), `a11y` map states | One per state × theme |
| axe on header, Tools, drawer | none | `site-header:1103`; `site-menu:773-821`; `a11y:688-847, 1062, 1314-1384` | One per surface × theme |

## Gaps

Checked by searching `src`, `tests` and `e2e`.

1. **Safari and Firefox.** `playwright.config.ts` runs Chromium only, though the map's hold-to-drag, sticky headers and text sizing vary by engine. iOS is only imitated in `headers:1451`. Highest-value gap for a site used on phones.
2. **Forced colours in a browser.** `styles.css:218` has a rule for the projection chart, covered by a unit test that compares CSS text (`ProjectionChart.test.tsx:314-329`). No e2e test turns forced colours on, so focus rings and marks in that mode are unchecked.
3. **Print beyond the map.** `styles.css:778` has print rules; only `map-print.spec.ts` emulates print. Salary and Commitments are not checked.
4. **Resizing text or swapping fonts with a wide menu open.** `SiteNav.tsx:458-478` measures the panel's offset on opening and on window resize only. If the button moves for another reason, the offset is stale. No test covers it; it may also be behind the stress flake.
5. **Ctrl- or Cmd-click on the language switch.** `LanguageSwitch.tsx` handles a plain click and a middle click; no e2e test covers a modified click on it.
6. **Two real tabs.** Storage events are simulated in unit tests; no e2e test in this slice opens the map in two tabs.

## Keep

- **`headers.spec` worker and CSP tests.** The expected policy is written by hand (`:39-63`), so it does not echo the code; they run the real worker, and check style hashes (`:1450-1500`) and a stepper under the policy (`:1372`).
- **`fixtures.ts` CSP check** on every test, and `forbidOffsite`, which directly guards the promise that data stays on the device.
- **`a11y` walks:** ring drawn, focus not hidden, 44px targets. No unit test can do this.
- **`a11y:597-632`,** which includes a positive control, so "nothing moved" means something. `map-drag:522` does the same.
- **`page-width`:** derives pages from routes with a guard, and caught a real defect.
- **`two-column-pages`:** focus kept when the layout crosses the breakpoint.
- **`map-drag:678, 883, 934`:** wheel, tremor and scroll anchoring. **`map-hold:366, 696-753`:** swipe against hold, sideways movement.
- **`map-overview:1019-1063`:** Tab order matches the order on screen.
- **`map-print`,** the only print coverage.
- **`language:45-119`:** history after `/` redirects, and the page without JavaScript.
- **`site-header:956`:** Back and Forward around `#edit`.
- **`stress` at 320px with 200% text,** whose failure messages give the measured values.

## Flakiness risks

**Seen on CI**

| Where | What happened | Mechanism | Status |
|---|---|---|---|
| `language:217-237` | 2 logs: blank URL | URL read once on `about:blank` | Proven |
| `language:217-237` | 13 logs: no new tab in 5s | Lost click or late event | Suspected |
| `site-nav` NavMenu and Drawer | 55 failure entries, 10-11 Dec; none after 11 Dec 12:08 | A debug run showed the dev server's page re-rendering about 2s after load and dropping focus | Cause documented in `site-nav:17-23`. Neither fix is shown to work alone: branches with only the "DOM still for 300ms" wait still failed at 12:00-12:03. Failures stopped once PR 266 combined it with `settle.ts` |
| `stress:993-1071`, 2320px at 200% | Panel 6.4px off, limit 2 | The offset is stored on opening (`SiteNav.tsx:458-478`) and the test does not await fonts, so a late font swap would move the button | Strongly suspected |
| `site-menu:446-447` | Extra focus entry after Escape | Bare "at rest" check passes early, then the log is cleared too soon | Strongly suspected |
| `site-menu:565-566` | Focus log had 3 entries, not 2 | Focus touched Menu before the heading; exact sequence required | Seen; cause of the bounce unproven |
| `site-menu:113-174` | `/ms/eis` wrapped at 360-366px only | Fallback font measured | Suspected |
| `site-header:160` | Edit 52px off at 1160px | Fonts not awaited | Suspected |
| `site-header:1475-1478` | Tools closed after 101ms, not 300 | Earlier timer, or a panel already closing was matched | Suspected |
| `site-header:464-468` | First Tab landed on the body | Page not ready; patched with `networkidle` | Patched, cause not proven |
| `a11y:359-366` | 84px off after a smooth scroll | The poll can pass before scrolling begins | Suspected |

**Not seen failing, but exposed**

- `map-hold:392`: waits 420ms, then must move before the 500ms hold, leaving about 80ms on a busy runner. `:681-684` has a similar window for a second finger.
- `map-drag:989`, `map-hold:438, 444, 735, 852`: auto-scroll must cover a distance in a fixed time, which depends on frame rate.
- `site-header:890-892, 1522-1527`, `site-nav:588-623, 691-714`: sample a set number of frames and need one mid-fade; dropped frames can miss it.
- `map-drag:206-211`, `map-hold:236-243`: await every animation's end, which never comes for an endless one. `map-matrix` filters those out.
- `a11y:556-562`: checks for silence right after typing, racing the announcement delay.
- `headers` and `site-nav` use fixed port offsets (+100, +300), so two runs on one machine with the same base port collide.
- No retries are configured. That is honest and worth keeping, but only with a trace kept on failure.
