# C. Tax, guides, education, about, articles, routes, router, not-found, showcase

> Part of the [test suite audit](../test-suite-audit.md), 2026-12-22, at 5bb5726. Written from reading the code. **Checked afterwards:** Finding 2 was confirmed afterwards: the first of the three assertions still passes when it asks for a figure that doesn't exist.

Slice: 57 test files (14,276 lines) plus 7 shared tax case files (3,685 lines) and 5 guide helper files (939 lines). 833 tests, 91.5 s summed test time, of 4,845 tests and 505 s for all unit tests (the timing run). `file:line` references are at 5bb5726. Paths are under `src/` unless they start with `e2e/` or `tests/`. "Fact" is what the code says; "Judgement" is mine.

**Read in full:** every test file in the slice, the tax case files, `guides/test/*`, `design-system/test/setup.ts`. **Skimmed for overlap only, as asked:** `e2e/tax-relief`, `tax-walkthrough`, `education`, `articles`, `article-layout`, `about`. **Part-read:** `site/test/wording-walk.ts` (first ~230 lines), and source files, read only where needed to check a claim. Nothing was run, so claims about what a test would do come from reading it.

## Verdict

**1. Standards: good engineering, mixed convention.** Isolation, fixed clocks, `user-event` and role queries are the norm (about 635 `ByRole` calls), and money expectations are often worked by hand. The weak spots are 229 `querySelector` calls, about 90 `[data-…]` selectors in the tax tests, some expected values taken from production code, and three assertions that can't fail.

**2. Readable: mixed.** Comments give reasons and most setups are short. But 103 of 833 full test names are over 150 characters, 76 carry a review id (CR329-1, QA439-1, PM330-2), and several screen tests run 80 to 130 lines through many behaviours.

**3. Useful: high for calculation, storage and the legal guard rails; mixed for page copy.** The tax engine tests are the best part of the slice. Much of the guide suite is change-detection: a wording, date or source edit needs matching edits in several tests.

