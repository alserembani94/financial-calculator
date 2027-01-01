# Testing standard

How tests are written here, on one page. It comes from the [test suite audit](research/test-suite-audit.md) of December 2026. New and changed tests follow it; older ones move to it one area at a time. Each rule has its reason: use the reason to decide what the rule doesn't name.

## Which level checks what

**Test each behaviour once, at the lowest level that can prove it.** A repeat costs time on every run, and one change then breaks several tests.

| Level | Where | It checks |
|---|---|---|
| Rule | `tests/`, `src/**/*.test.ts` | Sums, limits, dates, saved data, link reading. Every edge case belongs here |
| Screen | `src/**/*.test.tsx` | What a person reads and does on a page: words, names, messages, saving, where focus goes, axe |
| Browser | `e2e/` | Only what needs a real browser: layout, scrolling, touch and drag, visible focus, contrast, printing, new tabs, security headers. Plus one short journey for each page, to prove the built site works |

- A screen test shows that a rule reaches the page, with one or two cases. It doesn't repeat the rule's cases.
- A browser test that would pass the same way as a screen test belongs there instead.
- Work out expected figures by hand or from a public source, and write them in the test. A figure taken from the app's own code agrees with its mistakes.
- **Safari's engine runs a few of the browser tests,** the ones tagged `@safari`: touch, sticky parts, focus, dragging with a mouse, and a journey on a phone. Tag a test when it checks something Safari does differently, not to run everything twice. A tagged test can't use `setTextSize` or `newTabFrom`, which only work in Chromium. Holding and swiping can't be tested there, so check Your map's press and hold on a real iPhone.
- For sizes and widths, test the cases that lay out differently, not every value. Digits are all the same width, so a figure's layout changes with how many it has.

## English and Malay

Every string is checked in both languages. Behaviour is checked once, in English.

- **All wording:** `src/site/malay-wording.test.ts` checks every string for missing Malay, leftover English, changed figures and words the brand avoids. Add a new wording module to `src/site/test/wording-walk.ts`, or it isn't checked.
- **Each page in Malay:** one test for each state that shows different words (empty, filled, each error, each dialog). It checks the words, the names of controls, that no English is left, and axe. The expected Malay is typed in the test, never imported, so a change of wording shows up.
- **Run behaviour in Malay only where the language changes the code:** links under `/ms`, the language switch, dates and plurals, and React Aria's own words.
- **In the browser:** Malay words are often longer, so check layout in both languages at the tightest sizes.

The model is `src/commitments/CommitmentsScreen.prefill.ms.test.tsx`: 5 Malay tests beside 21 in English.

## Dates

- **Any test whose result depends on today's date sets the date.** Otherwise it fails on a day when nothing changed, as 14 tests would have on 1 January 2027.
- In unit tests: `vi.useFakeTimers({ toFake: ["Date"] })`, then `vi.setSystemTime(…)`. In the browser: `page.clock.setFixedTime(…)`, on every page the test opens.
- A rule takes the date as an input, so its test just passes one in.
- Test the turn of the year on purpose where a page depends on it.

## Waiting

- **Wait for what the person would see**, never for a length of time: `findBy…` in unit tests, `await expect(locator)…` in the browser. A single early read is what made most of our flaky tests.
- In the browser, call `ready(page)` before measuring, or before clicking something that slides in. Keys already wait (`e2e/settle.ts`).
- A flaky test is a bug: find the cause. Don't skip it, and don't add a retry to hide it.

## Making sure a test can fail

- **Break the code once and watch the test fail** before you keep it.
- Before looping over a list, check that the list isn't empty.
- Check the thing itself. "Not shown" also passes when the name is misspelt, so first show it can appear.
- Start from a clean page. `src/design-system/test/setup.ts` clears storage and settings after every unit test.
- **Screen test files share a loaded app**, English with English and Malay with Malay, because loading it again for each file doubled the run. So a file must leave the app's modules as it found them. One that mocks or resets them (other than the devtools), or gives React Aria other words, goes in the `ownApp` list in `vitest.config.ts`.
- **A shared helper never sets up or clears by being imported.** Files share its module, so its `beforeEach` runs for the first file only. Put it in a function that each test file calls, as `freshCommitments` is. On 1 January 2027, 6 to 8 Commitments tests failed on the real date because of this.
- Name a Malay screen's test file `….ms.test.tsx`: the name gives it React Aria's Malay words. If a test passes alone and fails in the full run, look for something an earlier file left behind.
- Find things by role and name, as a person would, not by class. Use a `data-` attribute when there is no role.

## Names, files and helpers

- **A name says what should happen, in plain words:** "keeps the typed amount when the sheet is closed". Aim for under 100 characters. If it needs "and" twice, it's two tests.
- Put the issue number in the name or a comment (`#307`) when it explains why. Never a review code such as `QA316-1`: nobody can look it up.
- **One file for each behaviour of a page**, such as `CommitmentsScreen.prefill.test.tsx`, not one for each issue. Split a file before it passes about 800 lines.
- **Share setup, not checks.** Opening a page, reading its text and seeding saved data come from one helper (`src/site/test/visit.tsx`, `src/design-system/test/text.ts`, `e2e/page.ts`). Copies of these have already drifted apart. What a test expects stays in the test, where a reader can see it.

## Before you open a pull request

Run `bun run test`. If you changed a page, also run its browser tests: `bun run test:e2e e2e/<file>`.
