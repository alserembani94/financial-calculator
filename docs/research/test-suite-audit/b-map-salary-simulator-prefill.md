# Audit B: src/map, src/salary, src/simulator, src/prefill

> Part of the [test suite audit](../test-suite-audit.md), 2026-12-22, at 5bb5726. Written from reading the code. **Checked afterwards:** Gap 1 was reproduced afterwards: after Clear in another tab, the next edit on Salary saves the old salary back. Finding 9 was also run with the clock at 2 January 2027: none of these tests failed.

Scope: every test file and shared case/helper file in the slice, read in full. `e2e/map-*.spec.ts`, `prefill`, `salary-columns` and `simulator` were skimmed for overlap only (test titles, plus the bodies cited here).
Nothing was run or changed. Flakiness is reasoned from code and from the one timing run in the timing run; no repeat runs, no CI logs seen.

Size: **1,112 tests, 181 s** of summed test time. Malay twin files (`*.ms.test.tsx`) hold **269 tests, 74 s**, of which 224 tests and about 65 s are whole behaviour suites run a second time through a shared `*-cases.tsx`.

## Verdict

- **Standards: good, with three habits against current practice.** Tests go through the real router, real storage and user-event, mostly with role queries, and axe runs on many states. The habits: real sleeps instead of fake timers (45+ call sites), Tailwind class names asserted in happy-dom, and `document.querySelector` on `data-*` for most map assertions (the last is partly justified; see finding 8).
- **Readable: mixed.** Pure-module tests read very well. Page tests suffer from titles over 200 characters, review-round ids (`QA425-2`, `CR424-5`, `U2`, `Y3`) used as explanation, and tests that hold 4 to 6 scenarios.
- **Useful: good to excellent.** Most tests pin a bug that really happened, a data-loss path or a cross-page agreement. Few can't fail; those found are listed in finding 6.
- **Coverage without overlap: broad cover, high duplication.** The same behaviours are commonly run in English unit, Malay unit, English e2e and Malay e2e. Real gaps are few.
- **Fragmentation: poor at page level, good at module level.** `drag-cases.tsx` is 1,689 lines and `page-cases.tsx` 1,362; several tests are in the wrong page's file.

## Per file

Lines are the file's own; for twins, the shared cases file is named in the note. Time is from the single run.

