# D. src/design-system, src/site, src/seo

> Part of the [test suite audit](../test-suite-audit.md), 2026-12-22, at 5bb5726. Written from reading the code. **Checked afterwards:** Gap 3 was reproduced afterwards: leaving Salary within 300 ms of typing loses the last value. Finding 3's leaked state was confirmed: the Malay display test still passes with its click removed.

Read-only audit of 61 test files, about 937 test cases, about 36s of summed test time (the timing run). Paths are short: `site/` = `src/site/`, `ds/` = `src/design-system/`, `seo/` = `src/seo/`. Line numbers are at 5bb5726. "Fact" is what the code says; anything called a judgement is mine.

**Read in full:** every test file in the slice, the helpers in `site/test` and `ds/test`, `seo/wording-check.ts`.
**Skimmed for overlap only:** e2e site-header, site-menu, site-nav, language, a11y, projection-chart, address, pick-list.
**Not read in full:** `seo/pages.ts`, `LanguageSwitch.tsx`, `DisplaySettings.tsx`, most other component sources, and most of `routes/ms.test.tsx`.

## Verdict

**Standards: Good in the design system, Mixed in the site header tests.** Queries are role and label first, user-event is the norm, and axe runs per component, as `.claude/rules/design-system.md` asks. The weak points: about 200 lines in 30 files mention class names, whole-app renders are used where a component or a pure function would do, SiteNav hover timing depends on the real clock, and one test is vacuous because state leaks into it.

**Readable: Mixed.** Bodies are mostly clear and comments give reasons. Names are often 150 to 250 characters with review codes (`QA122-2`, `CR324-6`, `PM166-1`) that mean nothing without the tracker. Several tests check ten or more things.

**Useful: Good overall, with a tail of low-value tests.** NumberField, MoneyField, SiteNav, `twinHref`, the focus hooks, the Malay wording checks and the generic page-registry rules would all catch real regressions. The tail is per-page copy pins, geometry snapshots, class strings and "every page" tests whose page list is out of date.

**Coverage without overlap: Poor for the header and menu, Good elsewhere.** Marking, menu keyboard, hover, Edit details, display choices and the language link are each tested at two or three levels, often once per page and per language. SiteHeader and SiteMenu are 131 tests and 16.8s, 47% of the slice's time.

**Fragmentation: Mixed.** The repo's one-test-file-per-component rule mostly holds. `SiteHeader.test.tsx` (1,062 lines) mixes six concerns, three design-system files bundle several components, and one hook has a second file named after a review round.

## Per file

Grades: G = Good, M = Mixed, P = Poor. For "overlap", G means little overlap.

