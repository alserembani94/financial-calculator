# Slice E: `tests/` (calculators, build plugins, MCP tool)

> Part of the [test suite audit](../test-suite-audit.md), 2026-12-22, at 5bb5726. Written from reading the code. **Checked afterwards:** F1 was run afterwards with the clock at 2 January 2027: exactly 14 tests fail, all in `tests/calculator-tool.test.ts`.

Repo at 5bb5726. 25 test files, about 958 tests and 11,700 lines. They take about 29 s of summed test time in the timing run.
No repo file was edited and no Vitest or build was run. Two Python reference scripts were run on a copy outside the repo.
"Fact" below means read in the code or produced by those two scripts. Line numbers without a path are in `tests/`.

**Not read:**
- In full: `seo-shells.ts`, `og-cards.ts`, `answer-files.ts`, `articles.ts`, `article-seo.ts` and the data-upkeep script (parts only).
- At all: `src/commitments/index.ts`.
- By eye: `golden.json` and `projection-golden.json` (the first was regenerated and byte-compared).
- `src/**` tests and `e2e/` were grepped or read in part, only to find overlap. Overlap pairs marked † rest on test names, not bodies.

## Verdict

**1. Standards: Good for the money maths, Mixed for the build tests.** The calculator tests use pure functions, whole sen, tables, boundary pairs and hand-worked comments. The main lapses are real-clock reads (F1), real rendering under a 5 s default timeout (F4), and expected values made with the code under test (F8).

**2. Readable: Mixed.** The calculator files read well, with the arithmetic in comments. The build files have sentence-long names, opaque ids (`QA7-1`, `SEC6-4`, `CR443-1`) and 15 to 25 assertions in some tests. `seo-shells`, `calculator-tool`, `answer-files` and `commitments` are over 1,200 lines each.

**3. Useful: Good overall.** Most tests would catch a real fault. The weakest groups are pinned constant lists, the "Malay not launched" build that no longer ships, and comparisons of a function with itself.

**4. Coverage without overlap: Mixed.** Boundaries are strong. Provenance is weaker than it looks: LHDN's own calculator output is in the repo but no test uses it (F2). The same EPF, PCB and SEO facts are asserted at three or four levels.

**5. Fragmentation: Mixed.** The calculator files split well by rule. Four large files each cover six or more concerns, and `tests/` versus "next to the source" follows no clear rule.

## The money maths: where expected values come from

| Rule | Expected values come from | Independent of the code? | Boundaries covered | Not covered |
|---|---|---|---|---|
| **EPF Part A (under 60)** | The Third Schedule's generating rule, applied to all 400 rows (`epf.test.ts:11-42`) | **Yes**, from the table data. The rule is the project's reading of the Schedule. | Every row edge through the calculator; 5,000/5,000.01; 20,000/20,000.01; the 1,700 floor; ages 59, 60, 74, 75 | KWSP's own worked examples. The split above RM20,000 is a documented provisional reading (up to RM1). |
| **EPF Part E (60+)** | The same rule style (`epf.test.ts:25`) | Yes | Ages 60, 74, 75 | No row-count check, so the loop would pass on an empty table. |
| **SOCSO** | Assumed wage × rate with a tie rule and 3 named exceptions, derived from the table itself. The "research per-wage" test is circular (F2). | **Partly.** It finds typos, not a misread Act. | Ages 59/60; 30, 5,800, 5,900, 6,000; 2025 v 2026 | Band contiguity; the 2025 second-category table (one point only); the other band edges through the calculator; first joining at 55+ |
| **EIS** | Same approach | Partly | Ages 17, 18, 59, 60; the ceiling | Same band gaps; first joining at 57+ |
| **PCB** | Table 1 rebuilt from the tax brackets, a separate data file (`pcb.test.ts:48-80`); hand figures cited to `v1-baseline.md`, the project's own script | **Partly.** The rebuild is a real cross-check. The hand figures agree with LHDN's calculator, but nothing says so or pins it. | Bracket edges, the RM35,000 rebate, the RM10 minimum, 5-sen rounding, 12-month method, whole-ringgit row rule | A 12-month LHDN vector; annual tax of exactly RM10.00 |
| **Zakat** | "PPZ test vectors" that are the project's own recomputed cases (F3) | **No** for those four; the nisab figures are PPZ's | `>=` nisab is hit exactly at RM4,309, but unlabelled | PPZ's published examples |
| **Projection** | `projection-golden.py`: exact fractions, written from the spec, EPF from the rule and not the app's table; plus a hand-worked case (`projection.test.ts:42-95`) and property tests | **Mostly.** The best design here. It shares the spec and the JSON rates. | Ages, 75 cap, Basic Savings ages, year cap | EPF dividend and CPI values year by year; `shownAmount` |
| **Commitments** | Hand-worked, in comments; BNM figures for the lines; annuity formula as a cross-check (`commitments.test.ts:752-780`) | **Yes** for the arithmetic | 60% ratio, RM1,000 ± 1 sen, card RM1,000 turning point, half-up, 420 months, year ends | None found |