| File | Tests / lines | Standards | Readable | Useful | Overlap | Split | Note |
|---|---|---|---|---|---|---|---|
| map/MapScreen.test.tsx | 22 / 598 | Mixed | Mixed | Good | Mixed | Poor | About a third is Salary's; leftovers from the EPF field removed in #421 |
| map/MapScreen.ms.test.tsx | 2 / 132 | Good | Good | Good | Mixed | Good | Welcome block also in overview.ms |
| map/MapScreen.overview.test.tsx | 32 / 636 | Good | Good | Good | Mixed | Mixed | Strong DSR/NDI edges; prompts repeated in the tile files |
| map/MapScreen.overview.ms.test.tsx | 8 / 255 | Good | Good | Good | Good | Good | Tests words only: the pattern to copy |
| map/MapScreen.prefill.test.tsx | 65 / 862 | Good | Mixed | Good | Mixed | Poor | Thorough; one vacuous test, dead helpers |
| map/MapScreen.prefill.ms.test.tsx | 11 / 246 | Good | Good | Good | Good | Good | `axeOpen` branch never runs |
| map tiles, en + ms (tile-cases) | 18 + 18 / 550 | Mixed | Mixed | Good | Mixed | Good | Class-name checks |
| map retire, en + ms (retire-cases) | 27 + 27 / 569 | Mixed | Mixed | Good | Mixed | Good | Golden figures; one whole test on class names |
| map net-worth, en + ms (net-worth-cases) | 17 + 17 / 580 | Good | Good | Good | Mixed | Good | Agreement with What you own to the sen |
| map tax, en + ms (tax-cases) | 23 + 23 / 890 | Good | Mixed | Good | Mixed | Mixed | Excellent year and limit edges; long multi-case tests |
| map prefill-tiles, en + ms (prefill-tile-cases) | 33 + 33 / 517 | Good | Good | Good | Poor | Good | Key table is language-independent but runs twice, then again in e2e |
| map arrange, en + ms (arrange-cases) | 27 + 27 / 905 | Good | Mixed | Good | Mixed | Mixed | Strong data-loss tests |
| map drag, en + ms (drag-cases) | 44 + 44 / 1689 | Mixed | Poor | Good | Poor | Poor | 52 s in all, mostly sleeps; slowest file pair here |
| map/overview/layout.test.ts | 40 / 480 | Good | Good | Good | Good | Good | Pure, 10 ms |
| map/overview/drag.test.ts | 15 / 214 | Good | Good | Good | Good | Good | Pure, 5 ms |
| map/overview/saved-layout.test.ts | 14 / 251 | Good | Good | Good | Good | Good | Pure, 3 ms |
| map/wording.test.ts | 16 / 69 | Good | Good | Poor | Good | Good | 14 of 16 test wording no app screen shows |
| salary/SalaryScreen.test.tsx | 49 / 984 | Mixed | Mixed | Good | Mixed | Poor | Real clock in most tests; grouped by review round |
| salary/SalaryScreen.ms.test.tsx | 15 / 476 | Good | Mixed | Good | Good | Mixed | Mostly words only |
| salary/SalaryScreen.prefill.test.tsx | 47 / 834 | Mixed | Poor | Good | Poor | Poor | "QC round 1" and "QC re-check" overlap |
| salary/SalaryScreen.prefill.ms.test.tsx | 9 / 218 | Good | Good | Good | Good | Good | |
| salary/SalaryScreen.markup.test.tsx | 9 / 257 | Good | Good | Good | Mixed | Mixed | A real contract (link keys, `data-sen`); half is Your map's |
| salary/sentences.test.tsx | 11 / 196 | Mixed | Good | Mixed | Mixed | Good | Some copy compared with its own module |
| salary/wording.test.ts | 13 / 218 | Good | Good | Good | Good | Good | Typed copy |
| salary/storage.test.ts | 10 / 168 | Good | Good | Good | Good | Good | Blocked, full and corrupt storage |
| salary/shown.test.ts | 5 / 148 | Mixed | Good | Good | Good | Good | A source scan with controls; a lint rule in test form |
| simulator, en + ms (page-cases) | 35 + 35 / 1362 | Good | Mixed | Good | Mixed | Poor | Clean waits, no sleeps; one 130-line interface plus 1,100 lines of cases |
| simulator/project.test.ts | 47 / 766 | Good | Good | Good | Good | Good | Few independent figures (gap 2) |
| simulator/storage.test.ts | 17 / 255 | Good | Good | Good | Good | Good | |
| simulator/wording.test.ts | 8 / 152 | Good | Good | Good | Good | Good | Guards tested against lines they must catch |
| prefill/link.test.ts | 151 / 733 | Good | Good | Good | Good | Good | 5 ms, table-driven with a reason per row; model file |
| prefill/unsaved.test.ts | 13 / 223 | Good | Good | Good | Good | Good | |
| prefill/unsaved.own.test.ts | 24 / 486 | Good | Good | Good | Good | Good | Ids, replacement and round trips |
| prefill/unsaved.tax.test.ts | 11 / 306 | Good | Good | Good | Good | Good | |

## The two flakes