| File | Tests / lines | Std | Read | Useful | Overlap | Split | Note |
|---|---|---|---|---|---|---|---|
| site/SiteHeader | 92 / 1062 | M | P | M | P | P | 9.7s. Whole app per case; copied Tools blocks; leaked motion state; the past CI flake |
| site/SiteMenu | 39 / 414 | M | P | M | P | M | 7.1s. One 107-line test; magic slices; repeats site-menu.spec |
| site/LanguageSwitch | 66 / 276 | G | M | G | M | G | Excellent `twinHref`; "every page" list is stale |
| site/LanguageSwitch.off | 12 / 75 | M | G | G | G | G | Guards the off switch; one old class string, one magic count |
| site/DisplaySettings | 16 / 162 | G | M | M | P | G | Same choices checked in six other places |
| site/HeaderLogo | 11 / 109 | G | G | G | M | G | Good focus and title checks; stale page list |
| site/labels-from-wording | 9 / 243 | G | M | G | M | G | Marks words to prove labels come from wording |
| site/malay-wording | 22 / 665 | G | M | G | G | M | Strong, self-checking, heavy to maintain |
| site/react-aria-strings.control | 4 / 96 | G | G | G | G | G | Proper negative control |
| site/language | 7 / 58 | M | G | M | G | G | Compares every day 2024-2030; a finished migration's guard |
| site/useHeadingFocus | 6 / 88 | G | G | G | G | G | Keep |
| site/page-language | 12 / 266 | M | M | G | M | M | Good re-render test; one tests its own local Footer |
| site/words-only | 3 / 147 | M | M | M | G | G | A lint rule over source text; sees only literal `href=` |
| site/wording | 11 / 178 | M | M | M | G | G | React Aria table comparison is strong; copy pins are not |
| site/saved-language | 15 / 79 | G | G | G | G | G | Keep |
| seo/malay-pages | 84 / 316 | G | M | G | M | G | Good twin and hreflang rules |
| seo/pages | 165 / 1013 | M | M | M | M | P | Valuable generic rules buried in per-page copy pins |
| ds/components/SiteNav | 44 / 871 | M | M | G | M | M | Best interaction tests; tight timing margins |
| ds/components/NumberField | 23 / 345 | G | G | G | G | G | Keep |
| ds/components/Menu | 7 / 137 | G | G | M | M | G | Part library; "choosing the chosen size" is ours |
| ds/components/Drawer | 12 / 206 | G | M | M | P | G | Close and focus repeated in e2e |
| ds/components/Select | 5 / 81 | G | G | M | M | G | Mostly library, says so |
| ds/components/ThemeSwitcher | 12 / 188 | M | M | M | M | G | Twin of MotionSwitcher |
| ds/components/MotionSwitcher | 10 / 153 | M | M | M | M | G | Twin of ThemeSwitcher |
| ds/components/Dialog | 6 / 95 | G | G | M | M | G | Escape and focus are library behaviour |
| ds/components/RadioGroup | 7 / 88 | M | G | M | G | G | Click and arrows are library behaviour |
| ds/components/TextField | 6 / 88 | G | G | M | G | G | Label, description and error wiring is ours |
| ds/components/Button | 8 / 122 | M | G | M | G | G | Enter, Space, disabled are library; 7 class lines |
| ds/components/LayoutFeedback | 10 / 168 | G | M | G | G | P | Six components in one file |
| ds/components/Switch | 4 / 56 | G | G | M | G | G | Mostly library |
| ds/components/Checkbox | 5 / 58 | G | G | M | G | G | Mostly library |
| ds/patterns/ProjectionChart | 27 / 721 | M | M | G | G | M | Hand-worked figures; also reads styles.css as text |
| ds/patterns/MoneyField | 14 / 235 | G | G | G | G | G | Keep |
| ds/patterns/Tile | 16 / 401 | P | M | M | G | M | 47 class-name lines, the most in the slice |
| ds/patterns/ResultFigure | 13 / 193 | G | G | G | G | G | Keep: announcements |
| ds/patterns/BentoGrid | 7 / 352 | M | M | M | G | G | ResizeObserver stub written three times |
| ds/patterns/Amounts | 9 / 187 | M | G | G | G | P | Three components in one file |
| ds/patterns/TwoColumnPage | 14 / 259 | M | M | M | M | G | 12 class lines stand in for layout |
| ds/patterns/TermHint | 2 / 65 | G | G | G | G | G | |
| ds/patterns/BreakdownBar | 7 / 130 | M | G | G | G | G | |
| ds/patterns/Measures | 11 / 300 | M | M | G | G | P | Three components; import mid-file |
| ds/patterns/ReliefMarks | 4 / 65 | M | G | M | G | G | |
| ds/patterns/MiniCurve | 7 / 114 | G | G | G | G | G | Hand-worked numbers |
| ds/patterns/KindBars | 3 / 81 | M | G | G | M | G | Bar checks repeated in OwnOweBar |
| ds/patterns/SplitBar | 1 / 59 | M | G | G | G | G | |
| ds/patterns/MonthCells | 5 / 87 | M | G | G | G | G | Hand-worked numbers |
| ds/patterns/OwnOweBar | 2 / 68 | M | G | G | M | G | |
| ds/lib/useKeepFocusAcrossLayout | 8 / 119 | G | G | G | G | M | Has a negative control |
| ds/lib/useKeepFocusAcrossLayout.re | 5 / 85 | G | M | G | M | P | "re" is a review round; merge |
| ds/lib/MoneyText | 4 / 43 | G | G | G | G | G | |
| ds/lib/tv | 6 / 39 | G | G | G | G | G | Our merge config, not the library |
| ds/lib/money | 7 / 41 | G | G | G | G | G | |
| ds styles | 1 / 12 | M | G | M | G | M | CSS read as text |
| ds/brand/Brand | 5 / 49 | G | G | G | G | G | |
| ds/brand/ContourLines | 3 / 54 | G | G | M | G | G | |
| ds/brand/geometry | 7 / 90 | M | M | M | P | G | The mark is pinned four ways |
| ds/motion/useAmbientDrawIn | 8 / 147 | G | M | G | G | G | Two branches untested (Gaps 1, 2) |
| ds/motion/ambient | 2 / 32 | M | G | M | G | G | Real GSAP clock, tiny durations |
| ds/motion/flip | 4 / 112 | G | G | G | G | G | |
| ds/test/setup | 1 / 13 | G | G | G | G | G | Proves the compiler is on |
| ds labels | 1 / 195 | M | M | G | G | G | A type check run by `tsc -b`; the runtime half is token |