**Year changes.** Only 2025 v 2026 is tested. SKBBK began on 1 June 2026 but is applied to the whole of 2026 by decision. The tests confirm that decision; they can't question it.

**Where a shared misreading could hide.** `docs/research/data/v1-baseline.py` makes `golden.json`. It opens the same EPF, SOCSO, EIS and PCB JSON tables as the app, and types the same constants (1,700 floor, reliefs of 4,000/9,000/4,000/2,000, nisab 29,740 and 33,996). `src/breakdown/rules.ts:1` says the app is ported from it. These readings are therefore the same on both sides:
- SKBBK for all of 2026.
- The EPF split above RM20,000.
- The RM350 SOCSO/EIS relief left out of PCB.
- The whole-ringgit row rule.
- The marital-status to PCB-category mapping (divorced parents as category 3 is recorded as an inference).
- The zakat method.
- Late SOCSO/EIS joiners not being asked about.

Golden catches arithmetic, rounding and lookup regressions. It can't catch any of the above, nor a wrong cell in a table.

## Per file

Tests/lines from the timing file and `wc`.

| File | Tests/lines | Standards | Readable | Useful | Overlap | Split | Note |
|---|---|---|---|---|---|---|---|
| `epf.test.ts` | 16/106 | Good | Good | Good | Mixed | Good | Model table test; Part E lacks a row count |
| `socso.test.ts` | 15/179 | Mixed | Good | Good | Good | Good | One circular test (110-119); band-shape gaps |
| `eis.test.ts` | 13/64 | Good | Good | Good | Good | Good | Same band-shape gap |
| `pcb.test.ts` | 42/332 | Good | Good | Good | Mixed | Good | Bracket rebuild is excellent; cites own script, not LHDN |
| `zakat.test.ts` | 26/234 | Mixed | Good | Good | Good | Good | "PPZ test vectors" label is wrong |
| `breakdown.test.ts` | 46/209 | Mixed | Mixed | Mixed | Poor | Mixed | Repeats EPF edges and identities; magic count at 160 |
| `golden.test.ts` | 17/80 | Good | Good | Good | Mixed | Good | Recomputes all 4,169 cases once per field |
| `golden-count.test.ts` | 3/33 | Good | Good | Good | Mixed | Good | Leaves its temp folder |
| `interface.test.ts` | 19/270 | Mixed | Mixed | Good | Mixed | Mixed | One test with about 20 assertions (225) |
| `projection.test.ts` | 95/452 | Good | Good | Good | Good | Good | Freshness check plus properties; needs `python3` |
| `projection-data.test.ts` | 39/508 | Good | Mixed | Good | Mixed | Good | Deliberate change detectors; most yearly records pinned |
| `projection-item.test.ts` | 16/233 | Good | Good | Good | Mixed | Good | Overlaps the simulator's tests |
| `commitments.test.ts` | 84/1,244 | Good | Good | Good | Good | Poor | Excellent content, about nine concerns in one file |
| `calculator-tool.test.ts` | 93/1,544 | Mixed | Mixed | Good | Mixed | Poor | **Fails from 1 Jan 2027 (F1)**; privacy tests are excellent |
| `answer-files.test.ts` | 94/1,413 | Mixed | Mixed | Good | Mixed | Poor | Law-only guards strong; copy pinned word for word |
| `articles.test.ts` | 32/730 | Good | Good | Good | Mixed | Mixed | Exact loader errors; hard-coded counts (415-442) |
| `article-fields.test.ts` | 5/130 | Good | Good | Good | Good | Good | |
| `article-seo.test.ts` | 26/598 | Good | Mixed | Good | Mixed | Mixed | Shares fixtures by copy |
| `data-upkeep.test.ts` | 33/608 | Good | Good | Good | Good | Mixed | Fake `gh` is good; workflow YAML checked by regex (373-425) |
| `headers.test.ts` | 7/103 | Good | Good | Good | Mixed | Good | Cache rule for every page |
| `icons.test.ts` | 16/347 | Mixed | Good | Good | Mixed | Good | One assertion per pixel at 189 |
| `og-cards.test.ts` | 114/374 | Mixed | Good | Good | Mixed | Good | 38 cards × 3; real renders on 5 s |
| `seo-shells.test.ts` | 100/1,751 | Mixed | Poor | Mixed | Poor | Poor | Six or more concerns, repeated full builds |
| `json-pick.test.ts` | 3/44 | Good | Good | Good | Good | Good | Leaves its temp folder |
| `worker-build.test.ts` | 4/122 | Good | Good | Good | Good | Good | Real bundle, sensible 60 s limit |
| `calculator.ts`, `rounding.ts` | support | Mixed | Mixed | n/a | n/a | n/a | Adapter renames the app's shape back to the research script's |
| `README.md` | support | n/a | Mixed | n/a | n/a | n/a | Lists 11 test files and omits the rest; title no longer fits |

