# Audit A: `src/commitments` and `src/what-you-own`

> Part of the [test suite audit](../test-suite-audit.md), 2026-12-22, at 5bb5726. Written from reading the code. **Checked afterwards:** Finding 1 was reproduced afterwards in a browser: both the two-tab loss and the dropped unreadable line happen. It was already filed as #351.

Read-only, repo at 5bb5726. Every test file, wrapper, `test/*-cases.tsx` and frozen build in the slice was read in full. `tests/commitments.test.ts`, `e2e/commitments*.spec.ts` and `e2e/what-you-own.spec.ts` were skimmed for overlap only. Nothing was run: timings come from the timing run, and statements about behaviour come from reading the code, not from reproducing it.

**Short names used below**
- CST = `src/commitments/CommitmentsScreen.test.tsx`; CST-ms = `CommitmentsScreen.ms.test.tsx`
- `page-cases`, `epf-cases` and so on = `src/what-you-own/test/<name>-cases.tsx`
- `e2e/c` = `e2e/commitments.spec.ts`; `e2e/w` = `e2e/what-you-own.spec.ts`

**Scale**

| | Tests | Summed test time |
|---|---|---|
| Slice | 1,005 | 167.6 s (33% of the suite's 505 s) |
| Screen files | 641 | 167.4 s |
| Pure files | 364 | 0.19 s |
| What you own, `.ms` wrappers | 185 | 50.3 s |
| Commitments checks, `.ms` wrapper | 23 | 6.6 s |

## Verdict

**1. Standards: good at the base, mixed in the large screen files.** Queries are role-first, typing goes through `userEvent`, only `Date` is faked, storage is the real one, axe runs widely, and expected words and sums are mostly written by hand. The departures are concentrated: very long tests with many assertions, some DOM-structure, class and `innerHTML` assertions, a few fixed sleeps, and one file whose expected figures come from the code under test.

**2. Readable: mixed.** Pure tests read very well, with arithmetic in comments. Screen tests are harder: a 3,578-line file grouped by issue number, 260 of 1,005 full test names over 150 characters, unexplained ticket ids (`QA316-1`, `CR307-11`), and local helpers that differ slightly from file to file.

**3. Useful: good.** Most tests protect something real: money, saved data, tab conflicts, focus, Malay completeness, "never advises". Low-value weight sits in the "Where to learn more" card, frozen builds, and constants compared with their own literal.

**4. Coverage without overlap: mixed.** Coverage is deep, but the same flow is often checked in the pure rule, the English screen, the Malay screen, and e2e in two languages and more than one width. Despite that, Commitments has a data-loss path with no test (Finding 1).

**5. Fragmentation: mixed.** What you own's split by feature with shared cases is sound. CST has no such split. What you own's storage tests are split by ticket, so four files test one module.

## Per file

"Overlap" grades how free of overlap the file is (Good = little). Tests/lines for What you own case files are per language.

### Commitments

| File | Tests / lines | Standards | Readable | Useful | Overlap | Split | Note |
|---|---|---|---|---|---|---|---|
| `CommitmentsScreen.test.tsx` | 142 / 3578 | Mixed | Mixed | Good | Mixed | Poor | Strong content; 12 describes by issue; 668 `expect(` calls |
| `CommitmentsScreen.ms.test.tsx` | 45 / 1387 | Mixed | Mixed | Good | Mixed | Mixed | Word checks valuable; several re-run English behaviour |
| `CommitmentsScreen.prefill.test.tsx` | 21 / 554 | Good | Good | Good | Good | Good | One missing assertion (Gap 3) |
| `CommitmentsScreen.prefill.ms.test.tsx` | 5 / 205 | Good | Good | Good | Good | Good | The model for sizing a Malay twin |
| `CommitmentsScreen.checks.test.tsx` | 23 / 66 | Good | Good | Good | Mixed | Good | Data-only wrapper |
| `CommitmentsScreen.checks.ms.test.tsx` | 23 / 78 | Good | Good | Mixed | Poor | Good | Same validation logic re-run |
| `test/checks-cases.tsx` | – / 471 | Good | Mixed | Good | Mixed | Good | 362-402 and 445-469 are strong |
| `Elsewhere.test.tsx` | 14 / 294 | Good | Good | Good | Mixed | Good | Guards against comparing two empty pages |
| `storage.test.ts` | 71 / 662 | Good | Good | Good | Good | Good | Table-driven; quota and migration covered |
| `take-home.test.ts` | 6 / 70 | Good | Good | Good | Good | Good | – |
| `learn-more-copy.test.ts` | 6 / 101 | Mixed | Good | Mixed | Poor | Good | Pins wording to the research doc for a stated reason |
| `ccris-copy.test.ts` | 5 / 100 | Mixed | Good | Good | Mixed | Good | "No bureau or lender named" is worth keeping |
| `remove-notes.test.ts` | 13 / 170 | Good | Good | Good | Good | Good | Exemplary table |
| `test/build-main/` | – / 1132 | Poor | Mixed | Mixed | Mixed | Mixed | Serves one test |

### What you own: screens

| File | Tests / lines | Standards | Readable | Useful | Overlap | Split | Note |
|---|---|---|---|---|---|---|---|
| `WhatYouOwnScreen.test.tsx` / `.ms` | 50 / 191, 52 / 224 | Good | Good | Mixed | Poor | Good | 17.3 s and 17.8 s; `.ms` adds 2 cases |
| `test/page-cases.tsx` | – / 1826 | Mixed | Mixed | Good | Mixed | Mixed | Excellent multi-tab block; sleeps, `innerHTML`, a 14-kind loop |
| `WhatYouOwnScreen.epf.*` + `epf-cases.tsx` | 24 ×2 / 99, 120, 1004 | Good | Mixed | Good | Mixed | Good | Two very long tests (226-415) |
| `WhatYouOwnScreen.property.*` + `property-cases.tsx` | 19 ×2 / 66, 69, 758 | Good | Good | Good | Good | Good | Best of the case files |
| `WhatYouOwnScreen.projection.*` + `projection-cases.tsx` | 27 ×2 / 87, 88, 869 | Mixed | Mixed | Mixed | Mixed | Good | Expected figures come from production code |
| `WhatYouOwnScreen.net-worth.*` + `net-worth-cases.tsx` | 23 ×2 / 55, 60, 683 | Mixed | Mixed | Good | Mixed | Good | Sticky card tested with mocked layout |
| `WhatYouOwnScreen.measures.*` + `measures-cases.tsx` | 14 ×2 / 75, 78, 536 | Mixed | Mixed | Good | Good | Good | Computed expectations, mostly also pinned to literals |
| `WhatYouOwnScreen.current.*` + `current-cases.tsx` | 9 ×2 / 70, 74, 514 | Good | Mixed | Good | Mixed | Good | Holds the slowest test, 2.2 s |
| `WhatYouOwnScreen.prefill.*` + `prefill-cases.tsx` | 17 ×2 / 45, 64, 409 | Good | Good | Good | Mixed | Good | Excellent cases; only the language repeat |
| `test/epf-figure.ts` | – / 78 | Mixed | Mixed | Mixed | Good | Poor | Adapter to an old data shape, used by five files elsewhere |

### What you own: pure

| File | Tests / lines | Standards | Readable | Useful | Overlap | Split | Note |
|---|---|---|---|---|---|---|---|
| `storage.test.ts` | 47 / 921 | Good | Good | Good | Mixed | Mixed | Strong; three tests need `build-310` |
| `share-loan-storage.test.ts` | 19 / 409 | Good | Good | Good | Mixed | Mixed | Tests `storage.ts`, split off by ticket |
| `current-storage.test.ts` | 10 / 248 | Good | Good | Good | Mixed | Mixed | Same |
| `projection-storage.test.ts` | 4 / 133 | Mixed | Good | Good | Mixed | Mixed | Same; many cases inside one `it` |
| `epf-store.test.ts` | 43 / 836 | Good | Good | Good | Good | Good | Among the best in the slice |
| `net-worth.test.ts` | 27 / 502 | Good | Good | Good | Mixed | Good | Hand-worked |
| `measures.test.ts` | 22 / 322 | Good | Good | Good | Good | Good | 272-277 tests another module (`#/seo/pages`) |
| `current.test.ts` | 17 / 273 | Good | Good | Good | Mixed | Good | Repeats the `edited()` checks |
| `units.test.ts` | 16 / 264 | Good | Good | Good | Good | Good | Clear boundaries |
| `projections.test.ts` | 13 / 245 | Mixed | Good | Mixed | Good | Good | EPF results only compared by "greater than" |
| `share-loan.test.ts` | 10 / 208 | Good | Good | Good | Mixed | Good | – |
| `epf.test.ts` | 18 / 206 | Good | Good | Good | Good | Mixed | 186-205 is a site-wide wording check in the wrong file |
| `calculate.test.ts` | 14 / 187 | Good | Good | Good | Mixed | Good | Total also checked in `net-worth` and `units` |
| `registers.test.ts` | 3 / 71 | Mixed | Good | Mixed | Good | Good | 26-48 loops over what `toEqual` already proved |
| `test/build-310/` | – / 773 | Poor | Mixed | Poor | Poor | Mixed | Freezes a build that was never released |

## Findings

### 1. Commitments can lose saved lines, and no test covers it
**What.** Two untested paths, both visible in the source:
- *Two tabs.* The page never listens for another tab's save. `keep` writes the list it holds in memory (`CommitmentsScreen.tsx:304-313`); so does `onGuarantor` (315-320). A line added in tab B is overwritten by tab A's next save, and a list cleared elsewhere comes back.
- *Unreadable lines.* `saveCommitments` writes only the lines given (`src/commitments/storage.ts:283-295`). `loadCommitments` flags `unreadable` (189-215), but `CommitmentsScreen.tsx` never reads the flag, so the next save drops such lines without a word.

**Evidence.** `storage` listeners exist in `WhatYouOwnScreen.tsx:419`, `SimulatorScreen.tsx:135`, `MapScreen.tsx:253` and `Arrange.tsx:276`, none in `src/commitments`. No Commitments unit or e2e test uses `StorageEvent` or a second tab. Existing tests stop at the read (`storage.test.ts:71-107`, 625-633; CST 787-799). A comment at `share-loan-storage.test.ts:217` acknowledges that a save would drop the line. What you own handles and tests both: page-cases 943-1143, `storage.test.ts:212-267`.

**Why it matters.** It is user data, on a page with 259 screen tests. The volume hides the hole.

**Direction.** Reproduce it first. Then decide the intended behaviour and port What you own's multi-tab and unread-item cases.

**Confidence:** high that it is untested and that the code reads this way; medium-high that a user would see it (not run). **Tests affected:** about 4-6 missing.

### 2. Language doubles behaviour tests that do not depend on language
**What.** All What you own cases and the Commitments checks run in full in English and again in Malay.

**Evidence.** The Malay wrappers hold 208 tests and about 57 s, 11% of the whole suite's test time. Language-neutral cases run twice include keyboard focus order (page-cases 833-912), multi-tab merges (943-1110), blocked or full storage (1161-1200), units parsing (1343-1441) and number validation (checks-cases throughout).

**Weighing.** CLAUDE.md requires every string in both languages, and Malay-specific faults are real. The data-only wrappers also make this cheap to maintain: the cost is time and noise, not duplicated code. CST and CST-ms are the reverse: hand-written twins, less repetition, more upkeep.

**Direction.** Follow the prefill pair (21 English, 5 Malay): behaviour once; in Malay, one words, labels and "no English left" pass per distinct screen state, errors included. If full runs are kept, tag the language-sensitive cases and run only those twice.

**Confidence:** high on the numbers, medium on how many can go. **Tests affected:** 208, of which I estimate 120-150 could drop.

### 3. The same flows are proved at three levels
**What.** Many rules are asserted in the pure test, again through the screen, and again in e2e per language and width.

**Evidence.** See the Overlap map. Clearest cases:
- Ended loans and Remove all: `tests/commitments.test.ts:823-1130`, CST 2228-2643, CST-ms 910-1015, `e2e/c` 1732-1824 (×2).
- Flat-rate bounds: `storage.test.ts:469-503`, `tests/commitments.test.ts:782-806`, CST 1897-1921.
- EPF entry: epf-cases 305-415 (×2), `e2e/w` 1123-1200.

**Why it matters.** One rule change breaks many tests and none says which level is authoritative.

**Direction.** Give each level one job: pure tests own boundaries; screen tests own wiring, messages and focus, with one valid and one invalid example per rule; e2e owns one journey per feature plus what only a browser can show.

**Confidence:** high on overlap, medium on counts. **Tests affected:** roughly 60-80 unit tests and 25-35 e2e tests to review.

### 4. Projection screen tests take their expected figures from the code under test
**What.** `figures()` (projection-cases 167-181) builds expected text with `entryProjection`, `savedSettings`, `shownAmount` and `formatRinggit`, which the screen itself uses.

**Evidence.**
- Used at 229, 253, 275, 291, 361, 430, 469, 538, 593, 612, 638, 775-794 and 862.
- For EPF, the computed figures are not compared with the row at all: 253-258 check that the text contains "60" and that low differs from high; 598-601 check only that the line exists.
- Only the extreme-value cases use literals (776, 784, 864).
- `projections.test.ts:137-207` checks EPF mostly by "greater than"; one hand-worked value, at 165, covers yearly contributions.
- `e2e/w` 2769-2858 checks the "At 60: about" prefix and basis. Literal amounts appear only for a small bank balance (3278-3331).

**Why it matters.** The arithmetic itself is safe: `tests/projection-item.test.ts` pins hand-worked literals (29-86, including a published-record case at 72-79), and the case file's header says so. What is unproven is the step between: that a given EPF or scheme entry, with its rates, contributions and years, ends up as the right amount on the row. If `entryProjection` passed the wrong input, screen and expectation would move together, and for EPF the row's amount could be wrong without any of these cases noticing.

**Direction.** Pin one hand-worked amount per basis (scheme, EPF with salary, EPF accounts only, own rate) on screen, and keep the arithmetic in the pure tests.

**Confidence:** high that no displayed EPF or scheme amount is pinned in this slice or in the What you own e2e; medium suite-wide, as the simulator's tests belong to another agent. **Tests affected:** about 13 cases ×2.

### 5. The frozen builds do not earn their size
**What.** 1,905 lines of copied production code serve four tests.

| | Lines | Tests using it | Judgement |
|---|---|---|---|
| `what-you-own/test/build-310` | 773 | 3 (`storage.test.ts:628-658`, 885-908, 910-920) | Remove, or keep one stored-record fixture |
| `commitments/test/build-main` | 1,132 | 1 (`share-loan-storage.test.ts:304-328`) | Real purpose; replace with something small that expires |

**Evidence.**
- `src/what-you-own/storage.ts:73` says of the version `build-310` reads: "No released build reads 1, so this costs nobody anything". The read-only rule it shows is already tested at 269-293, and 667-708 covers #307's reader using live code. Its `device-list.ts` differs from the live one only in a header and a comment.
- `build-main` guards a rollback or stale tab, a fair concern because Commitments' record has no version number. But the "production" copy dates from 2026-12-13 and nothing says when it stops mattering.

**Why it matters.** Frozen code turns up in searches, needs type-checking, and suggests a compatibility promise nobody stated.

**Direction.** Keep small JSON records plus the one rule each proves. Longer term, versioning Commitments' record removes the need for `build-main`.

**Confidence:** high on `build-310`, medium on `build-main`. **Tests affected:** 4.

### 6. A static card has more tests than most calculations
**What.** "Where to learn more" has no logic beyond its links, yet is checked about 20 times in unit tests and again in e2e.

**Evidence.** CST 3266-3513 (one check repeated for six signal states, 3431-3475), CST-ms 1286-1386, all of `learn-more-copy.test.ts`, `e2e/c` 2423-2580. The link-privacy check exists twice (`learn-more-copy.test.ts:79-89`, CST 3477-3513). Copy pinned to `docs/research/commitments-copy.md` is retyped in the screen tests and e2e, so one wording edit touches about five places.

**Weighing.** Pinning to the document is deliberate: a copy edit without a code edit fails, and the reverse. "No advice" and "link carries no user data" protect product rules.

**Direction.** Keep one owner per concern: words (copy test), presence and link privacy (one screen test), position and wrapping (e2e). Drop the per-signal repeats.

**Confidence:** high. **Tests affected:** about 20 unit, down to 5-6; about 10 e2e to review.

### 7. The largest files and tests are too big to diagnose
**What.** CST is one 3,578-line file whose describes follow issue numbers #219 to #333. Many tests verify a dozen things.

**Evidence.**
- Long CST tests: 143-182, 230-295, 1011-1091, 1773-1849, 1979-2058, 2588-2643, 2856-2896, 2949-3016, 3339-3396. Average is 4.7 `expect(` per test.
- Elsewhere: epf-cases 226-303 and 305-415, current-cases 401-489, page-cases 1604-1682 (loop over 14 kinds in one test).
- Conditions inside tests: CST 618-650, 2119-2125, 3355-3392, 3536-3540.
- Helpers `amountIn`, `save` and `closed` are defined twice in the same file (CST 1195-1200, 1649-1654).

**Weighing.** A single long journey costs less than several renders. That suits one main path per feature, not nine.

**Direction.** Split CST by feature as What you own does (list and forms, loan details, DSR/NDI, ended loans, CCRIS, learn more). Use `it.each` for kinds.

**Confidence:** high. **Tests affected:** about 25 oversized tests; 142 moved.

### 8. Shared helpers are copied, and cleanup differs
**What.** There is no shared toolkit for screen tests.

**Evidence.** `norm` is defined in 66 test or case files across `src`, and a "storage is full" stub in 15. `visit`, `own`, `named` and `read` are redefined in nearly every case file, with differing selector lists. An "English left over" helper is copied in CST-ms 74-87, prefill.ms 56-65, `WhatYouOwnScreen.ms` 17-24, epf.ms 17-24 and own prefill.ms 16-24. Only the property and prefill cases clear `sessionStorage` after each test; projection-cases 188-194 and measures-cases 167-173 never unstub globals.

**Why it matters.** A fix to one copy misses the rest, and uneven cleanup invites order-dependent failures.

**Direction.** One small screen-test module and one global reset for storage, stubs and timers beside `afterEach(cleanup)` in `src/design-system/test/setup.ts`.

**Confidence:** high. **Tests affected:** all 641 screen tests, mechanically.

### 9. Some assertions check markup or simulate layout
**What.** A minority of tests would fail on a harmless refactor, or pass while the layout is broken.

**Evidence.**
- `innerHTML` with `<wbr>` and classes: page-cases 520-525, 830, 1397-1405, 1546-1552.
- Sibling and parent walking: CST 3355-3394, 3415, 3467-3474. The `sr-only` class: CST 270-274.
- Sticky card with mocked `offsetHeight` and `ResizeObserver`, asserting `/lg:sticky/`: net-worth-cases 536-672. `e2e/w` 1454-1532 checks it in a real browser.
- Colour-class patterns for "no signal colour": measures-cases 159-160, 263-264; net-worth-cases 139-140, 388-398.
- Exact focus-stop recordings: page-cases 833-912, epf-cases 811-836.

**Weighing.** Focus recordings cite a past defect (CR307-11), and `data-*` figures are a stated contract for machine readers (#206). Both are defensible. "No signal colour" protects a product rule, though a semantic marker would be sturdier.

**Direction.** Move wrapping and sticking to e2e. Keep the focus and open-state tests at net-worth-cases 603-655.

**Confidence:** high. **Tests affected:** about 20 (×2 languages for What you own).

### 10. What you own's storage tests are split by ticket and hard-code the version
**What.** Four files test `src/what-you-own/storage.ts`, and literal schema numbers are spread across them.

**Evidence.**
- `storage`, `share-loan-storage`, `current-storage` and `projection-storage` each repeat "blocked", "older version reads" and "clear": 394-411, 392-408, 209-226 for blocked; 295-305, 99-107, 80-88, 75-81 for older versions.
- `edited()` is tested in four files: `calculate.test.ts:148-187`, `current.test.ts:233-256`, `share-loan.test.ts:185-208`, `projection-storage.test.ts:128-132`.
- `version: 6` stands for "a newer build" in `storage.test.ts:271`, 325, 494; `share-loan-storage.test.ts:131-133`; `epf-store.test.ts:293`; page-cases 1147; property-cases 447.

**Why it matters.** The next version bump means editing about eight unit files plus e2e seeds. It fails loudly, so this is upkeep cost, not hidden risk.

**Direction.** Organise by behaviour (read, migrate, write, conflict) and derive "newer" from the version constant. Keep literals for past versions: those are history.

**Confidence:** high. **Tests affected:** about 80 to regroup, about 10 redundant.

### 11. Names carry ticket ids with no key
**What.** Ids such as QA, CR, PM and RE appear on about 113 lines in the six files counted, and 260 of 1,005 full test names exceed 150 characters. Examples: page-cases 494 and 1382, checks-cases 209, projection-cases 604, net-worth-cases 170, property-cases 705.

**Why it matters.** Failure output is hard to scan, and a new contributor cannot look the ids up from the repo's testing notes: `tests/README.md` covers only the calculator suite.

**Direction.** Put the behaviour in the name and the history in a comment; write one short testing standard for screen and e2e tests.

**Confidence:** high on fact, medium on priority. **Tests affected:** about 260.

### 12. Small misplacements and low-value checks
- `epf.test.ts:186-205` scans every page for KWSP wording, and `measures.test.ts:272-277` tests `#/seo/pages`. Both are useful but hard to find.
- CST 3228-3263 tests a helper from the guides folder.
- `epf-figure.ts` maps the current EPF record to an older shape for `SalaryScreen.prefill`, `MapScreen`, `MapScreen.prefill`, `MapScreen.ms` and `map/test/retire-cases.tsx`, so those tests do not show the real record.
- Constants compared with their own literal: `current.test.ts:43-45`, `net-worth.test.ts:51-53` and 262-264, `units.test.ts:30`.
- CST-ms 23 and 535-539 take the expected link from the source; the English equivalent types it (CST 997-1000).

**Confidence:** high. **Tests affected:** about 10.

## Overlap map

`e2e/c` and `e2e/w` counts are per language or width where marked.

| Behaviour | Pure | Screen | e2e | Should own it |
|---|---|---|---|---|
| Add, edit, remove, reload a commitment | `commitments/storage.test.ts` | CST 754-985; CST-ms 270-337 | `e2e/c` 133-201 (×2) | e2e for one journey; screen for focus and errors |
| 20th line and focus | – | CST 801-838; CST-ms 339 | `e2e/c` 235-300 (×2) | Screen, English |
| Kind picker by keyboard | – | CST 541-562 | `e2e/c` 204-233 | e2e |
| DSR and NDI sides | `tests/commitments.test.ts` 560-652 | CST 1093-1156; CST-ms from 418 | – | Pure for limits; screen for one message per side |
| Card minimum | `tests/commitments.test.ts` 112-133 | CST 1285-1296 | `e2e/c` 942-1051 | Pure |
| Flat rate and month bounds | `storage.test.ts` 469-503; `tests/commitments.test.ts` 782-806 | CST 1897-1921, 2112-2126 | – | Pure |
| Loan details form | – | CST 1773-1849, 1979-2058; CST-ms 753-902 | `e2e/c` 1384-1509 (×2) | Screen; one e2e journey |
| Error inside closed details | – | CST 2128-2185 | `e2e/c` 1511-1553 (×2) | Screen |
| Countdown, ended, Remove all | `tests/commitments.test.ts` 823-1130 | CST 2228-2643; CST-ms 910-1015 | `e2e/c` 1732-1824 (×2) | Pure for dates; screen for actions |
| CCRIS tags and sheet | `tests/commitments.test.ts` 1132-1236 | CST 2777-2942, 3028-3156; CST-ms 1077-1215 | `e2e/c` 2140-2293 | Pure for tags; e2e for crossing 1160 px |
| Figures agree across pages | – | `Elsewhere.test.tsx` 206-293 | `e2e/commitments-elsewhere` 130-222 (languages × sizes) | Screen |
| Names and hints for ten kinds | – | CST 618-650; CST-ms 203-217; checks-cases 145-165 (×2) | – | checks-cases |
| Learn-more card | `learn-more-copy.test.ts` | CST 3266-3513; CST-ms 1286-1386 | `e2e/c` 2423-2580 | See Finding 6 |
| Clear saved details | `storage.test.ts` 383-390; `current-storage` 228-237; `epf-store` 651-659 | CST 2698-2724 | `e2e/c` 1826-1870; `e2e/w` 2527-2563 | Pure per record; one e2e for all |
| Offer to add the asset | – | property-cases 590-756 (×2) | `e2e/c` 2639-2786; `e2e/w` 2178-2236 | Screen for conditions; e2e for the hand-over |
| Units and price parsing | `units.test.ts` 63-205; `own/storage.test.ts` 573-606 | page-cases 1343-1441, 1522-1573 (×2) | – | Pure |
| 50-item limit | `own/storage.test.ts` | page-cases 760-767 and 852-866 (×2) | – | One screen case |
| Unread items, newer record | `own/storage.test.ts` 212-293 | page-cases 1112-1158; property-cases 444-478 (×2) | – | Pure; one screen message |
| Blocked or full storage | `own/storage.test.ts` 393-441 | page-cases 1161-1200; current-cases 491-512 (×2) | – | Pure; one screen message |
| Two tabs | `own/storage.test.ts`, `epf-store.test.ts` | page-cases 943-1003 (×2) | `e2e/w` 1063-1121 | Pure for merge; e2e for the native event |
| EPF entry and accounts | `epf.test.ts`, `epf-store.test.ts` | epf-cases 305-415, 614-708, 910-947 (×2) | `e2e/w` 1123-1230, 3333-3374 (×2) | Screen; one e2e journey |
| Net worth card, sticky | `net-worth.test.ts` | net-worth-cases 536-672 (×2) | `e2e/w` 1373-1532 | e2e for sticking |
| Measures from a link | `measures.test.ts` | measures-cases 471-494 (×2) | `e2e/w` 1761-1903, 2045-2098 | Screen |
| Deposit, gold, vehicle forms | `current.test.ts` | current-cases 401-489 (×2) | `e2e/w` 2473-2525, 3047-3140 | Screen |
| Linking a loan | `share-loan*.test.ts` | property-cases 189-278 (×2) | `e2e/w` 3209-3275 | Screen |
| Projections on rows | `tests/projection-item.test.ts`; `projections.test.ts` | projection-cases 224-446 (×2) | `e2e/w` 2769-2858, 3297-3331 | Pure for sums; screen with literals |
| Total owned | `calculate.test.ts` 38-71; `net-worth.test.ts` 88-103, 464-490; `units.test.ts` 207-233 | – | – | `calculate.test.ts` |

## Gaps

Each was searched for across `src`, `tests` and `e2e`.

1. **Commitments open in two tabs.** `CommitmentsScreen.tsx:304-320`; no listener. See Finding 1.
2. **Saving over a Commitments record with unreadable lines.** `src/commitments/storage.ts:283-295`. See Finding 1.
3. **No asset offer while a link's unsaved lines show.** The `!fromLink` guard is at `CommitmentsScreen.tsx:369`. The prefill test at 459-511 adds a house loan in that state but never asserts the offer is absent.
4. **Hand-over refused.** `WhatYouOwnScreen.tsx:334-347` ignores the hand-over when the list is full, a link's list shows, the loan is already linked, or Commitments can't be read. Only the happy path (property-cases 590) and drop-on-return (720) are tested.
5. **An independent on-screen projection amount** for schemes and for EPF. See Finding 4.
6. **A written standard** for screen and e2e tests: which level owns what, how Malay is covered, how to seed and clean up.

Not gaps: `from-link.ts` and `link-store.ts` have no direct test file but are covered by `src/prefill/unsaved.own.test.ts` and prefill-cases.

## Keep

- **`epf-store.test.ts`** 341-366, 418-439, 500-649: interrupted writes and older tabs, with a positive control.
- **`own/storage.test.ts`** 212-293, 393-441: unread items kept, newer records left alone, quota handled.
- **page-cases 943-1110**: multi-tab merges. The template for Finding 1.
- **property-cases 373-571, 730-756**: linked loans, shares and stale links.
- **prefill-cases**, and the Commitments prefill pair (21 English, 5 Malay).
- **`remove-notes.test.ts`, `units.test.ts:115-164`, `net-worth.test.ts`, `share-loan.test.ts:102-117`**: hand-worked, table-driven.
- **`share-loan-storage.test.ts:230-302`**: writes across two records.
- **`Elsewhere.test.tsx:206-242`, 270-293**: compares pages, and first proves the figures are the worked ones, so two empty pages can't pass.
- **CST** 392-415, 1619-1645, 2160-2185, 2247-2284, 2418-2451, 2671-2696, 3082-3156, 3477-3513: focus after removal, error recovery, date edges, link privacy.
- **e2e** `e2e/w` 1063-1121 and 1454-1532, `e2e/c` 2233-2293: only a real browser can prove these.

## Flakiness risks

These are mechanisms seen in the code. I did not observe any failing.

| Where | Mechanism | Risk |
|---|---|---|
| page-cases 847, 859, 909 (×2 languages) | Fixed 50 ms `setTimeout`, to let any late extra focus stop appear before the recording ends | Low for false failures; on a loaded machine a late stop could be missed (false pass) |
| `e2e/c` 2782 | `waitForTimeout(300)`, to check that focus stays put | Low: could miss a late move, not fail falsely |
| `e2e/c` 942-1051 | Uses the real clock (no `fixClock`) while choosing statement months | Medium at a month boundary |
| current-cases "adds a fixed deposit…" (2.2 s), "rejects a deposit…" (1.7 s); epf-cases "adds EPF from the picker" (1.2 s) | Long tests under Vitest's default 5 s limit | Medium on slow CI |
| CST 2182 | Waits exactly one animation frame | Low to medium |
| projection-cases 188-194, measures-cases 167-173 | Globals not unstubbed | Low now, order-dependent later |
| epf-cases 179-185, and the page, current, measures, net-worth and projection cases | `sessionStorage` not cleared after each test (epf-cases 780-788 does it by hand once) | Low, order-dependent |
| projection-cases 299-302 | `StorageEvent` dispatched outside `act` | Low |
| `e2e/c` 216-222 | Hand-written Tab loop | Low |
| `measures.ms` 14 and `net-worth.ms` 14 supply React Aria's Malay words first; the property, projection and current wrappers do not | Words are fixed once per page life, so load order matters | Low |
| `current.test.ts:223-230` | Real clock across a year change | Negligible |

## Not read in full

Outside the slice, met through imports: `src/guides/test/names.ts`, `src/guides/test/copy.ts`, `src/site/test/wording-walk.ts`, `src/design-system/test/width.ts`. The Commitments and What you own e2e specs and `tests/commitments.test.ts` were skimmed only, so e2e counts and ownership suggestions should be checked against the other agent's report.