## Findings

### 1. Header and menu behaviour is tested at up to three levels, each unit case rendering the whole app
**Evidence.** Page marking: SiteHeader 96-172, 239-278, 371-398, 678-726, 786-896, 951-1016 and SiteMenu 56-75, 272-301, against `e2e/site-header.spec.ts` 366-440, which loops over its page table and checks `aria-current`, the Tools and More descriptions, the ticked card and the visible underline. SiteHeader has four near-copied Tools blocks, one per tool, each in both languages (786-813, 815-846, 865-896, 951-992), and three copied "follows the card in-app" tests (848, 935, 1039). The e2e menu spec separately follows 25 drawer links (`site-menu.spec.ts` 495-592). `routes/ms.test.tsx` 254-300 also renders the app for its page list in both languages.
**Why it matters.** 131 tests and 47% of the slice's time. A new page means editing the same fact in several files.
**Direction.** Test "page to marked group" as one table over the registry against the nav component. Keep component contracts in SiteNav and Drawer. Leave focus, hover and layout to e2e, with one or two representative journeys.
**Confidence** high on the overlap, medium on savings. **Tests affected** about 80 to 100.

### 2. The "Edit details on the next page" failure was timing-dependent; the cause is fixed and a small risk remains
**Evidence.** The failure is in the logs of two runs on 8 Dec: 48105404030 and 48122614921. I did not find a third; the failure list I searched may not hold every run of that day.
**Mechanism.** Salary and age each settle on their own real 300ms timer (`src/salary/timing.ts`, `SETTLE_MS`; `useSalary.ts` 155-156), so on a slow runner the salary could be saved first. The test waited for the salary only, then left. The next page's header reads storage once, when it mounts (`useState(detailsShown)` in `SiteHeader.tsx`), so it showed "Add details" for good and no `waitFor` could recover.
**Fix.** SiteHeader 584-590 now waits for both fields and says why; 594-596 waits for the link.
**What remains.** It still runs a real debounce and a route change inside default 1,000ms waits, and is among the slice's slowest tests (575ms). `site-header.spec.ts` 1015 is the same journey, but it still polls for `500000` only, which is the wait that failed in the unit test. A visible "Take-home a month" heading comes first there, and that needs both fields settled, so it is much safer.
**Direction.** Own the journey in e2e. In the unit test, seed storage and check the header.
**Confidence** high on the mechanism, medium on residual risk. **Tests affected** 1 unit, 1 e2e.

### 3. Tests that cannot fail, or that test themselves
- **Leaked state makes a test vacuous.** SiteHeader 602-631 ends with `data-motion="reduced"` on `<html>`. `afterEach` (31-35) clears storage but not that attribute, and `ds/lib/preference.ts` reads the attribute before storage. So the Malay test at 633-649 starts on "Less", and its last assertion passes even if the click does nothing. SiteMenu 26-27 does the cleanup correctly.
- LanguageSwitch 174 asserts that an old value, `40.5rem`, is absent.
- LanguageSwitch.off asserts that a parent's class is not one exact old string.
- page-language's "a real screen part, the footer" defines its own `Footer` inside the test. (Another test in the file, 87-103, does use `SiteFooter`.)
- SiteNav 96-109 asserts its own literals at runtime; the real check is the type.
- DisplaySettings' "the footer has no choices" checks only that no radio group shows while the panel is closed.

**Why it matters.** They give confidence they have not earned. **Direction.** Reset `<html>` in the shared setup; delete or repoint the rest.
**Confidence** high (by reading; I did not run a mutation). **Tests affected** 6.