**4. Coverage and overlap: coverage is broad, overlap is the main cost.** 82 tax screen cases run whole in English and again in Malay (25.4 s and 26.1 s, 56% of the slice's time), though most of what they check doesn't depend on language. The main journeys then run again in Playwright, in both languages. Few real gaps; the clearest is the full (50-entry) list.

**5. Fragmentation: mixed.** Splitting the tax screen by feature works. `calculate.test.ts` (1,287 lines) and `storage.test.ts` (888) are partly organised by ticket. The guide pages have the opposite problem: near-identical templates copied per page. The CI-workflow tests sit in `src/about`.

## Per file

G = Good, M = Mixed, P = Poor. For "overlap", Good means little overlap. "Split" is whether the file is cut in the right place. Case-file tests are counted in the files that run them.

| file | tests/lines | std | read | useful | overlap | split | note |
|---|---|---|---|---|---|---|---|
| tax/calculate | 67/1287 | G | M | G | M | M | Hand-worked golden cases; too many concerns in one file |
| tax/sweep | 35/301 | G | G | G | G | G | Independent recomputation; one of the best files |
| tax/storage | 38/888 | G | M | G | M | M | Strong forward-compatibility tests; grouped partly by ticket |
| tax/reliefs | 29/394 | M | M | M | G | G | Several tests check a helper defined in the test file |
| tax/lines | 19/368 | G | M | G | M | G | Expected offers partly derived from `reliefsFor` (94-106) |
| tax/first-home | 31/379 | G | G | G | M | G | Pins literals as well as the formula |
| tax/figures | 10/220 | M | G | M | G | G | Two tests compare `yearFigures` with its own parts |
| tax/own | 5/145 | G | G | G | M | G | Small and clear |
| tax/year | 9/137 | G | G | G | M | G | Precise date and blocked-storage tests |
| tax/TaxReliefScreen | 21/587 | M | M | G | M | M | Whole-page text test at 123; good focus tests at 495-586 |
| tax/TaxReliefScreen.ms | 8/335 | M | M | M | P | M | Repeats the English file by hand, not by the shared cases |
| tax/…paid (+ .ms) | 12+12/109+131, cases 543 | M | M | G | P | G | Good focus and removal tests, run twice |
| tax/…other (+ .ms) | 8+8/79+102, cases 431 | M | M | G | P | G | Clear rules; heavy sheet walks |
| tax/…answers (+ .ms) | 11+11/117+140, cases 623 | M | P | G | P | M | 120-line donation test (266); class check (231) |
| tax/…commitments (+ .ms) | 15+15/69+90, cases 635 | M | M | G | P | G | Slowest file; one assertion can't fail (228) |
| tax/…first-home (+ .ms) | 11+11/52+75, cases 563 | M | M | G | P | G | Class check (204) |
| tax/…own (+ .ms) | 15+15/41+47, cases 499 | M | M | G | P | G | The only Malay twin with no English-leak check |
| tax/…prefill (+ .ms) | 10+10/40+64, cases 391 | M | M | G | P | G | Two assertions can't fail (269, 313) |
| guides/SavingsPage | 25/824 | M | P | M | M | M | Valuable legal guards mixed with copy pinning |
| guides/SavingsPage.ms | 5/302 | M | M | G | M | G | Useful leak check; slow first test (1.07 s) |
| guides/ReliefsPage | 14/476 | M | M | M | P | M | One test pins about 130 lines of copy (71-199) |
| guides/ReliefsPage.ms | 4/191 | M | M | M | P | G | Shared page template |
| guides/ReliefsPage.example | 2/173 | G | M | G | G | G | Proves no figure is typed into copy |
| guides/relief-example | 6/108 | G | M | G | M | G | Literals plus a cross-check |
| guides/InterestPage | 15/374 | M | M | M | P | M | Pins warning counts for every guide (223-228) |
| guides/InterestPage.ms | 4/163 | M | M | M | P | G | Shared page template |
| guides/InterestPage.example | 3/56 | G | G | G | G | G | Small and to the point |
| guides/CcrisPage | 12/270 | M | M | M | P | G | Shared page template |
| guides/CcrisPage.ms | 4/160 | M | M | M | P | G | Shared page template |
| guides/CheckFirmPage | 21/471 | G | M | G | M | G | Both languages in one file; no leak check |
| guides/TaxWalkthrough | 24/513 | M | M | M | M | M | Follows `phaseMs` and classes; e2e owns movement |
| guides/tax-scene | 19/304 | M | M | M | G | G | Some geometry uses the source's constants |
| guides/tax-walkthrough | 15/276 | G | M | G | G | G | Independent bands; checks copy claims are true |
| education/EducationPage | 44/524 | M | M | G | M | M | `describe.each` is good; four other concerns also here |
| education/EducationPage.ms | 10/198 | M | G | G | M | G | Reasonable Malay-only file |
| education/EducationPage.data | 4/262 | G | M | G | G | G | Changed data must change the page; excellent |
| education/EpfAccounts | 11/214 | M | M | G | G | G | Stale "unopened" name and comments |
| about/AboutPage | 26/438 | M | M | M | M | M | Dead branch; brand, footer and repo-scan tests mixed in |
| about/AboutPage.ms | 10/238 | G | M | G | G | G | Strong "never stand in English" table |
| about/merge-gate | 9/131 | M | M | G | G | P | CI workflow tests, in the wrong folder |
| about/wording | 1/15 | G | G | G | G | M | Fine; could live with the About tests |
| articles/ArticleLayout | 8/272 | M | G | G | M | G | Class checks (106-109, 242-249) |
| articles/ArticlePage | 10/190 | M | G | G | M | G | Tied to the one real article |
| articles/ArticlesPage | 9/225 | M | G | G | M | G | The real-list test breaks at the second article |
| articles/markdown | 31/112 | G | G | G | G | G | Clean table test; a few error paths missing |
| articles/tree | 8/97 | G | G | G | M | G | Clear |
| routes/ms | 34/360 | M | M | G | M | M | Good invariant; two tests check its own helper |
| router | 2/30 | G | G | G | G | G | Model test |
| not-found/NotFoundScreen | 6/58 | G | G | G | G | G | Small; Malay is in `routes/ms` |
| showcase/ArrangePatterns | 1/54 | M | M | M | G | G | A development page; low stakes |

## Findings

### 1. The whole tax screen suite runs twice for language
**Fact.** Seven case factories run in English and Malay: 82 cases each way, 25.4 s and 26.1 s. Most assert things language can't change: refund sen, saved records, focus. Examples: `tax/test/paid-cases.tsx:461` (two tabs), `:526` (storage blocked), `commitments-cases.tsx:484` (focus return), `:445` (nothing dropped), `prefill-cases.tsx:242` (ids after Replace), `own-cases.tsx:407,426` (answer kept with a link).
**Fact.** Playwright repeats the main journeys, also in both languages: 24 tests in `e2e/tax-relief.spec.ts` loop over both paths.
**Why it matters.** Every new tax behaviour costs two unit runs, and one behavioural bug gives two unit failures and often two e2e failures.
**In its defence.** Sharing one factory is much better than copying the tests, and separate files are needed because React Aria keeps its first string table. The Malay run does catch missing words and wrong `/ms` links.
**Direction.** Run behaviour once. In Malay, keep one render per distinct page state for words, links, leaks and axe.
**Confidence** high on the facts, medium on how many can go. **Affected:** 82 Malay tests; I'd expect roughly 50 to 60 to be candidates.

### 2. Three "a figure is shown" assertions can't fail (six runs)
**Fact.** `sen()` returns `querySelector(…)?.getAttribute(…)` (`commitments-cases.tsx:169-170`, `prefill-cases.tsx:113-114`). If the figure is missing it returns `undefined`, and `expect(undefined).not.toBeNull()` passes. Used at `commitments-cases.tsx:228`, `prefill-cases.tsx:269` and `prefill-cases.tsx:313`.
**Why it matters.** The first is the only check behind "the rest of the page works" when there are no commitments. The result card could vanish and it would pass.
**Direction.** Assert the expected sen, as neighbouring tests do.
**Confidence** high, from reading; not run. **Affected:** 3 cases, 6 runs.

### 3. Publishing a second article will break tests that have found no bug
**Fact.** The loader sorts newest first (`articles.ts:487-489`), and tests take the first item as "Belanjawan 2027":
- `articles/ArticlesPage.test.tsx:65-66` expects no other entry; `:94` reads `articles[0]`.
- `articles/ArticlePage.test.tsx:70,93` compares the Belanjawan page with `articlePages(…)[0]`.
- `routes/ms.test.tsx:61` takes the Malay title from `articles[0]`.
- `e2e/articles.spec.ts:12` does the same.

**Why it matters.** Adding content is a routine act. It should not turn the suite red in four files. `ArticlesPage.test.tsx:137-225` already shows the better way, with made-up articles.
**Direction.** Look the article up by slug, and test the list with fixtures.
**Confidence** high for a newer article. **Affected:** about 6 unit tests, plus e2e.

### 4. Guide tests pin copy, dates and site-wide totals in many places
**Fact.**
- Interest's test pins the number of overdue sources across **all** guides: 37, 10, 5, 4, 16, 2 (`guides/InterestPage.test.tsx:223-228`). A source added to Savings fails the Interest file.
- The footer's full sentence is written out in `guides/InterestPage.test.tsx:350`, `ReliefsPage.test.tsx:444`, `education/EducationPage.test.tsx:506`, all four guide `.ms` files (for example `CcrisPage.ms.test.tsx:140`) and `site/wording.test.ts`. The Malay link table is repeated too.
- "Page updated …" is a literal in nine places (for example `CcrisPage.test.tsx:235`, `AboutPage.test.tsx:314`).
- "Word for word" tests compare wording modules with the copy document, and page tests then compare the page with the module (`ReliefsPage.test.tsx:71-199`, `CheckFirmPage.test.tsx:88-135`, `InterestPage.test.tsx:68-108`).

**Why it matters.** Failures mostly mean "someone edited copy", which teaches people to update expectations without reading them.
**In its defence.** For a site that must not give advice, holding the words to a reviewed document is a sound control. The problem is the repetition, not the control.
**Direction.** Check copy against the document once, by table. Give the footer, source totals and dates one owner each.
**Confidence** high. **Affected:** about 40 tests.

### 5. One page template is hand-copied across guide files
**Fact.** `CcrisPage.ms`, `InterestPage.ms` and `ReliefsPage.ms` have the same four tests in the same order: reads in Malay, sources, link and title, footer. 27 files define their own `visit()`, 31 their own `norm`, and 13 their own `ENGLISH` leak list. `guides/test/page.tsx` exists, but only `CheckFirmPage` and `EpfAccounts` use it.
**Why it matters.** The copies have drifted: the tag lists used to space out text differ between files. And one twin lost its check: `TaxReliefScreen.own.ms` has no leak check, while the other six tax twins do.
**Direction.** One shared page harness and one table-driven "every guide page" suite; keep only what is particular to each guide in its own file.
**Confidence** high. **Affected:** about 45 tests.

### 6. The same rule is asserted at three or four levels
**Fact.** See the overlap map. The donation golden case, for example, is in `calculate.test.ts:464`, `answers-cases.tsx:199` (twice) and `e2e/tax-relief.spec.ts:700` (twice).
**Judgement.** One screen test proving the wiring is right. Repeating each edge case (the RM35,000 line, OKU with TP1, price bands) on the screen isn't.
**Direction.** `calculate`, `first-home` and `lines` own the numbers; the screen owns one example per feature; e2e owns keyboard, reload, layout and policy.
**Confidence** high on overlap, medium on the cut. **Affected:** about 25 cases.

### 7. Several tests are long walks through many behaviours
**Fact.** `answers-cases.tsx:266` (120 lines), `:386`, `:471`; `commitments-cases.tsx:275`; `first-home-cases.tsx:241`; `TaxReliefScreen.test.tsx:123`; `SavingsPage.test.tsx:287` (116 lines) and `:712` (110 lines). These include the slowest tests in the slice (1.50 s and 1.13 s).
**Why it matters.** The first failure hides the rest, and the name can't say what broke.
**Direction.** Split by behaviour, starting later states from saved data and not by clicking through again. Splitting after finding 1 keeps the time down.
**Confidence** high. **Affected:** about 12 cases, more counting twins.

### 8. Some expected values come from the code under test
**Fact.**
- `figures.test.ts:120-122,140-144` expects `yearFigures` to equal `workOut(…)`, which it calls. That checks wiring, not a figure.
- `EducationPage.test.tsx:227-233,239-251,293-299` builds expected rows with `exampleRows` and `exampleBands`, which the page also uses. Literal rows at 215, 234 and 260 soften this; the EIS rows have none.
- `TaxWalkthrough.test.tsx:289-311` takes timings from the implementation's `phaseMs`, and says so.
- `reliefs.test.ts:71-85` defines `unmappedKinds`, then tests it at 332-373. `routes/ms.test.tsx:78-93` defines `twinProblems` and tests it at 157-201. A positive control is fair; full suites for a test helper are a sign it should be production or shared code.

**Direction.** Add at least one literal per rule.
**Confidence** high. **Affected:** about 12 tests.

### 9. Selectors and classes tie some tests to markup
**Fact.** Tax tests read `data-figure`, `data-sen`, `data-line`, `data-limit` and `data-own` throughout. Class checks: `answers-cases.tsx:231-232` and `first-home-cases.tsx:204` (`whitespace-nowrap`), `TaxWalkthrough.test.tsx:110,115,219-220,233-234` (`font-semibold`, `bg-*`), `ArticleLayout.test.tsx:106-109,242-249`.
**Judgement.** `data-sen` is a reasonable contract for money: exact and free of formatting. The class checks are weaker, because happy-dom applies no Tailwind and e2e already measures the real result (`e2e/tax-relief.spec.ts:956`, `e2e/article-layout.spec.ts:78`).
**Direction.** Keep `data-sen`; prefer regions and rows by role around it; leave layout classes to e2e.
**Confidence** high. **Affected:** about 6 tests for classes.

### 10. Names, stale notes and a dead branch
**Fact.**
- Review ids and dated owner notes appear in names, such as `own-cases.tsx:309` "(Atif, 2026-12-21)".
- `education/EpfAccounts.test.tsx:79` is named "…then its voluntary pages, unopened", but asserts at 93 that none is unopened. The comments at 71 and 149 are stale the same way.
- `AboutPage.test.tsx:141-144` handles `WHO === null`; `who.ts` is now filled in, so that branch never runs. `AboutPage.ms.test.tsx:120-127` is the same.
- `ArticleLayout.test.tsx:54,153` and `ArticlePage.test.tsx:21` say jsdom; the environment is happy-dom.
- Word fields declared for the cases but never read: `prefill` `toCheck`, `commitments` `year`, `first-home` `heading`, `answers` `pcbYear`.

**Direction.** State the rule in the name; put the ticket in a comment.
**Confidence** high. **Affected:** 76 names, 5 or 6 stale spots.

### 11. Two files hold tests that belong elsewhere
**Fact.** `about/merge-gate.test.ts:77-130` parses every GitHub workflow by starting `bun`, and pins the last CI step's exact text by regex and again by value. `AboutPage.test.tsx` also holds brand-document checks (82-104), a scan of all of `src/` (215-239) and footer tests for five other pages (352-382).
**Direction.** Move CI and repo-hygiene checks to `tests/`; let the footer's own test own its link.
**Confidence** high. **Affected:** about 14 tests.

## Overlap map

| Behaviour | Places | Suggested owner |
|---|---|---|
| Tax screen behaviour, English and Malay | each `tax/test/*-cases.tsx`, run by two files | English run; Malay keeps words, links, leaks |
| Year choice kept, link's year | `year.test.ts:69-136`; `TaxReliefScreen.test.tsx:317,349`; `.ms:251`; `prefill-cases.tsx:316-362`; `e2e/tax-relief:138,1665` | `year.test`, one screen test, one e2e |
| Filing-season default | `year.test.ts:19`; `TaxReliefScreen.test.tsx:358`; `.ms:281`; `e2e/tax-relief:187` | `year.test`, one screen test |
| RM7,000 insurance golden | `calculate.test.ts:204`; `paid-cases.tsx:215` | both, screen once |
| Sports RM1,800 over the limit | `calculate:246`; `paid-cases:274`; `e2e/tax-relief:380` | `calculate`, e2e |
| s.49 EPF spill | `calculate:313,402`; `paid-cases:383,496`; `e2e/tax-relief:380` | `calculate`, one screen case |
| Donation golden, RM2,011.50 | `calculate:464`; `answers-cases:199`; `e2e/tax-relief:700` | `calculate`, one screen case |
| RM35,000 line | `calculate:489`; `answers-cases:241`; `relief-example.test.ts:33-39` | `calculate`; the guide keeps its own example |
| TP1 | `calculate:670,692`; `answers-cases:386,454`; `e2e/tax-relief:700,2019` | `calculate`, one screen case |
| Zakat by payroll or self | `calculate:840,853`; `answers-cases:471`; `e2e/tax-relief:794` | `calculate`, one screen case |
| Zakat counted once; on TP1 | `calculate:740,942`; `answers-cases:523,548` | `calculate` |
| OKU, alimony, dental | `calculate:1093,1231,1151,1024`; `other-cases:283,320,365,203`; `e2e/tax-relief:1766` | `calculate`, one screen case each |
| Married example, RM1,007 | `lines.test.ts:309`; `commitments-cases:232` | both, screen once |
| Reused line id drops the answer | `lines.test.ts:161`; `commitments-cases:396` | `lines` |
| First-home bands and estimate | `first-home.test.ts:142-160,329-352`; `first-home-cases:175,394,459,497`; `e2e/tax-relief:1332` | `first-home`, one screen case, e2e |
| Clear saved details; two tabs | `storage.test.ts:220,267,363,701`; `paid-cases:438,461` | `storage` |
| Guide footer | `EducationPage.test.tsx:499`; `ReliefsPage:444`; `InterestPage:350`; `SavingsPage:549`; four guide `.ms` files; `site/wording.test.ts` | one footer test per language |
| Titles after navigation | `EducationPage:427-485`; `AboutPage:384-437`; `e2e/education:108`; `e2e/about:42` | e2e for the journey, one unit test for "no title on the way" (the recorder is copied in both files) |
| Malay title, links under `/ms` | `routes/ms.test.tsx:238` (all pages); each guide `.ms` file, e.g. `CcrisPage.ms:122` | `routes/ms` |
| Byline | `tree.test.ts:73-96`; `ArticlePage:76,141`; `ArticleLayout:98,226` | `tree` |
| Golden fixture not shipped | `AboutPage.test.tsx:215`; `e2e/about:70` | e2e, which checks the real build |
| About's sections and case count | `AboutPage.test.tsx:116,204`; `about/wording.test.ts`; `e2e/about:20` | unit; e2e keeps the policy check |

**Not wasteful:** axe in both. Unit axe checks names and structure on many states; e2e adds real layout and both themes. `ArticlePage.test.tsx:91` against `e2e/articles:21` is similar: one checks the app against the shell, the other the built file.

## Gaps

Each was searched for by name or message across `src`, `tests` and `e2e`.

1. **The 50-entry limit on the tax screen.** At the limit, Add is replaced by a message and focus moves to it (`tax/PaidInYear.tsx:269-275`, `tax/TaxReliefScreen.tsx:269`). Only storage's cut-off is tested (`storage.test.ts:157`). What you own has this very test (`what-you-own/test/page-cases.tsx:765`).
2. **English left on two Malay page states.** No leak check runs on "From What you own" (`tax/TaxReliefScreen.own.ms.test.tsx`), or in `guides/CheckFirmPage.test.tsx` for `/ms/check-a-firm`. Both do compare expected Malay text.
3. **The article renderer's safety guards.** `articles/element.ts` refuses bad tag names, `style` and `on…` attributes. No test triggers either error.
4. **Markdown error paths.** Untested in `articles/markdown.ts`: an unmatched `]` (line 102) or `[` (86), a row not ending in `|` (110) or starting with one (184), a list line that isn't an item (161), and Windows line endings (122).
5. **Hard-coded English in a component.** The leak check only finds strings that exist in a wording module (`site/test/wording-walk.ts`), so a literal typed into JSX could pass it. The short word blacklists help a little. This is a limit of the method, not a missing test.

## Keep

- `tax/sweep.test.ts`: recomputes from the year files over many salaries, both sides of the rebate line, with guards that cases were found. 35 tests in 0.76 s.
- `tax/calculate.test.ts` golden cases (80-122, 464): worked by hand, with the arithmetic shown.
- `tax/storage.test.ts:228-264,552-623,646-679`: an older tab must not erase a newer build's data or another tab's answers. Rare and valuable.
- `tax/year.test.ts:97-136`: blocked and full storage, including the subtle older-value case.
- `education/EducationPage.data.test.tsx`, `ReliefsPage.example`, `InterestPage.example`: change the data and require the page to change. A strong guard against typed figures.
- `guides/tax-walkthrough.test.ts:80-153,214-242`: independent tax bands, agreement across modules, and a check that the copy's claims are true.
- `SavingsPage.test.tsx:608-822`: no advice, no firm names, no ranking, with positive controls. This protects ADR-0001.
- `AboutPage.ms.test.tsx:168-231`: the owner's English never stands in for missing Malay.
- `paid-cases.tsx:289,324` and `commitments-cases.tsx:484`: focus after edit, remove and cancel.
- `router.test.ts` and `markdown.test.ts:68-99`: short, clear models for the rest.

## Flakiness risks

Low overall. I found no real network use, arbitrary sleeps or random data. The slowest test took 1.50 s against Vitest's default 5 s limit (no `testTimeout` is set).

| Where | Mechanism | Risk |
|---|---|---|
| `commitments-cases.tsx:275`, `answers-cases.tsx:266`, `paid-cases.tsx:215` | Long walks at 1.0 to 1.5 s; a CI machine 3 to 4 times slower would reach the limit | Medium |
| `about/merge-gate.test.ts:63-75` | Starts `bun` several times; needs it on the path and spare CPU | Low to medium |
| `guides/SavingsPage.test.tsx:459` | Resets `location.hash` inside the test, so a failure leaks it to later tests | Low |
| `guides/TaxWalkthrough.test.tsx:268-271,503` | Steps fake timers in 5 ms slices against real component timings | Low |
| `tax/TaxReliefScreen.test.tsx:22-26` and five case files | Clear `localStorage` but rely on `clear()` to forget the year in `sessionStorage` | Low |
| All `.ms` files | React Aria keeps its first string table, so they need Vitest's per-file isolation. Turning isolation off for speed would break them | Low now |
| `EducationPage.test.tsx:460-484`, `AboutPage.test.tsx:386-404` | Replace `document.title`'s property; restored in `finally` | Low |

Content edits (findings 3 and 4) will cause more red runs here than timing will.
