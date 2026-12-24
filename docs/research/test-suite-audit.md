# Test suite audit

Every unit and end-to-end (e2e) test, read and measured on 2026-12-22 (Malaysia time) at `5bb5726`. **Research only:** no test, app code or config was changed.

**Short answer:** the tests protect the app well, and most are useful. The money maths, saved data and accessibility tests are the strongest part. The suite's problems are size, repetition and a handful of flaky tests:

- About 510 unit tests are the same behaviour run again in Malay, and roughly 350 e2e tests repeat something a unit test already proves.
- Since 19 December, 13 of the 18 failed e2e runs failed only because of known flaky tests.
- 14 tests would have failed on every branch from 1 January 2027, with no code change. Fixed after the audit, in the same pull request.

## The five questions

| Question | Unit tests | E2e tests |
|---|---|---|
| Written to industry standards? | **Mostly.** Role queries and real user actions are the norm. Weak spots: real clocks and sleeps, class-name checks | **Mixed.** Good locators and a policy check on every test. Weak spots: one-time reads, no evidence kept from failures |
| Readable? | **Mixed.** Small files read very well. Large screen files don't, and 729 names are over 150 characters | **Poor to mixed.** Files of 2,000 to 3,400 lines, grouped by ticket number |
| Useful? | **Yes, mostly.** A minority only detect copy edits or can't fail | **Yes, mostly.** Layout, focus, touch and privacy tests catch what unit tests can't |
| Proper coverage, no overlap? | **Coverage good, overlap high.** 95.9% of statements run, but Malay reruns take 29% of test time | **Breadth good, overlap high.** Five blocks of tests take 38% of the time |
| Split correctly? | **Mixed.** Calculations are well split. Screens aren't, and helpers are copied into 60 to 70 files | **Poor.** Files follow issues, not behaviour |

A grade for every file is in the seven detailed reports:

| Report | Covers |
|---|---|
| [A](test-suite-audit/a-commitments-and-what-you-own.md) | Commitments, What you own |
| [B](test-suite-audit/b-map-salary-simulator-prefill.md) | Your map, Salary, Simulator, prefilled links |
| [C](test-suite-audit/c-tax-guides-education-articles.md) | Tax relief, guides, education pages, About, articles |
| [D](test-suite-audit/d-design-system-site-seo.md) | Design system, header and menus, language, SEO |
| [E](test-suite-audit/e-calculations-and-build.md) | The calculators, the assistant tool, build output |
| [F](test-suite-audit/f-e2e-features.md) | E2e for each feature |
| [G](test-suite-audit/g-e2e-site-wide-and-map.md) | E2e for the whole site and Your map |

## Scale

| | Unit | E2e |
|---|---|---|
| Tests | 4,845 (4 skipped on purpose) | 1,330 |
| Files | 227 | 31 |
| Lines, with helpers | 85,045 | 27,354 |
| One full run here (4 cores) | 4 min 14 s | 22 min 35 s |
| Summed test time | 505 s | 5,355 s |
| Slowest test | 3.8 s | 100 s |

The app itself is about 66,000 lines, so there are about 1.7 lines of test for each line of app. That isn't wrong by itself, but every change has to carry it.

**Where the time goes**

- **Unit:** the Malay (`.ms`) files hold 654 tests and 35% of the test time.
- **E2e:** `a11y`, `stress` and `site-menu` take 55% of the time with 26% of the tests.
- **CI shards are uneven:** the latest passing times were about 12.5, 5.5 and 17 minutes. Playwright splits by number of tests, not by how long they take [P4], so the slow files land together.

## Flakiness

### In CI

I read the jobs of all 733 runs of the Checks workflow and the logs of the 174 failed jobs.

- **20 times**, the same commit and the same job failed and then passed. That is proof of flakiness: 18 e2e, 2 unit.
- **Since e2e was split into shards (19 December):** 121 runs finished all three shards, and 18 failed. **13 of those 18 failed only on known flaky tests.** So about 1 run in 9 failed for no real reason.

For comparison, Google reports a flaky rate of about 0.15% and says tests start to lose value near 1% [G1]†. The rates aren't measured the same way, but the Ctrl-click test alone is far above that.

