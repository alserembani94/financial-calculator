# F. Feature e2e specs (15 spec files, 10 helpers, playwright.config.ts)

> Part of the [test suite audit](../test-suite-audit.md), 2026-12-22, at 5bb5726. Written from reading the code. **Checked afterwards:** The React Aria fallback in finding 2 exists in the installed version (`usePress`, an 80 ms timer that calls `click()` without modifier keys), but it is still not shown to be the cause of #492.

Scope: 205 `test()` blocks that expand to **447 tests** (of 1,330 listed in Playwright's `--list`), about 13,000 lines. All of it was read in full. Unit tests under `src/` were **not** read in full: their test names were listed, and the bodies quoted in the overlap map marked † were opened. CI evidence comes from 348 job logs in the downloaded CI logs. Nothing was run.

Labels: **Proven** = shown by a log or by code. **Suspected** = a mechanism the code allows, not observed.

## Verdict

**Standards: Mixed.** Strong on user-facing locators (about 1,200 `getBy*` against 319 `locator(`), typed-out expected words, hand-worked figures, seeded storage, an automatic CSP check and network checks. Weaker on three points: about 265 `expect(await …)` assertions that read once and don't retry, up to 195-line tests, and a CI setup with no retry, no trace and no uploaded artifact, so a rare failure leaves nothing to diagnose.

**Readable: Poor to Mixed.** Inside a test the steps and comments are clear. The files are hard to use: `what-you-own.spec.ts` is 3,374 lines and `commitments.spec.ts` 2,786, organised by ticket number, with titles of 100 to 250 characters that list several behaviours.

**Useful: Good.** Most layout, focus, two-tab and privacy tests catch things happy-dom cannot. The form journeys are the least useful part, because the same screen behaviour is already tested in Vitest.

**Coverage without overlap: Mixed.** Roughly 150 of 447 tests are data-entry journeys whose figures, errors and storage shape a unit test already proves. Column layout is checked both per feature and in `two-column-pages.spec.ts`. Gaps are few (see Gaps).

**Fragmentation: Poor.** Files are too big and single tests cover 5 to 10 behaviours, while the same scaffolding (axe run, seeders, `fixClock`, overflow check) is copied across files.

## Per file

"Lines" is the whole file. Tests are counted after EN/MS and width expansion.

| File | tests/lines | standards | readable | useful | overlap | split | Note |
|---|---|---|---|---|---|---|---|
| commitments | 107/2786 | Mixed | Poor | Good | Mixed | Poor | Holds the open flake #492; 30 overflow and 16 axe tests, grouped by ticket |
| commitments-elsewhere | 16/340 | Mixed | Good | Mixed | Poor | Good | `Elsewhere.test.tsx` compares the same figures over more cases |
| what-you-own | 81/3374 | Mixed | Poor | Good | Mixed | Poor | Excellent two-tab tests; four near-identical seeders; a 195-line test |
| tax-relief | 59/2237 | Mixed | Mixed | Good | Poor | Poor | 30 of 59 are form journeys also in `src/tax/test/*-cases.tsx` |
| tax-walkthrough | 30/729 | Mixed | Mixed | Good | Good | Mixed | Up to 336 states in one test; wall-clock and frame-sampling checks |
| simulator | 22/614 | Mixed | Mixed | Good | Mixed | Mixed | Conditional assertions; one menu flake |
| prefill | 42/818 | Good | Good | Good | Mixed | Mixed | Best privacy tests in the slice |
| pick-list | 18/98 | Good | Good | Good | Good | Good | Small, one job |
| projection-chart | 3/143 | Mixed | Good | Good | Good | Good | Own Vite dev server; 100 ms sleeps to catch mid-motion |
| salary-columns | 12/265 | Good | Good | Good | Good | Good | Accessibility-tree check is worth keeping |
| education | 24/668 | Mixed | Mixed | Mixed | Poor | Mixed | Guide source lists are repeated from unit tests |
| articles | 17/216 | Good | Good | Good | Mixed | Good | Some tests never open a browser |
| article-layout | 7/177 | Good | Good | Good | Good | Good | Header-shift test is a real browser-only check |
| about | 3/104 | Good | Good | Mixed | Mixed | Good | One of three only reads `dist/` |
| address | 6/249 | Mixed | Good | Good | Good | Mixed | "Every page" covers 12 slugs, and misses 5 page families |
| helpers + config | -/- | Mixed | Good | Good | - | Mixed | Good shared pieces that the big specs often bypass |

## Counts

| File | waitForTimeout | evaluate(All) | locator( | getBy* | `expect(await` | one-shot reads* | expect.poll |
|---|---|---|---|---|---|---|---|
| commitments | 1 | 54 | 92 | 324 | 54 | 39 | 6 |
| commitments-elsewhere | 0 | 6 | 15 | 6 | 1 | 5 | 0 |
| what-you-own | 0 | 33 | 42 | 414 | 74 | 35 | 4 |
| tax-relief | 0 | 17 | 57 | 200 | 43 | 19 | 10 |
| tax-walkthrough | 2 | 15 | 6 | 68 | 15 | 2 | 2 |
| simulator | 0 | 22 | 20 | 49 | 17 | 9 | 4 |
| prefill | 0 | 23 | 27 | 35 | 25 | 1 | 0 |
| pick-list | 0 | 1 | 2 | 8 | 2 | 0 | 0 |
| projection-chart | 2 | 3 | 1 | 2 | 2 | 0 | 0 |
| salary-columns | 0 | 9 | 6 | 8 | 8 | 7 | 1 |
| education | 1 | 19 | 35 | 43 | 14 | 4 | 2 |
| articles | 0 | 0 | 4 | 16 | 1 | 0 | 0 |
| article-layout | 0 | 6 | 4 | 8 | 1 | 0 | 0 |
| about | 0 | 2 | 2 | 4 | 1 | 0 | 0 |
| address | 0 | 8 | 6 | 17 | 7 | 2 | 0 |
| **Total** | **6** | **218** | **319** | **1202** | **265** | **123** | **29** |

\* `count()`, `isVisible()`, `textContent()`, `innerText()`, `getAttribute()`, `boundingBox()`. Helpers add 9 evaluates. Most `evaluate` calls measure geometry or read storage, which is legitimate. Counts are grep counts, so approximate.

The six fixed sleeps: commitments:2782, education:228, projection-chart:131 and :139, tax-walkthrough:622 and :624. There are about 150 loops over language, path or width. Most sit outside `test()`, which is good. Loops inside one test are in finding 6.

## Needs a real browser, or repeats a unit test?

Expanded tests, sorted by title and content; treat as ±10.

| Group | Tests | Real browser? |
|---|---|---|
| Overflow at 200% text, stacking, amount wrapping | ~96 | **Yes.** happy-dom has no layout |
| axe in light and dark | ~46 | **Partly.** Only colour contrast and rendered visibility need it; roles and names are also checked with `vitest-axe` in unit tests |
| Position, sticky, focus movement, motion, two tabs, new tab, history, CSP, network, breakpoint crossing | ~135 | **Yes** |
| Reads `dist/` without opening a page: about:68, articles:21, :101, :190 | ~5 | **No browser**, but needs the build |
| Data-entry journeys: figures, errors, storage shape, kept on reload | ~150 | **Mostly no.** One journey per screen proves real typing, sheets and reload; the figures, wording and record shape repeat unit tests |

Journey blocks in the last row: commitments 135, 204, 251, 446, 566, 944, 1053, 1386, 1511, 1734, 1826, 2640; all of commitments-elsewhere except 226 and 301; what-you-own 429, 599, 1125, 1375, 1763, 1845, 1882, 2046, 2179, 2474, 2527, 2771, 3048, 3210, 3299, 3334; tax-relief 138, 187, 204, 247, 380, 485, 700, 794, 1081, 1332, 1586, 1665, 1766, 1826, 2168; simulator 351, 512, 573; prefill 95, 151, 164, 179, 363, 561, 598, 768, 792; education 66, 92, 144, 278, 357, 449, 531, 616.

Some of these also exercise real keyboard focus (204, 485, 599, 3334), so they are candidates to trim, not to delete blindly.

## Findings

### 1. A CI failure leaves no evidence, and one flake fails the whole shard
- **What:** `playwright.config.ts` sets no `retries` and `trace: "off"`, and `.github` has no artifact upload. Playwright writes an `error-context.md` page snapshot on failure; the runner discards it.
- **Evidence:** the simulator log names the file (job 156577166115), and it is gone. #492 has failed 8 times and its cause is still being guessed.
- **Why it matters:** a shard takes about 12 minutes (394 passed in 11.9 min, job 157103419800) and must be rerun whole.
- **Direction:** keep the evidence of failed tests first. Then decide on a retry that *reports* a flake rather than hiding it. Having no retries may be deliberate; the config does not give a reason.
- **Confidence:** high. **Affects:** all e2e tests.

### 2. The Ctrl-click flake (#492) is still open, and the test's own comment gives a disproved cause
- **Proven:** 8 failures in the logs, all a 5 s timeout waiting for the new tab (commitments:2741). Seven were on commits without commit 05a95b8's fix. The eighth, job 157136128043, **had the reduced-motion and `toBeInViewport` fix** and failed the same way.
- **Stale comment:** commitments:2746-2749 still states the scroll as the cause. A correction on the issue already rules it out.
- **In progress:** PR #494 raises the wait to 20 s and logs what the click hit. A longer wait helps only if the tab is slow to open. It cannot help if no tab was requested.
- **Suspected, and not listed on the issue:** React Aria's `usePress` has a fallback. If no native click follows pointer-up within about 80 ms, it calls `target.click()`, which carries **no modifier keys**. On a slow runner that would navigate the same tab and open no new one.
- **How to tell:** at failure, is the page on `/what-you-own` (fallback fired) or still on `/commitments` (click lost)? Finding 1's artifact would answer this. If the fallback is the cause, real users on slow devices can hit it too, so it would be a product bug.
- **Confidence:** high on the facts, low on the mechanism. **Affects:** 1 test.

### 3. About 150 journey tests repeat what the unit tests prove
- **What:** the overlap map lists 24 pairs. The unit suites render the full screen with real storage and `user-event`, in both languages.
- **Evidence:** tax-relief:187 (filing season) against `TaxReliefScreen.test.tsx:358`; simulator:573 (RM 1 trillion) against `page-cases.tsx:417`; what-you-own:3299 against `projection-cases.tsx:767`.
- **Why it matters:** each costs seconds in a browser against milliseconds, doubles for Malay, often doubles again for width, and a wording change breaks both levels.
- **Direction:** keep one real-browser journey per screen, run it in both languages, and leave figures, errors and stored records to unit tests. tax-relief:2019 is already the right model.
- **Weigh:** the EN/MS pairs exist because CLAUDE.md requires both languages together. The unit suites already run the shared cases in both.
- **Confidence:** high that the overlap exists, medium on how many can go. **Affects:** ~150 tests.

### 4. Two spec files are too large and are organised by ticket, not by behaviour
- **What:** each ticket adds the same trio: journey, axe light/dark, 200% overflow, each ×EN/MS or ×width.
- **Evidence:** headers read as changelogs (what-you-own:1-17, tax-relief:1-17, simulator:1-14). Constants are named for tickets (`FORMS_221`, `WORDS_223`, `LINES_226`, `norm330`, `flat331`).
- **Why it matters:** to find where "removing a loan" is tested you must know the ticket. Overflow and axe checks grow per ticket rather than per page state.
- **Direction:** split by behaviour (list and forms, results, layout, accessibility) and keep ticket ids in comments.
- **Confidence:** high. **Affects:** ~247 tests in three files.

### 5. Shared scaffolding is copied, and the copies have drifted
- **axe:** `axeViolations` is defined in commitments:274, commitments-elsewhere:277, what-you-own:274, tax-relief:107, tax-walkthrough:17 and a11y.spec. **The rules differ:** what-you-own:296-298 adds `best-practice` and `label-content-name-mismatch`. The other pages are held to a lower bar with no stated reason.
- **Waiting for rest:** what-you-own:302 and tax-relief:130 have weaker `atRest` copies than commitments:297, which uses `settle.ts`. The weak ones can pass before a transition has started.
- **Seeders:** `seedSalary` is in commitments:414, what-you-own:196 and tax-relief:69, though `map.ts` calls its `savedRecord` the one builder for every spec. what-you-own has four seeders differing by record version (:183, :2157, :2461, :2738).
- **Others:** `fixClock` in four files; `setTextSize` again in article-layout:23; `sideways` again in education:513 and :588; the "same page, no reload" marker rewritten in about, address and education.
- **Confidence:** high. **Affects:** ~200 tests indirectly.

### 6. Very long tests that check many things
- **Evidence:** what-you-own:824-1019 (both languages × about 10 states), :3048-3187; commitments:944-1051, :1386-1509, :1734-1824; tax-relief:380-482, :2019-2146; simulator:195-271; tax-walkthrough:156-259 (7 widths × 2 text sizes × 2 bar sizes × 12 steps = 336 states, 240 s timeout, ×2 languages); address:161 (24 page loads).
- **Why it matters:** the first failure hides the rest, and the title cannot say what broke.
- **Weigh:** many label each assertion with the state, which softens this. A whole-journey test such as tax-relief:2019 is long on purpose and should stay.
- **Direction:** split where states are independent. For sweeps, collect problems and assert once, as `stress.spec.ts` does.
- **Confidence:** high. **Affects:** ~25 tests.

### 7. One-shot reads right after an action
- **What:** 265 `expect(await …)` read once. Many follow a settled wait or measure geometry, where that is fine. The risky ones read text, a box or storage directly after Save or a resize.
- **Proven:** the net worth card test failed once this way ("no net worth card", job 157109906635). It is fixed at what-you-own:1361.
- **Seen, cause unknown:** what-you-own:3048 failed once in English while its Malay twin passed (job 156482404607): the EPF row lacked a line right after Save. It could be a read too early or a real race.
- **Direction:** prefer retrying matchers or `expect.poll` after a state change.
- **Confidence:** high on the pattern, medium on how many are risky.

### 8. Tests that can pass without checking anything
- simulator:233-252 checks focus and scrolling only `if (box.scrolls)`. If the card stops scrolling, the checks are skipped silently.
- commitments:2314 and :2346 loop over `tags.count()` read once; zero tags would pass. Similar loops: commitments:1143-1161, :1974-1996, what-you-own:890, education:504, :579.
- commitments:462 and tax-relief:155 use `?.y ?? 0`, so a missing box becomes 0.
- tax-relief:1621 asserts only that a value is *not* 249000.
- **Counter-example to copy:** what-you-own:856-872 and :1049-1057 prove the checker catches a bad page first.
- **Direction:** assert the expected count or state before looping.
- **Confidence:** high. **Affects:** ~20 tests.

### 9. Column layout is tested in four feature specs and again in `two-column-pages.spec.ts`
- **Evidence:** commitments:482, tax-relief:225, what-you-own:554 and simulator:195 check side-by-side, level and no overflow. two-column-pages:115 and :155 check the same for all four pages in both languages.
- **Difference:** the feature versions also check 1160 px positions, and simulator:195 the inner scroll.
- **Confidence:** high. **Affects:** 8 tests.

### 10. New tabs and contexts miss the shared safety net
- `fixtures.ts` wraps only the fixture page's keyboard, and checks CSP only there. Pages from `newContext()` or `newPage()` get neither: all axe tests, and the two-tab tests at what-you-own:1063, :1203, :1535, prefill:76, :198, tax-relief:171.
- The CSP part is unavoidable for axe, which needs `bypassCSP`. It is avoidable for the two-tab tests, which type with raw keyboard timing.
- **Confidence:** high on the fact, medium on the risk. **Affects:** ~55 tests.

## Overlap map

† = the unit test body was read. The others are matched on the unit test's title.

| e2e | Unit | Owner |
|---|---|---|
| commitments:135 add, edit, remove, reload | `CommitmentsScreen.test.tsx`:297, 754, 864, 938 | Unit; keep one e2e journey |
| commitments:204 picker, Back, focus | same:541 | Both; real keyboard is worth one e2e |
| commitments:251 20th line | same:801 | Unit |
| commitments:944 card, BNPL, insurance, purpose | same:1225†, 1313, 1451, 1477 | Unit |
| commitments:1053 zakat line | same:1527 | Unit |
| commitments:1386 flat rate, loan details | same:1773, 1979 | Unit |
| commitments:1511 errors in closed details | same:2160 | Unit |
| commitments:1734 ended line, Still paying, Remove all | same:2295, 2453, 2588 | Unit |
| commitments:1826 Clear saved details | same:2698 | Unit |
| commitments:2640 offer after a loan | `what-you-own/test/property-cases.tsx`:590, 636 | Unit; scroll into view stays e2e (:2724) |
| commitments:2741 no hand-off held | property-cases:705† (Ctrl, Meta and Shift) | Unit for the hand-off; e2e only for "a tab opens" |
| commitments-elsewhere:133, 182, 203 | `Elsewhere.test.tsx`:162† (more cases, both languages) | Unit; keep one e2e for the links |
| what-you-own:1125 EPF by account | epf-cases:305, 614, 685 | Unit |
| what-you-own:1375, 1763, 1845, 1882 | net-worth-cases:170-312; measures-cases:187, 268, 346, 511 | Unit |
| what-you-own:2474 deposits, year amounts | current-cases:174, 252, 401 | Unit |
| what-you-own:2771, 3299 projections | projection-cases:224, 308, 415, 767†, 789† | Unit |
| what-you-own:3334 typing in EPF accounts | epf-cases:479, 500 | Both; real typing was the bug (#436) |
| tax-relief:138, 187, 204, 247 | `TaxReliefScreen.test.tsx`:317†, 358†, 166, 430 | Unit |
| tax-relief:380 entries | paid-cases:215†, 289, 324, 412, 438 | Unit |
| tax-relief:700, 794 donation, TP1, zakat | answers-cases:266, 386, 471 | Unit |
| tax-relief:1081, 1332, 1766, 1826, 2168 | commitments-cases:275, 336; first-home-cases:175, 241; other-cases:163, 203, 283, 390; own-cases:180, 232, 448 | Unit |
| tax-relief:1586, 1665 and prefill:363, 598 | prefill-cases:205, 242, 316; `CommitmentsScreen.prefill.test.tsx`:414; what-you-own prefill-cases:203 | Unit; prefill:30, 204, 296 stay e2e for history and network |
| simulator:351, 512, 573 | page-cases:841†, 897, 389, 547, 587, 417† | Unit |
| education:144, 278, 357, 449, 531, 616 | `EducationPage.test.tsx`:237; guide page tests (Ccris:202, Interest:303, Savings:462, Reliefs:396) | Unit; keep "loads under the policy" |

e2e against e2e: finding 9; the overflow tests at 314/320 px for Commitments and Tax relief partly repeat stress.spec.ts:809 and :1078. The stress file covers the resting page and these cover open forms, so only the resting-state checks overlap.

## Gaps

Each was grepped for in all e2e specs and unit tests.

1. **The prefilled-link band has no real-browser contrast check.** `src/prefill/UnsavedBand.tsx` appears in e2e only for overflow (prefill:132, :391, :635). No axe run in any spec shows it. Unit axe (what-you-own prefill-cases:148) cannot judge contrast. *Medium.*
2. **"From What you own" on Tax relief has no axe or 200% text test.** `src/tax/FromWhatYouOwn.tsx` is shown only by tax-relief:2168. The shared seed `e2e/tax.ts` holds no What you own items, so a11y and stress never draw it. *Medium.*
3. **"Every page's Malay twin" is not every page.** address:110-127 lists 12 slugs and omits commitments, what-you-own, tax-relief, simulator and articles. Other specs open those in Malay, but do not check that all links stay under `/ms`. A list taken from the page registry would not drift. *Medium.*
4. **Agreement checks and the "what a remove takes" message (#437)** are only in `checks-cases.tsx`. No e2e shows them at 200% text. *Low to medium.*
5. **Cmd-click is never tested in a browser.** The title at commitments:2741 says "Ctrl- or Cmd-", but `ControlOrMeta` on Linux is Ctrl only. Unit property-cases:705 covers Meta for the hand-off. *Low.*
6. **Chromium only.** No WebKit or Firefox run, though sticky, focus and `hidden="until-found"` behaviour vary. *Product decision; low to medium.*

## Keep

- **Privacy:** prefill:30, 204, 296 (link leaves the address and history; nothing is sent or saved).
- **Two tabs:** what-you-own:1063, 1203, 1535.
- **Regressions only a real browser shows:** commitments:1206 (mouse on a Select), 1873 (click on a moving footer), 2233 (crossing 1160 px), 2724 (offer in view).
- **Whole journey by keyboard:** tax-relief:2019.
- **Focus and titles over time:** education:157, address:234 (records wrong titles that a retry would hide).
- **Layout:** pick-list, salary-columns:122 and :232, article-layout:60, tax-walkthrough:439, and what-you-own:1021 with its positive control.
- **Articles without JavaScript:** articles:51.
- **Helpers:** `fixtures.ts` (automatic CSP check), `settle.ts` (documented reason, and the key-loss failures of 10-11 December stop after it), `one-run.ts`.

## Flakiness risks

### Confirmed in CI

| Test | Seen | Mechanism | State |
|---|---|---|---|
| commitments:2741 Ctrl-click (#492) | 8 log occurrences | Unknown. Scroll theory disproved; see finding 2 | **Open** |
| tax-relief:2019 all by keyboard (#335) | 7 jobs, 13 Dec | Proven: the closing list pulled focus back, so Space missed TP1 "Yes" | Fixed by a9143c8; no later failure in the logs |
| simulator:139 from Tools, /ms, 1280 px | once | Proven: failed at line 157, clicking the **Tools menu**. The panel was moving, the click hit the page beneath it, then the item left the DOM. Unrelated to the retirement age or reload | **Open.** Why it closed is unproven; `SiteNav.tsx` opens after 100 ms of hover and closes after 300 ms, so a hover/click race is suspected |
| what-you-own:1455 net worth card (#312) | once | Proven: one-shot box read during the column swap | Fixed at :1361 |
| what-you-own:3048 each form's shape | once | Unknown; see finding 7 | **Open** |
| commitments #221 forms, statement month, "what's left" | 13+ jobs, 10-11 Dec | Keys lost while sheets open or close | Fixed by `settle.ts` |

what-you-own:429 at 1280 px uses the same Tools-menu steps (:440-447) as the simulator test, so it carries the same risk. site-header and site-nav specs already own that menu; these two could open the page directly.

### Suspected

1. **tax-relief:1344-1354 (2 tests)** repeats the #335 pattern. It waits for the list to go, then calls `focus()` on the next control and presses Enter, without first waiting for focus to return. The neighbouring test at :1097-1108 does wait.
2. **Sleeps used to catch motion:** tax-walkthrough:620-625 sleeps 400 + 250 ms, then expects an animation still running; projection-chart:131 and :139 sleep 100 ms to land mid-slide. A slow runner overshoots.
3. **Wall-clock limits:** tax-walkthrough:348-359 requires a step within 1,500 ms; :565-597 samples 45 frames.
4. **Sleeps for "nothing happens":** commitments:2782, education:228. These cannot flake red, but on a slow runner can pass before the bug would show.
5. **Smooth scroll with a click:** what-you-own:2199 clicks the offer link with full motion, and so do the Close clicks at commitments:2657, :2666 and :2780.
6. **Weak `atRest` copies:** what-you-own:302, tax-relief:130.
7. **projection-chart** starts its own Vite dev server on port + 200 and shares `node_modules/.vite`.
8. **Year copy:** commitments-elsewhere:146, prefill:143 and prefill:792 use literal rule years with the real clock. The calendar alone does not break them: `LATEST_YEAR` is a constant, and `openingYear()` gives 2026 from 1 January 2027. They need editing when 2027 rules are added; prefill:143 uses 2027 as its "unusable" year.