## Findings

### F1. `calculator-tool.test.ts` will start failing on 1 January 2027, Malaysian time
- **What:** about 14 tests assert exact warnings while the tool reads the real clock.
- **Evidence:**
  - `src/tool/salary-breakdown.ts:366-371` defaults `calendarYear` to `malaysianYear()`. With no year asked, a passed calendar year adds a `year-not-available` warning, placed first.
  - `src/breakdown/years.ts:6` ends at 2026.
  - Real-clock tests with exact warnings: 1211, 1238, 1255, 1270, 1279, 1293, 1304, 1332 (`toEqual([])`), 1349, 1396, 1425, 1432, 1439, 1463, 1472.
  - The clock is faked only at 754-846, correctly.
- **Why it matters:** CI goes red on every branch with no code change, in about ten days, until 2027 rules are added or the clock is fixed. The app's behaviour is right; the tests are wrong.
- **Direction:** freeze `Date` for the whole file at a date in the latest rules year, and keep the explicit year-change tests.
- **Confidence:** high, by reading. Not executed with a changed clock.
- **Affected:** about 14 to 15 tests.

### F2. LHDN's own calculator output is in the repo but no test uses it
- **What:** the strongest independent PCB evidence is unused, while a circular SOCSO check looks independent.
- **Evidence:**
  - `docs/research/data/pcb-verification-cases.json`, `lhdnCalculator2024.selected`, holds 26 cases with source `calcpcb.hasil.gov.my`. Examples in scope: single 5,000 → 110.00; single 10,000 → 929.20; category 2 with two children, 8,000 → 387.50; category 3 with two children, 8,000 → 450.85. `official` holds LHDN's published examples.
  - Only `socso.test.ts` imports that file, and only its `socsoEis` block. That block's `source` is `socso-act4-2025.json` and `socso-act4-2026.json`, the tables the app reads. So 110-119 compares the table with itself.
  - `pcb.test.ts` cites `v1-baseline.md`, whose figures come from the project's script.
- **Why it matters:** the values are right today: the hand figures I compared agree with LHDN's. But an outside reader can't see that, and a shared misreading would pass everything.
- **Direction:** a small table test over the in-scope LHDN rows, named as LHDN's. Keep the known intentional difference (3,777: LHDN's January is 0, the app shows the average, CR443-1) as an explicit case. Relabel or drop the circular test.
- **Limit:** the vectors come from LHDN's 2024 calculator, so they apply only where the figures haven't changed.
- **Confidence:** high.
- **Affected:** 1 circular test; about 15 vectors available.

### F3. Other published examples are unused, and one group is mislabelled
- **Evidence:**
  - `zakat.test.ts:57` says "PPZ test vectors". The matching `testVectors` in `zakat-wp.json` are commented "All recomputed on 2026-11-05": the project's cases. PPZ's published examples in the same research (for example 61,800 → 1,515.00) aren't tested.
  - KWSP's worked examples (3,250 → 359/424; 6,710.80 → 748/816) are checked only in `verify-epf.py`. No test or CI step runs it. My run gave 11 pass, 0 fail, **4 skipped**, because the KWSP documents live in a git-ignored cache.
  - `socso.md:555` has a worked RM1,750 example that isn't tested.