### "updates live, 300 ms after typing pauses": a "not yet" assertion inside a real 300 ms timer
The test is **no longer on main**. Commit `15e1467` (#421) removed it with the EPF field; it was `MapScreen.test.tsx:785` in that commit's parent. The page used `useSettled(savings)`, a real `setTimeout` of 300 ms (`src/salary/timing.ts:7`, `:19-27`), and only `Date` was faked. The test cleared the field, typed `0`, then asserted at once that the range was still the old figure ("Not before the pause"), and only then waited for the new one.

If a busy worker takes more than 300 ms between the field change and that assertion, the timer has already fired, the figure is already new, and the negative assertion fails. A rerun on an idle worker passes. The product was right; the test raced it.

Confidence: high on the race existing; medium that it is what CI hit, since the log wasn't seen.

The same shape survives in the drag tests (finding 1).

### "announces the first breakdown on a first visit...": a 900 ms chain against a 1,000 ms wait
`SalaryScreen.test.tsx:384-399`. The announcement needs the 300 ms debounce plus `ResultFigure`'s 600 ms delay (`ResultFigure.tsx:150`, `:171`), so about 100 ms was left inside `waitFor`'s default 1,000 ms for rendering and polling. It now has `timeout: 3_000` and a 10 s test limit, with a comment that says this. **Fixed**; what remains is cost (1.9 s) and the 700 ms sleep at :388, which cannot fail wrongly but could pass too early on a stall.

## Findings

### 1. Real-time windows in the drag tests can still flake the same way
**What.** Tests sleep to just short of a real timer and assert nothing has happened, or must act again before that timer fires.
**Evidence** (`src/map/test/drag-cases.tsx`):
- `:1179-1181`: sleeps 440 ms, asserts no pick-up; the hold fires at 500 ms. 60 ms of slack.
- `:1336-1351`: sleeps 400 ms, then a second finger must land before 500 ms. 100 ms of slack.
- `:954-959`: after a move, the drop spot must still show the old row "within 120ms".
- `:960-963`: `waitFor` polls (every 50 ms by default) for row 1, then a move must still be waiting inside the same 120 ms window. About 70 ms of slack.

`map-hold.spec.ts:391-393` has the same shape in a browser: 420 ms, then a move before 500 ms.
**Why it matters.** Same mechanism as the flake above, with less slack, and each runs in both languages. A stall of 60 to 100 ms on a shared runner is ordinary.
**Direction.** Fake timers for these tests, as `ResultFigure.test.tsx:29` and `useAmbientDrawIn.test.tsx:78` already do, or test the delay rule in a pure module with a passed-in time.
**Confidence.** High on mechanism; no failure of these observed. **Affected:** 3 cases x 2 languages, plus 1 e2e.

### 2. Malay twins re-run behaviour, not just words
**What.** Seven map suites and the Simulator run every case again in Malay.
**Evidence.** drag 44, simulator 35, prefill-tiles 33, arrange 27, retire 27, tax 23, tiles 18, net-worth 17: 224 tests, about 65 s. `MapScreen.drag.ms.test.tsx` alone is 26.8 s. Many cases have nothing language-dependent: `drag-cases:1100` (scroll anchoring), `:1113` (sideways clip), `:1084` (mouse button), `:923` (flicker); `prefill-tile-cases:354-463` (which link key feeds which tile); `page-cases:1263` and `:1291` (contribution arithmetic).
**Weighing it.** CLAUDE.md requires both languages to ship together, and the case files say expected words are typed so they can't come from the wording modules. That argues for checking every Malay string once, not every behaviour twice. The repo already does this in `overview.ms` (8 tests against 32), `prefill.ms` (11 against 65) and `Salary.ms` (15 against 49).
**Why it matters.** 36% of the slice's time; every timing risk is doubled.
**Direction.** Split each cases file into "says" (both languages) and "does" (one language).
**Confidence.** High. **Affected:** 224 tests; a rough guess is that half could run once.

### 3. Fixed sleeps dominate the slowest files
**Evidence.** `drag-cases:183` `holdOn` sleeps 560 ms and is called 26 times per language, some inside loops, so about 16 of 25 s per language. The tests at `:1231` and `:1463` hold four times each: about 2.5 s against the default 5 s limit, the slowest in the slice. Others: `SalaryScreen.test.tsx:72` (1,100 ms), `:388`, `:460`; `SalaryScreen.prefill.test.tsx:202`, `:344`, `:375`, `:392`, `:419`, `:454` (400 ms each); `MapScreen.test.tsx:286` (400 ms "Nothing settles afterwards", though Your map has had no debounce since #421).
**Why it matters.** Slow, and a 2x slowdown puts the longest tests at their time limit. No Vitest `testTimeout` or retry is configured.
**Direction.** Fake timers; drop the stale sleep at `MapScreen.test.tsx:286`.
**Confidence.** High. **Affected:** about 45 call sites, roughly 30 tests.

### 4. The same journeys are owned by three or four layers
**What.** Link arrival, Save, Replace, Discard; arrange and drag; include boxes. See the overlap map.
**Evidence.** Discard restoring saved figures: `unsaved.own.test.ts:427`, `MapScreen.prefill.test.tsx:339`, `SalaryScreen.prefill.test.tsx:272` and `:321`, `prefill-tile-cases:247` (x2), `e2e/prefill.spec.ts:95`, `:363`, `:598`, `:718`.
**Why it matters.** One intended change to the band breaks tests in at least five files. Cover isn't better for it: the module tests already pin the rules.
**Direction.** `src/prefill` owns the rules; one page test per page for wiring; e2e for the address, reload, other tabs and requests, which only a browser can show.
**Confidence.** High on overlap, medium on what to remove. **Affected:** about 60 to 80 tests.

### 5. Layout asserted by class name where no CSS runs
**What.** happy-dom loads no stylesheet, so these check spelling, not what is seen. They fail on a harmless refactor and pass if the utility is broken.
**Evidence.** `retire-cases:458-510` (a whole test walking `hidden` / `@tile-lg/tile:block`), `:223-224`; `tile-cases:223-224`, `:474-475`; `overview.test:423-424`, `:576`; `arrange-cases:211`, `:805`; `drag-cases:618`; `SalaryScreen.test:147`, `:958`.
**Already covered in a browser:** `map-overview.spec.ts:493` (pictures by width), `:581` (EPF detail from 28rem), `:979` (strip against bar), `:397` (dashed edge), `map-arrange.spec.ts:353` (DSR scale), `:229` (nothing dimmed).
**Not the same thing:** `page-cases:1063-1070` and `wording.test.ts:143` also read classes, to forbid signal colours. That is a policy guard with self-tests; keep it.
**Confidence.** High. **Affected:** about 9 cases, 14 with twins.

### 6. Tests that cannot fail, or claim more than they check
- `MapScreen.prefill.test.tsx:538-547`: asserts "This was your Akaun Persaraan..." is absent. That string is nowhere else in `src`, so the assertion can never fail. (`Salary.prefill:410` looks alike but is sound: its string is still shown by `DetailsCard.tsx:229`.)
- `map/wording.test.ts:16-44`: 14 cases for `CHART.tiers`, which no app screen uses since #421. The Simulator has its own at `simulator/wording.ts:193`.
- `retire-cases:384-393`: the comment says What you own "gives the same figures, to the sen", but the test only asserts `wyo.low > 0`.
- `layout.test.ts:163-188`: the comment promises "every order of a few tiles"; it runs one order of three.
- `prefill.ms:83-88`: `axeOpen` opens "Cara ini dikira", a Salary button never on Your map, so the branch never runs. `prefill.test:122-128`: `axeOpen` is a pass-through whose comment says it opens something.
- `project.test.ts:126`: `toBeCloseTo(0.12, 1)` accepts anything within 0.05, 13% included. The next line (`second < first`) does the real work.
- `MapScreen.test.tsx`, `queryAllByRole("textbox")` equals `[]` in several tests, and `retire-cases:551-567`: tombstones for removed fields. They can fail, but guard against something nobody is likely to re-add by accident.

**Confidence.** High. **Affected:** about 20 tests, 14 of them the wording cases.

### 7. Files and groups follow review history, not behaviour
**Evidence.** describe names "QC round 1" (`Salary.prefill:310`), "QC re-check" (`:453`), "code review", "QA", "product acceptance" (`Salary.test:357`, `:465`, `:478`). The split produces duplicates: U2 at `:386` and `:462`; F2/F5 at `:358`, `:456` and `:580`; Y3 at `:540` beside Y1 at `:398`. The age note is tested at `Salary.test:331`, `:439` and `:466`.
**Misfiled.** `MapScreen.test:290`, `:490-541` and part of `:400-449` test Salary. `Salary.markup:156-257` tests Your map. `Salary.prefill:549` is cross-page.
**Direction.** Group by behaviour (typing and errors; saving; clearing; focus; link arrival). Ids are useful as trailing references, not as the explanation.
**Confidence.** High. **Affected:** about 60 tests to move or rename.

### 8. Test helpers are copied, not shared
**Evidence.** `norm` is defined in 16 files and a `visit` helper in 17; there are 15 DOM-cloning calls behind the home-made `text`/`read`, with differing block-tag lists. The "no English left" list is rebuilt in `MapScreen.ms:85-100`, `prefill.ms:64-74`, `prefill-tiles.ms:19-28`, `Salary.ms:194-203` and `:329-341`, `Salary.prefill.ms:67-76`, `Simulator.ms:18-27`. `recordFocus` is defined twice in `MapScreen.test` (`:198`, `:480`).
**Weighing the `data-*` queries.** `data-figure` and `data-sen` are a published contract for agents, tested by `SalaryScreen.markup.test.tsx`, so using them for figures is sound. Whole-tile text through a clone helper is weaker: it depends on which tags the copy pads.
**Direction.** One `src/test` kit: `visit`, `norm`, `read`, storage seeds, blocked and full storage, `englishIn`.
**Confidence.** High. **Affected:** about 17 files.

### 9. Most Salary page tests run on today's date
**Evidence.** Only the commitments block fakes `Date` (`Salary.test:643-648`); the rest of that file, `sentences.test` and most of `Salary.ms` don't. The screen passes `new Date().getFullYear()` (`SalaryScreen.tsx:330`). From 1 January 2027 these tests render the extra note that 2027's rules aren't in yet, and seeds saved on `2026-12-01` cross the 6-month age note in June 2027.
**Why it matters.** The page under test changes with the calendar, 11 days from now. No specific failure was shown.
**Direction.** Fix the clock file-wide, as the map and Simulator files do. Cheap to check: run the suite once with the clock set to 2027-01-02.
**Confidence.** High on the dependence, low on breakage. **Affected:** about 65 tests.

### 10. Some copy is checked against its own module
**Evidence.** `Salary.test:218-219`, `:572-606`, `:638`; `sentences.test:185-196`; `Salary.ms:79`, `:168`, `:474`. The map and Simulator files type their expected words and say why.
**Weighing it.** `Salary.test:209` still proves the list is complete, and the empty-card copy is typed once at `wording.test:194-198`. These are wiring checks, not copy checks.
**Confidence.** High. **Affected:** about 8 tests.

### 11. Oversized tests and files
**Evidence.** One test, several scenarios: `drag-cases:361-442`, `:444-546`, `:923-972`, `:1463-1500`; `tax-cases:418-483`, `:772-817`, `:839-888`; `page-cases:294-387` (about 40 assertions), `:897-978`, `:1022-1103`; `Salary.ms:64-123`. Loops that remount inside one test: `tile-cases:354-420`, `:490-516`; `net-worth-cases:341-394`; `tax-cases:309-359`.
**Why it matters.** The first failure hides the rest, and the title can't say which scenario broke. Long journeys are fine where steps depend on each other (`page-cases:897`), less so where they don't.
**Direction.** `it.each` for the loops; split drag-cases into mouse, touch and cross-tab files.
**Confidence.** High. **Affected:** about 20 cases.

### 12. Three Malay map files run with React Aria in English
`drag.ms`, `arrange.ms` and `overview.ms` don't call `supplyReactAriaStrings("ms")`, unlike the seven other `MapScreen.*.ms` files. React Aria's own words are English there, so a mixed page wouldn't be caught. **Confidence.** High. **Affected:** 3 files.

## Overlap map

| Behaviour | Where | Should be owned by |
|---|---|---|
| Welcome block | `MapScreen.test:112`, `:155`; `overview.test:103`; `MapScreen.ms:115-147`; `overview.ms:94-111` | overview files |
| Prompt tiles | `overview.test:586`; `overview.ms:197-252`; `tile-cases:374`, `:530`; `net-worth-cases:364`; `retire-cases:514` | each tile's cases |
| Tile placement by columns | `overview.test:201`; `layout.test:44-83`, `:135-144`; e2e `map-overview:199` | layout.test plus e2e |
| Clear saved details | `MapScreen.test:237`, `:290`; `overview.test:538`; `net-worth-cases:548`; `tax-cases:549`; `arrange-cases:890`; `map.prefill:365`, `:719`; `Salary.test:248`, `:788`; `Salary.ms:261`; `storage.test:144`; `saved-layout.test:242` | each storage module, one page test |
| Save / Replace / Discard | `unsaved*.test.ts`; `map.prefill:339`, `:630-765`; `Salary.prefill:228-308`; e2e `prefill:95`, `:179`, `:296`, `:485`, `:561`, `:598` | unsaved tests; one wiring test a page; e2e for reload and tabs |
| A link fills all seven tiles, then Save or Discard | `prefill-tile-cases:195-262` (x2); e2e `prefill:718`, `:768` (x2) | page test; e2e in one language |
| Link year at Save and Discard | `map.prefill:612-626`; `tax-cases:633-691`; `Salary.prefill:138`, `:348`, `:540`; e2e `prefill:792` | tax-cases and Salary |
| Divorced or widowed from a link | `link.test:169-201`; `map.prefill:768`; `Salary.prefill:580`, `:608` | link.test plus one page |
| Link's include boxes stay in the tab (CR320-2) | `unsaved.own.test:435`; `page-cases:1339` (x2); e2e `prefill:485` | unsaved.own |
| DSR and NDI figures | `Salary.markup:196-257`; `overview.test:256-304` | overview; markup for keys only |
| Mouse drag, Escape, corner sizes, Hidden tiles, 2-column stop | `drag-cases:279`, `:341`, `:361`, `:444`, `:548` (x2); e2e `map-drag:216`, `:271`, `:304`, `:365`, `:492` (x2) | e2e, geometry in `drag.test.ts` |
| pointercancel, right button, focus on click, flicker | `drag-cases:706`, `:1084`, `:906`, `:923`; e2e `map-drag:618`, `:1030`, `:601`, `:883` | one each; e2e for flicker |
| Touch hold, swipe, second finger | `drag-cases:1170`, `:1231`, `:1330` (x2); e2e `map-hold:250`, `:366`, `:658` | e2e |
| Arrange menu and keyboard | `arrange-cases:221-400` (x2); e2e `map-arrange:123` (x2), `:185` | unit; e2e one smoke |
| Simulator include boxes and what-ifs | `project.test:501-644`; `page-cases:841`, `:897` (x2); e2e `simulator:351` (x2) | project.test, page; e2e for reload and Edit |
| Simulator ages 50, 80, 101 | `page-cases:389`, `:547`, `:587` (x2); e2e `simulator:512` (x2) | page |
| Simulator cap at RM 1 trillion | `project.test:447`; `page-cases:417` (x2); e2e `simulator:573` (4 runs) | project.test, page; e2e for fit only |

Not duplication: each tile's "follows another tab" test (each has its own listener path), and `salary-columns.spec.ts`, which covers only real layout.

## Gaps

Each was grepped for in `src`, `tests` and `e2e` before listing.

1. **Salary doesn't follow another tab, and no test says whether that is intended.** `MapScreen.tsx:253`, `SimulatorScreen.tsx:135`, `Arrange.tsx:276` and `WhatYouOwnScreen.tsx:419` listen for `storage`; nothing in `src/salary` does. With Salary open, Clear in another tab isn't seen, and by reading the code the next edit would probably save this tab's old details again. Not run. Possibly a product bug; worth a decision before a test.
2. **The Simulator has no independent golden figures.** `tests/fixtures/projection-golden.json` checks Your map. `project.test.ts` mostly compares `simulate` with `itemPath`, `projectItem` or `entryProjection`, the code it calls, and `page-cases` computes its expected figures with `simulate` itself (`:236-262`). Outside anchors are few: `salaryIn` (`:95`, `:101`), the 4% after 60 (`:220`), a fixed deposit (`:698`). A total with rising salary, EPF and what-ifs has none.
3. **The Simulator's "storage blocked" note is never shown in a test.** `SimulatorScreen.tsx:293`, `:557`. The storage module is covered (`storage.test:221`); the page only asserts the note is absent (`page-cases:677`).
4. **The Simulator following salary or What you own changes from another tab.** `SimulatorScreen.tsx:120-137` handles three keys; `page-cases:701` tests only its own.
5. **`useErrorTiming` and `useSettled` have no direct test** (`src/salary/timing.ts`). Every rule is checked through whole pages with real sleeps. A fake-timer unit test would remove much of finding 3.

Checked and **not** gaps: auto-scroll (`map-drag:974`, `map-hold:427`), `#edit` (`site-header.spec.ts:915-1007`), focus under the sticky column (`salary-columns:232`), print (`map-print.spec.ts`).

## Keep

- `prefill/link.test.ts`: 151 cases in 5 ms, each bad value with its reason. The model for the repo.
- `prefill/unsaved*.test.ts`: real storage, real module functions, precise data-loss cases.
- `map/overview/{layout,drag,saved-layout}.test.ts`: the right base for the arrange feature.
- Cross-page agreement tests: `tax-cases:223`, `net-worth-cases:242`, `retire-cases:245`, `prefill-tile-cases:195-262`. They catch two pages disagreeing about one figure.
- Golden projections in `retire-cases:256-344`.
- Cross-tab and storage-failure tests: `arrange-cases:402-462`, `:809-888`; `drag-cases:675-770`; `MapScreen.test:333-449`.
- `simulator/wording.test.ts` with `guards.ts`: a policy check (ADR-0001, ADR-0011) that proves it catches bad lines.
- `project.test.ts:710-764`: an exact export list. A change-detector on purpose, with the reason given.
- `Salary.test:419-462`, `:479-528` and `Salary.prefill:262`, `:441`: invalid values never saved, press-time errors, Save just after typing.

## Flakiness risks

| Place | Mechanism | Risk |
|---|---|---|
| `drag-cases:960-963` | Must act inside a 120 ms window after a 50 ms poll | High |
| `drag-cases:1179-1181` | 440 ms sleep before a 500 ms timer | High |
| `drag-cases:1336-1351` | 400 ms sleep, then act before 500 ms | Medium |
| `drag-cases:954-959` | Synchronous "still the old row" inside 120 ms | Low to medium |
| e2e `map-hold:391-393` | 420 ms wait, then move before 500 ms, across a browser protocol | Medium |
| `drag-cases:1231`, `:1463` | About 2.5 s of a 5 s limit | Medium on a slow runner |
| `page-cases:1022` | 1.9 s of a 5 s limit; its 3 s wait leaves little room for the other steps | Low to medium |
| `Salary.test:773`, `:799`, `:912`; `Salary.prefill:706` | Default 1 s wait over a 300 ms debounce, about 700 ms of slack | Low |
| `Salary.test:384` | Fixed: 3 s wait, 10 s limit | Low |
| Salary files without a fixed clock | Page changes on 1 January 2027 | Unknown; run once with that date |

High, medium and low here rank the slack in the code. They are not measured failure rates.