### 4. "Every page" lists are stale, while other lists are full copies that every new page breaks
**Evidence, stale.** LanguageSwitch 51-52 says "Every English page, as the registry has them" and lists 7. It lacks commitments, tax-relief, what-you-own, simulator, reliefs, ccris, interest, savings-and-investments, check-a-firm and articles. HeaderLogo and DisplaySettings use similar 7-page lists; LanguageSwitch.off has 9.
**Evidence, duplicated.** SiteHeader 142, 256-266, 325-340, 974; SiteMenu 131-154, 157-182 (`slice(0,6)`, `slice(17)`), 203-205, 242-269; page-language's two footer lists; LanguageSwitch.off `toHaveLength(19)`. The full drawer list also appears twice in `site-menu.spec.ts` (332-420 and the Malay hrefs near the end of the drawer block).
**Why it matters.** The first kind misses new pages silently; the second makes routine additions noisy.
**Direction.** Loop over the registry for rules. Keep one hand-written ordered list, in one place, as the independent expectation.
**Confidence** high. **Tests affected** about 35.

### 5. Class names and CSS text stand in for behaviour
**Evidence.** 198 lines in 30 files match `toHaveClass`, `className`, `classList` or `getAttribute("class")`; a few are fixtures, not assertions. Tile leads with 47, then SiteNav 19 and TwoColumnPage 12. `styles.css` is read as text in ProjectionChart 314-333, Tile, BentoGrid and Measures. About 19 SiteHeader cases use `border-interactive-secondary` plus "no `hidden` class" as the test for "visible" (473-476, 542-545). Icons are checked by the second word of the class (SiteHeader 157-161, 809-812; SiteMenu 236-270).
**Weighing it.** The files say why: happy-dom applies no CSS, and many name the e2e test that checks the real thing. Where that e2e exists, the class check is the redundant half.
**Why it matters.** A harmless restyle fails them, and a broken stylesheet passes them.
**Direction.** Keep class checks where the class is the contract (`tv` merging, a caller's `className`). Move the rest to computed style in e2e, or drop them.
**Confidence** high on the count, medium on how many to drop. **Tests affected** about 60 to 80.

### 6. Copy and registry pins are change detectors
**Evidence.** `seo/pages.test.ts` 197-251, 257-283, 300-328, 334-374, 380-440, 456-522, 545-648, 848-885, 911-954 and 966-1012 repeat each page's title, description, card and JSON-LD. Also SiteHeader 195-210 and 738-784, LanguageSwitch 185-191, wording's "word for word" defaults, and language's day-by-day comparison for 2024-2030 (129ms).
**Weighing it.** The expected text comes from approved copy, so these are not pure tautologies; they stop accidental edits. The cost is making every copy edit twice.
**Direction.** Keep the generic rules (pages 43-100, 173-192, 677-716). Keep literals only where wording carries legal or licensing weight.
**Confidence** medium; this is the owner's trade-off. **Tests affected** about 50.

### 7. SiteNav hover tests keep a fake clock that also follows real time
**Evidence.** SiteNav 531 uses `shouldAdvanceTime: true`. Line 548 waits 60ms against a 100ms open delay, a 40ms margin; the close test waits 250ms against 300ms, a 50ms margin. A comment there acknowledges the margin.
**Why it matters.** A pause longer than the margin on a busy runner fails the "not yet" assertion. I found no such failure in the 8 Dec logs I searched.
**Direction.** A fully manual clock, or wider margins. **Confidence** medium. **Tests affected** 3 directly, about 12 share the setup.

### 8. File organisation and copied helpers
**Evidence.** SiteHeader mixes nav, language, Edit details, display, copy and tools. LayoutFeedback holds Card, Disclosure, InlineAlert, Icon, VisuallyHidden and Link; Measures holds three components and Amounts three, against the repo's `Name.test.tsx` rule. `useKeepFocusAcrossLayout.re.test.tsx` is a review round. `visit()` is written in SiteHeader, SiteMenu, LanguageSwitch, LanguageSwitch.off, HeaderLogo, labels-from-wording and `routes/ms.test.tsx` 205. A text-normalising helper is copied in five pattern files, and media-query stubs in three files beside the shared `test/width.ts`. SiteHeader 26-27 and SiteMenu 21 keep mutable module variables that `visit()` sets.
**Direction.** One shared `visit()` that returns its words; split SiteHeader by concern after finding 1; one file per component.
**Confidence** high. **Tests affected** about 250 move or change imports; no behaviour changes.

### 9. The Malay wording checks are strong but expensive to keep
**Evidence.** `wording-walk.ts` is 920 lines, about 670 of them samples; `MALAY_ALLOWED_PHRASES` has about 60 patterns; some paths depend on array positions (`steps[10].sums[1]`). The walker fails for a function with no samples, but not for a new branch that no sample reaches. The English avoid list is hand-copied (`wording-check.ts` 9-23) while the Malay one is parsed from the docs, so only English can drift. Its endings lack "ing", and it has "guaranteed" but not "guarantee".
**Why it matters.** CLAUDE.md requires both languages on every string, so this earns its place. The English gap touches the "never advises" rule.
**Direction.** Parse the English list from `brand.md` too, and co-locate samples with their wording.
**Confidence** high on facts. **Tests affected** about 25.

### 10. Tests of React Aria itself
**Evidence.** Toggle, Space and disabled in Checkbox and Switch; click and arrows in RadioGroup; Escape and focus in Dialog; type-ahead in Select; Enter, Space and disabled in Button; arrows in both switchers. About 25 to 30 tests, roughly 3 to 4s.
**Weighing it.** They partly prove our wrapper passes props through, and the repo rule asks for behaviour plus axe per component. Low priority: keep one wiring test and axe each.
**Not library tests:** NumberField and MoneyField entry rules, SiteNav hover, reading order and shared open group, and Menu's re-choosing the chosen item.
**Confidence** medium. **Tests affected** 25 to 30.

### 11. The logo geometry is pinned four ways
**Evidence.** `geometry.test` uses `toEqual`, an inline snapshot, a sha256 and full markup snapshots, labelled "as before the move (#33)". Four of its 7 tests are change detectors for a finished refactor. **Direction.** Keep one pin. **Confidence** high. **Tests affected** 4.

### 12. Names and oversized tests
**Evidence.** SiteMenu 127-234 is one test. SiteHeader 98-121 and 125-172, and pages 545-582 and 911-954, each check many things. Review codes appear in many names.
**Direction.** Put the behaviour in the name and the ticket in a comment; split by behaviour. **Confidence** high. **Tests affected** about 60 names, 6 bodies.

## Overlap map

| Behaviour | Unit | e2e or other | Suggested owner |
|---|---|---|---|
| Current page marked | SiteHeader 96-172, 239-278, 371-398, 678-726, 786-896, 951-1016; SiteMenu 56-75, 272-301 | site-header.spec 366-440 | One unit table for the mapping; e2e for the underline on a few pages |
| Menu keyboard | SiteHeader 212-237, 898-933, 1018-1037; SiteNav 165-210, 342-371, 788-863 | site-nav.spec 110, 152, 211; site-header.spec 458, 518, 1384 | SiteNav unit for the contract; one e2e journey |
| Hover open and close | SiteNav 529-686 | site-nav.spec 318-484; site-header.spec 821, 1173, 1437 | SiteNav unit for delays; e2e for pointer travel |
| Add / Edit details | SiteHeader 457-599 | site-header.spec 896-1053; MapScreen.prefill 210; CommitmentsScreen.prefill 179 | Unit for the rule; e2e 1015 for the journey |
| Drawer close and focus return | Drawer; SiteMenu 395-407 | site-menu.spec 435-493; site-nav.spec 638-757 | e2e; Drawer unit keeps wiring |
| Drawer link followed | SiteMenu 363-393 | site-menu.spec 495-592 (25 links) | e2e, with fewer links |
| Drawer contents and order | SiteMenu 127-234 | site-menu.spec 332-420, plus its Malay href list | Unit |
| Closes on widening | SiteMenu 106-120 | site-menu.spec 312 | e2e |
| Display choices | ThemeSwitcher, MotionSwitcher, DisplaySettings, SiteHeader 601-667, SiteMenu 319-361 | site-header.spec 1054; a11y.spec 448; site-menu.spec "the choices change in place" | Switcher units; one e2e for persistence |
| Language link | LanguageSwitch 127-183; SiteHeader 425-455; SiteMenu 303-317 | language.spec 143-300; site-menu.spec 631; address.spec 120-196; routes/ms.test 254-300 | `twinHref` unit; language.spec |
| Whole-page axe | SiteHeader 414, 1055; SiteMenu 409; LanguageSwitch 272; DisplaySettings | site-header.spec 1103; site-menu.spec 773; a11y.spec 688, 1314 | e2e, which can judge contrast; keep component axe |
| Bars | KindBars | OwnOweBar | One shared bar test |

pick-list.spec and projection-chart.spec test real layout and motion and overlap little with this slice.

## Gaps

I searched the repo's tests by name for each; "not found" means no test mentions it, which does not rule out indirect cover.

1. **Motion preference changing while a drawing plays.** `ds/motion/useAmbientDrawIn.ts`, the `watchMotionPreference` callback. No test mentions the function. Medium.
2. **Animation code that hangs once the drawing is on screen.** Same file, the `loadTimeoutMs` timer in `play()`. Only the off-screen case is tested. Medium.
3. **Leaving Salary within 300ms of the last keystroke.** `useSettled` clears its timer on unmount and the save effect uses only settled values (`useSalary.ts` 155-156, 186 onward), and I saw no save on leaving. From reading, that last value is lost. No test covers it either way. This is a possible product bug, small in practice; not reproduced. Medium.
4. **An unrecognised saved theme or motion value.** `ds/lib/preference.ts` handles it with `allowed.includes`. I found no test storing a bad value. Medium.
5. **Arrow keys with Alt, Ctrl or Cmd in the nav menu.** `SiteNav.tsx` 606. Not found in this slice or in the site-nav spec as skimmed. Low.
6. **The 40-character window in `unlawfulYear`.** `wording-check.ts` 46-58. pages.test 138-146 tests both answers but no boundary. Low.
7. **English avoid list against `brand.md`.** No test ties them together (finding 9). High.
8. **`Popover`, `Field`, `SheetFrame`** have no test file, though the repo rule asks for one beside each component. They are used by tested components, so this is a rule gap more than a risk.

Checked and not gaps: the header with unsaved prefilled details (MapScreen.prefill 210) and `device-list.ts` (what-you-own/storage.test).

## Keep

- **NumberField and MoneyField:** pasted, half-typed, negative-zero, extra-decimal and empty amounts. This is where users' money goes in.
- **LanguageSwitch `twinHref` (54-124):** includes hostile addresses.
- **SiteNav hover by pointer type (with a positive control at 640-655) and reading order.** Our logic, hard to see by eye.
- **useKeepFocusAcrossLayout and useHeadingFocus:** real accessibility behaviour, the first with a negative control.
- **malay-wording and react-aria-strings.control:** they prove their own checks can fail (malay-wording 251-280, 332-350, 393-428).
- **wording's React Aria table comparison:** catches new library strings on upgrade.
- **ProjectionChart's table, keyboard and touch cases, MiniCurve, MonthCells:** expected figures worked by hand.
- **ResultFigure announcements; saved-language; money; tv; flip; LanguageSwitch.off.**
- **page-language's re-render test:** catches React Compiler caching the wrong language.
- **pages.test generic rules and malay-pages' twin and hreflang rules:** cover new pages automatically.

## Flakiness risks

| Where | Mechanism | Risk |
|---|---|---|
| SiteHeader 578-598 | Real 300ms debounce plus route change inside 1,000ms waits; failed CI twice before its fix | Low to medium |
| SiteNav 531, 548, close test | Fake clock also follows real time; 40 to 50ms margins | Medium on a loaded runner |
| SiteHeader, SiteMenu whole-app cases | Default 1,000ms waits; axe cases take 500 to 700ms locally | Low to medium |
| SiteHeader 31-35 | `data-motion` leaks, so results depend on test order | Certain leak; hides failures rather than causing them |
| SiteNav 394-408 | `mockRestore()` not in `finally`; one failure can cascade | Low |
| SiteNav and Drawer `focusin` listeners | Not removed if the test fails | Low |
| ds/motion/ambient | Real GSAP clock with tiny durations | Low |

No `retry` is configured for unit tests, so a flake fails the run instead of hiding.