- **Why it matters:** these are the cheapest outside checks available.
- **Direction:** pin them with their source, and rename the zakat group.
- **Confidence:** high. **Affected:** 4 mislabelled; about 6 to 8 to add.

### F4. The CI timeouts come from CPU-heavy rendering under a 5 s default
- **What:** Vitest's 5 s limit measures wall time. These tests do synchronous native drawing (satori, then resvg) while other test files compete for the runner's cores.
- **`icons` "maskable icon is full-bleed" (135):** it once made one assertion per pixel, 262,144 of them. The comment at 145 says that alone took about 4 s on CI. It is now fixed, at 760 ms locally.
- **Its sibling still has the fault:** `icons.test.ts:189` makes one `expect` per pixel over two images, about 294,500 in all. At 787 ms it is the slowest icons test and the likeliest next to fail.
- **`seo-shells` "on: writes each Malay shell" (984):** a full build in both languages draws about 36 cards, then the test calls `writeCards` and draws them again, so about 72. It takes 3.8 s locally, and its limit was raised to 10 s (995).
- **Same work, still on 5 s:**

| Test | Local time |
|---|---|
| `og-cards.test.ts:254` no network request | 2.2 s |
| `seo-shells.test.ts:896` builds twice | 2.2 s |
| `seo-shells.test.ts:725` Malay cards | 2.0 s |
| `seo-shells.test.ts:716` | 1.8 s |
| `seo-shells.test.ts:792`, `:818`, `:1021`, `:997` | 0.9 to 1.0 s |

- **Why it matters:** a runner 2.5 times slower under load fails the first three. Limits are set one failure at a time (10 s, 30 s, 60 s, or none).
- **Direction:** build once per language in shared setup and assert on that output. Stub the card renderer where the test is about files or tags. Compute over pixels and assert once. Give real-build files their own Vitest project with its own limit and less parallelism.
- **Confidence:** high on the mechanism; medium on which fails next. I didn't see the CI failure logs.
- **Affected:** about 10 tests now; about 20 builds could share one.

### F5. Golden is a differential test, and nothing checks that it is fresh
- **Evidence:** the shared tables and constants are described above. `generate_golden.py` has no `--check`, while `projection.test.ts:138` runs one for the projection file. I regenerated it: 4,169 cases, **byte-identical today**.
- **Also:** golden is applied three times: `golden.test.ts`; `answer-files.test.ts:565-712`, with an 80-line second calculator inside the test; and every seventh case at `calculator-tool.test.ts:201-276`. The second has a fair reason (it proves the published `rules.json` is enough on its own).
- **Why it matters:** 4,169 cases, a count the site also displays, sounds like outside verification. It is regression protection.
- **Direction:** add a freshness check like the projection's, and say plainly in the README what golden does and doesn't prove.
- **Confidence:** high. **Affected:** 17 tests, plus 2 re-uses.

### F6. `seo-shells.test.ts` is too broad, and much of it repeats e2e
- **Evidence:**
  - Its 1,751 lines cover head tags, robots, sitemap, route checks, the plugin build, the launch switch, the dev page, the `/` script, hreflang and cards.
  - `e2e/headers.spec.ts` checks the same facts on the real `dist` (see the overlap map).
  - Hard-coded page lists at 389-445, 656-674 and 722-738 must change with every page, as must `answer-files.test.ts:734-756` and `articles.test.ts:415-442`.
  - The template string and plugin set-up are copied in `seo-shells:67`, `articles:597` and `article-seo:428`.
- **Direction:** unit tests own tag building, escaping and errors. One built-output suite owns "every page has…". Split the file by plugin output.
- **Confidence:** high on the overlap, medium on what to remove. **Affected:** about 30 of 100 tests.

### F7. About 15 tests guard a build that no longer ships
- **Evidence:** Malay has been launched since #114, yet the "off" path is still tested: `seo-shells.test.ts:997-1065`, `1067-1202`, `1216`, `1646`, `1699`; `answer-files.test.ts:977`, `1097`, `1252`, `1379`.
- **Why it matters:** they include some of the slowest builds. If the switch is kept as a rollback, one test is enough.
- **Direction:** the owner decides whether the switch stays; the tests follow.
- **Confidence:** medium: the reason for keeping it may be deliberate. **Affected:** about 15.