| Test | CI failures | Cause | State |
|---|---|---|---|
| Middle click on the language switch (#155) | 17, 12 of them alone | Two kinds. In 2 logs the address was read once while the new tab was still blank (**proven**). In most others no tab appeared within 5 s (**unknown**) | Open |
| Ctrl-click on the asset offer (#492) | 10, all alone | **Unknown.** It failed again with the scroll fix in place, so scrolling isn't the full answer. PR 494 adds diagnostics | Open |
| Simulator from the Tools menu | 1, reported again by the bug fix thread | **Found**, see below | Open |
| Tools panel at 2320px, 200% text | 1 | Probably measured before the fonts loaded | Open |
| Menu focus tests (`site-nav`) | 50+, 10 to 11 December | Keys sent while the page was still moving | Fixed |
| Tax relief, all by keyboard (#335) | 4 commits, 13 December | A closing list took focus back | Fixed |
| Your map, "300 ms after typing pauses" | 1 | A real timer raced the test | Test removed |

### Repeated here

| What | Result |
|---|---|
| Full unit suite, 3 times (one of them with a 2027 clock) | No random failures |
| Full e2e suite, once | All 1,330 passed |
| Simulator from Tools at 1280px, 8 browsers at once | **35 of 50 failed** |
| "A second finger on another tile" (`map-hold`) under the same load | 1 of 25 failed |
| Middle click, Ctrl-click and Tools panel under the same load | 0 of 25 failed, each |
| Timing-sensitive unit files with the processor kept busy | 1 of 503 failed: `seo-shells`, "builds again into an output folder", past the 5 s limit |

**The Simulator flake is explained.** The test clicks a card while the Tools panel is still sliding in. Playwright retries and scrolls the page as part of the retry, and React Aria closes an open menu when the page scrolls. The card is then gone. A recording of the page's events shows the scroll just before the menu closes. In a throwaway copy, waiting for the panel to stop moving first took it from 35 failures in 50 to none in 50. The What you own test at `e2e/what-you-own.spec.ts:429` opens the page the same way.

**No evidence is kept.** The config has no retries and `trace: "off"`, and CI uploads nothing when a test fails. That is why two flakes are still unexplained after 27 failures. Playwright recommends its trace viewer for CI failures [P1]†, and has a mode that keeps a trace only for failed runs [P3].

## What matters most

### 1. 14 tests fail from 1 January 2027

I ran the whole unit suite with the clock at 2 January 2027. Exactly 14 tests fail, all in `tests/calculator-tool.test.ts`. The tool rightly adds a "2027 rules aren't in yet" warning, and the tests don't expect it. Every branch goes red until this is fixed. The app is right; the tests read today's date. **Fixed after the audit:** the file now runs with the date set inside the latest rules' year.

I also ran 493 e2e tests with the browser at that date, and all passed. Pages that a test opens in a second window kept the real date, so those weren't covered.

### 2. High coverage, but data loss got through

I reproduced four cases in a browser where a person loses data. No test covers any of them:

| Case | Tracked |
|---|---|
| Commitments in two tabs: saving in one drops what the other added | #351 |
| Commitments: a saved line this version can't read is dropped at the next save, with no message | #351 |
| Salary: details cleared in another tab come back when this tab is edited | Not filed |
| Salary: a new amount is lost if the person follows a link within 0.3 s of typing it | Not filed |

What you own handles the first two and tests them well. This is the clearest sign that the number of tests isn't the same as protection: Commitments alone has 259 screen tests. All four have been passed to the thread fixing the code audit's findings.

### 3. Behaviour is tested twice for language

Three areas run every behaviour test in English and again in Malay: What you own and the Commitments checks (208 tests), Your map and the Simulator (224), and Tax relief (82). That is 514 tests and about 148 s, 29% of unit test time. Most check things language can't change, such as focus, saving and arithmetic.

Every string does need checking in both languages. The repo already has a better pattern: the Commitments prefill tests have 21 in English and 5 in Malay, and the Malay ones check the words.

### 4. The same behaviour is tested at up to four levels

The detailed reports map the pairs. The largest are the header and menus, dragging tiles, prefilled links (save and discard) and form journeys. About 150 feature e2e tests and 200 site-wide ones overlap with unit tests. Google's rough guide is about 80% narrow tests, 15% medium and 5% end to end [G1]†. Here e2e is 22% of the tests and most of the waiting.

These are candidates, not a delete list. Some pairs were matched by title only, and each needs a look at both sides first.

### 5. Some e2e grids multiply without adding information

| Block | Time here | What repeats |
|---|---|---|
| `stress.spec.ts:210` | 723 s | Light and dark, though the file says theme changes colours, not sizes; 113 cases where layout depends mainly on the number of digits |
| `site-menu.spec.ts:118` | 566 s | 34 pages × 840 widths for what is one header with about 8 different shapes |
| `a11y.spec.ts:766` | 308 s | Overlaps the keyboard walks at line 195 |
| `stress.spec.ts:681` | 254 s | 95 cases, for the same digit-count reason |
| `tax-walkthrough.spec.ts:156` | 199 s | 336 states in each of two tests |

Together that is 77 tests and 38% of all e2e time.

### 6. Some tests can't fail

I confirmed two by breaking them. Both still passed:

- `src/tax/test/commitments-cases.tsx:228` checks a figure is shown, but passes when the figure doesn't exist. Two more in `prefill-cases.tsx` (269, 313) use the same check.
- `src/site/SiteHeader.test.tsx:633` passes with its click removed, because the test before it leaves the setting behind.

Reading found about 40 more that can pass without checking anything, such as loops over a list that may be empty. Another 14 test chart wording that no page shows any more. Reports B, D, F and G list them.

### 7. The money maths is good, but its best evidence isn't used

- LHDN's own calculator results are saved in the repo (`docs/research/data/pcb-verification-cases.json`), and no tax test uses them. The figures compared by hand agree.
- The 4,169 "golden" cases come from a script that shares the app's tables and readings of the rules. They catch accidental changes, but can't catch a misread rule.
- One SOCSO test compares a table with itself (`tests/socso.test.ts:110`), and the "PPZ test vectors" for zakat are the project's own cases.
- The projection tests are the model to copy: a separate script, a freshness check and a case worked by hand.

### 8. Files, names and helpers make failures hard to read

- 22 test files are over 1,000 lines. The largest is `CommitmentsScreen.test.tsx`, at 3,578.
- 729 unit names and 159 e2e names are over 150 characters. Many carry review ids such as `QA316-1` that nothing in the repo explains.
- The same small text helper is defined in 70 files, and the page opener in 64. The e2e accessibility check has about a dozen copies whose rules now differ, so What you own is held to a stricter standard than the other pages.
- A second article will break about 6 unit tests, because they expect the Belanjawan article to be first.

Google's testing guide favours tests that are obviously correct when read, without loops and conditions, and a little repetition over clever sharing [G2]†. The copied setup code is a different matter: it has already drifted.

## Coverage

| Area | Statements | Branches |
|---|---|---|
| Everything measured | 95.9% | 89.5% |
| Calculators (`src/breakdown`) | 98.3% | 94.5% |
| Commitments | 99.8% | 94.4% |
| What you own | 99.4% | 95.7% |
| Salary | 99.5% | 95.1% |
| Tax relief | 99.5% | 90.5% |
| Your map | 98.6% | 93.0% |
| Simulator | 97.8% | 88.9% |
| Guides | 99.7% | 79.8% |
| Design system | 95.5% | 85.9% |

This is unit coverage only. It shows which code ran, not whether a test would notice it being wrong. Branch figures may read low, because the React Compiler adds branches of its own.

**Gaps worth closing**, besides the four data-loss cases:

- **Safari.** E2e runs in Chromium only, though touch dragging and sticky headers differ in Safari, which every iPhone uses.
- **The 50-entry limit on Tax relief**: its message and where focus goes.
- **Contrast of the prefilled-link band**, which no browser check covers.
- **Amounts shown on What you own's projections**: the tests work out the expected figure with the app's own code.
- **React Strict Mode.** Unit tests don't run under it. Turning it on is worthwhile and small: the code audit ran all 3,887 component tests that way and it exposed one real fault, now fixed (PR 495). That thread is making the change.

## What to keep

- Calculators: every row of the EPF table, the tax table rebuilt from its brackets, and the projection's separate check.
- Prefilled-link parsing (`src/prefill/link.test.ts`): 151 cases in 5 ms, each with its reason. The model for the rest.
- Saved data: older tabs, unreadable items and full storage in What you own and Tax relief.
- The "never advises" checks on guides and wording, which prove they can catch a bad line.
- E2e: the policy check on every test, privacy of links, visible focus, touch and scroll, printing, and column layout.

## Suggested order

1. **Done:** fix the clock in `tests/calculator-tool.test.ts`.
2. **Keep evidence of CI failures** (a trace and the report), then fix the known flakes. The Simulator's cause and part of the language switch's are known.
3. **Done:** repair the tests that can't fail, and reset page state after every test (`src/design-system/test/setup.ts`).
4. **Done:** add LHDN's results as a small table test (`tests/lhdn-calculator.test.ts`).
5. **Done:** trim the five e2e blocks, and rebalance the shards.
6. **Done:** write a one-page testing standard ([docs/testing.md](../testing.md)): which level owns what, how Malay is checked, naming, and fixed dates. **Done:** apply it to the Malay reruns: 271 of 518 only repeated behaviour and now run once, in English (`src/site/test/in-english.ts`). **Done:** remove the browser tests that repeat the screen tests on Tax relief, 31 of 60, What you own, 46 of 81, Commitments, 58 of 124, the header and menus, 219 of 270, Your map, 159 of 230, prefilled links, the education pages and articles, 67 of 83, the tax walkthrough and the Simulator, 28 of 55, the language switch, 34 of 40, accessibility, 107 of 165, stress, 43 of 62, and Salary's layout, 10 of 18. The two-column pages' tests are left to the new layouts (#523 to #530), which replace them. **Done:** split 8 big unit test files by what they check, into 22, and Commitments' two, into 12; Your map's drag cases into 3, `e2e/headers.spec.ts` into 3, What you own's three files of cases into 8, the Simulator's into 2, and What you own's, Commitments' and Tax relief's browser tests into 3 each. **Done:** the copied e2e helpers: one axe check, one way to seed saved data, one clock and one wait, each in `e2e/`. **Done:** the unit tests' copied helpers: opening a page, reading its text and finding English left on a Malay page are one helper each, in `src/site/test/` and `src/design-system/test/text.ts`.
7. **Done:** a small Safari (WebKit) run for touch, layout and focus, of the browser tests tagged `@safari`. It can't hold or swipe, so Your map's press and hold still needs a real iPhone.

On retries: a retry would hide the flakes unless CI also reports them. Playwright marks a test that passes on retry as "flaky" and can still fail the run for it [P2]. I'd keep retries off until step 2 is done.

## How this was done

- **Reading:** seven readers split the suite and read every test file in full. The files they only skimmed are named in each report. I checked the main claims by running them.
- **Unit runs:** Vitest 5 on 4 cores. Coverage used the V8 provider in a copy outside the repo. The 2027 run used `faketime`.
- **E2e runs:** Playwright 1.63 with Chromium against a production build. The full run used 4 workers and the repeats used 8, which is more than CI's 2, to imitate a slow machine.
- **CI history:** GitHub's API, all 733 runs to 22 December. "Known flaky" means the four open tests in the table above.
- **Counts** of patterns in code come from searches and are approximate. Estimates of how many tests could go are judgement.

**Not done:** mutation testing across the suite, which would show how many tests really notice a broken line; and any run in Safari or Firefox.

## Sources

Official sites for Playwright, Testing Library, Vitest and Google's book were blocked in this session. Items marked † were read as search extracts, not full pages. The others were read in the installed packages.

- **[P1]†** Playwright, [Best practices](https://playwright.dev/docs/best-practices): assertions that wait, against `isVisible()`, which doesn't; the trace viewer for CI failures.
- **[P2]** Playwright 1.63, `types/test.d.ts:1258`: `failOnFlakyTests`. See also [Retries](https://playwright.dev/docs/test-retries).
- **[P3]** Playwright 1.63, `types/test.d.ts:7155-7180`: trace modes, including `retain-on-failure`. `playwright-core/types/types.d.ts:5729`: "Tests that wait for time are inherently flaky."
- **[P4]** Playwright 1.63, `lib/runner/index.js:2463`: shards are cut by number of tests.
- **[T1]†** Testing Library, [About queries](https://testing-library.com/docs/queries/about/) and [user-event](https://testing-library.com/docs/user-event/intro/): role queries first, and user-event over `fireEvent`.
- **[V1]†** Vitest, [Mocking dates](https://vitest.dev/guide/mocking/dates): `vi.setSystemTime` for tests that depend on the date.
- **[G1]†** *Software Engineering at Google*, [chapter 11](https://abseil.io/resources/swe-book/html/ch11.html): flaky rates and the rough 80/15/5 mix.
- **[G2]†** *Software Engineering at Google*, [chapter 12](https://abseil.io/resources/swe-book/html/ch12.html): no logic in tests, and descriptive tests over fully shared ones.
- **[R1]** React Aria, `overlays/useCloseOnScroll` in the installed package: menus close when the page scrolls.