### F8. Some tests compare the code with itself
- **Evidence:**
  - Shells are expected to equal `shell()`'s own output: `seo-shells.test.ts:716-790`, `984-991`; `articles.test.ts:697`.
  - Tool text is compared with the same wording module: `calculator-tool.test.ts:610-647`, `1093-1108`.
  - `shownAmount` (`src/projection/index.ts:198`) has no direct test. The simulator's screen cases use it to build their expected text (`src/simulator/test/page-cases.tsx:264, 316, 355, 381`).
- **Why it matters:** these prove wiring, which is worth having, but a wrong shared function passes. For `shownAmount`, a rounding mistake would pass here and in the simulator's screen cases.
- **Direction:** add literal cases for `shownAmount`, including a value that would round across Basic Savings. Keep the wiring tests, and name them as wiring.
- **Confidence:** high for `shownAmount`, medium for the rest. **Affected:** about 12.

### F9. The SOCSO and EIS tables could hide a wrong band edge
- **Evidence:** tests check amounts against the assumed wage. They don't check that each band starts where the last ended, or that the assumed wage fits the band. `socso.test.ts:80-91` compares only the first category for 2025. I checked the data directly: all bands are contiguous, and the second-category employer amounts are equal in both years. **There is no live fault.**
- **Direction:** two table-shape assertions per table, and every edge through the calculator, as `epf.test.ts:31-42` does.
- **Confidence:** high. **Affected:** about 4 to add.

### F10. Placement, naming and pinned lists
- **Placement:** `commitments` and `projection` tests live in `tests/`, while tax, What you own and the simulator keep theirs beside the source (`src/tax/calculate.test.ts`, `src/simulator/project.test.ts`).
- **Names:** issue and review ids appear in many test names. The file headers explain the sources well, but a failure line doesn't.
- **Pinned lists:** `commitments.test.ts:73-104`, `354-368`, `693-712`, `1132-1149`; the count of 1,415 falls out of 28,300 at `breakdown.test.ts:160`; `llms.txt` wording at `answer-files.test.ts:872-925`, `992-1019`, `1116-1142`, `1263-1293`. The last group has a stated reason: approved copy, tested with assistants.
- **Confidence:** high on facts; what to change is judgement. **Affected:** about 25.

## Overlap map

| Behaviour | Where it is asserted | Should be owned by |
|---|---|---|
| EPF 5,000 edge, floor, ages | `epf.test.ts:46-105`; `breakdown.test.ts:75-138`; golden; `calculator-tool.test.ts:1247-1307` | `epf.test.ts`; the tool keeps one case |
| Totals identities | `breakdown.test.ts:39-64`; `interface.test.ts:64` | `breakdown.test.ts` |
| Zakat never changes take-home | `interface.test.ts:158`; `zakat.test.ts:109` | `zakat.test.ts` |
| SKBBK reasons | `interface.test.ts:144`; `socso.test.ts:141`; `breakdown.test.ts:66` | `socso.test.ts` |
| 12-month PCB | `pcb.test.ts:190-251`; `golden.test.ts:47-48`; `src/guides/tax-walkthrough.test.ts:244`†; `src/tax/calculate.test.ts:717`† | `pcb.test.ts` |
| Projecting one item, 75 cap | `projection-item.test.ts`; `src/simulator/project.test.ts:159-171`†; `src/what-you-own/projections.test.ts:122-175`† | `projection-item.test.ts`; screens keep agreement tests |
| Basic Savings and tiers | `projection-data.test.ts:212-239`; `projection.test.ts:345-375`; `src/map/wording.test.ts`† | `projection-data.test.ts` |
| Flat-rate instalment | `commitments.test.ts:714-750`; `src/guides/InterestPage.test.tsx`† | `commitments.test.ts` |
| Page heads | `seo-shells.test.ts:131-233`; `e2e/headers.spec.ts:225, 781, 832, 872, 916` | Unit for building tags, e2e for "every page" |
| No inline script | `seo-shells.test.ts:267`; `e2e/headers.spec.ts:199` | e2e (it checks the real output) |
| Sitemap | `seo-shells.test.ts:389, 974, 1374, 1683, 1699`; `e2e/headers.spec.ts:626` | One unit list, one e2e "served and well formed" |
| Robots | `seo-shells.test.ts:372`; `e2e/headers.spec.ts:557` | Unit |
| Redirects | `seo-shells.test.ts:1304-1337, 1534`; `e2e/headers.spec.ts:109, 977, 989` | Unit for the file, e2e for behaviour |
| Icons and manifest | `icons.test.ts:294`; `e2e/headers.spec.ts:568, 596` | Unit for pixels, e2e for serving |
| Card size and weight | `og-cards.test.ts:138`; `e2e/headers.spec.ts:174` | e2e for size; unit for layout |
| hreflang pairs | `seo-shells.test.ts:1591-1715`; `src/seo/malay-pages.test.ts:295-316` | `src/seo` |
| JSON-LD | `article-seo.test.ts:100-290`; `src/seo/pages.test.ts`† | `src/seo` for shared parts |
| Advice wording | `answer-files.test.ts:1388`; `article-seo.test.ts:388-425`; `src/seo/pages.test.ts:102-160` | One shared wording check |
| Unlawful year in articles | `article-seo.test.ts:585`; `articles.test.ts:561` | `articles.test.ts` |
| Golden count | `golden-count.test.ts`; `src/about/AboutPage.test.tsx:204` | Either |

Checking a fact once in a unit test and once on the built site is reasonable. The cost here is the third and fourth copy.

## Gaps

1. No LHDN calculator vector in any test (F2).
2. `shownAmount`, `src/projection/index.ts:198`: no literal expected value found.
3. `epfAdditions`, `src/projection/item.ts:48`: no test names it. It is reached through the simulator's 75-cap tests.
4. Annual PCB tax of exactly RM10.00, `src/breakdown/index.ts:182-183`. The reason `year-under-minimum` is tested only at RM3,450, in `src/salary/wording.test.ts:112`.
5. SOCSO and EIS band contiguity and most edges (F9).
6. EPF dividend and CPI values by year: only the lowest, median and highest are pinned, so a wrong ordinary year could pass. ASB, Tabung Haji and SSPN are pinned by year (`projection-data.test.ts:362-468`).
7. The constants in `src/breakdown/data.ts:138-147` aren't tied to the research data files that hold the same figures.
8. First joining SOCSO at 55+ or EIS at 57+: a documented assumption, with no test that records it.
9. `golden.json` freshness (F5).

## Keep

- `epf.test.ts:11-42`: every row and every edge.
- `pcb.test.ts:48-80`, `142-146`, `190-251`: the table rebuilt from tax brackets, and the 12-month method.
- `projection.test.ts`: an independent script, a freshness check, a hand-worked case and properties. This is the model for the rest.
- `projection-data.test.ts:362-468`: published yearly figures.
- `commitments.test.ts`: ratio boundaries, the re-save property (987) and the annuity cross-check (752).
- `golden.test.ts`, as regression protection.
- `answer-files.test.ts:185-335`, `415-481`: only law reaches the published answers.
- `calculator-tool.test.ts`: never logs or echoes input, body limits, origin checks, a real MCP client.
- `seo-shells.test.ts:551` (routes against the real registry), escaping, and `1408-1480` (the `/` script run for real).
- `worker-build.test.ts`, `headers.test.ts`, the `data-upkeep` script tests, and `og-cards` overflow and missing-glyph tests.

## Flakiness risks

| Where | Mechanism | Likelihood |
|---|---|---|
| `calculator-tool.test.ts:1211-1472` | Real clock; permanent failure from 1 Jan 2027 | **Certain** unless 2027 rules or a fix land first |
| `icons.test.ts:189` | About 294,500 assertions on a 5 s limit | High under load |
| `og-cards.test.ts:254`; `seo-shells.test.ts:896, 725, 716` | Real drawing at 1.8 to 2.2 s locally on a 5 s limit | High under load |
| `seo-shells.test.ts:984-995` | About 72 cards at 3.8 s on a 10 s limit | Medium |
| `seo-shells.test.ts:792, 818, 997, 1021`; `icons.test.ts:135` | 0.8 to 1.0 s on 5 s | Low to medium |
| `articles.test.ts:399` | Imports the real Vite config, 0.6 s | Low |
| `projection.test.ts:138`; `data-upkeep.test.ts` | Start real `python3` and `bun` on 5 s; fail if not on PATH | Low |
| `calculator-tool.test.ts:728-730` | A conditional assertion that depends on today's year, so what it proves changes over time | Low |
| `golden-count`, `json-pick`, `data-upkeep` | Temp folders not removed; clutter, not failures | Very low |

No test in this slice was found to use the network, random values or test order.
