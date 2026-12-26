# Calculator tests

These tests lock each part of the take-home breakdown to the research in [docs/research](../docs/research), so a formula can't change without a test failing. They follow the v1 spec in [v1-baseline.md](../docs/research/v1-baseline.md) and the formulas in [formulas.md](../docs/research/formulas.md).

```
bun run test          # run once
bun run test:watch    # rerun on change
```

## What runs

The tests run against the app's calculator in [src/breakdown/](../src/breakdown/). Its rules are a TypeScript port of the research script `docs/research/data/v1-baseline.py`, reading the same data files in `docs/research/data/`.

[calculator.ts](calculator.ts) is the one place the tests choose what to test. The scheme tests call the rules directly; the breakdown tests describe a case in one object, which it maps onto the app's `breakdown(details, options)`.

Money is whole sen throughout. `rm("4268.20")` turns ringgit into sen.

## The test files

| File | Locks |
|---|---|
| [epf.test.ts](epf.test.ts) | The Third Schedule rule (band top × rate, rounded up to the ringgit) for all 400 Part A rows and Part E; the 13% / 12% line at RM5,000; above RM20,000; nothing on RM10 or less; ages 60 and 75 |
| [socso.test.ts](socso.test.ts) | The table's parts and rounding (nearest 5 sen, ties to even, with the known legacy bands); 2025 vs 2026 and the SKBBK opt-out; the RM6,000 ceiling; Second Category from 60 |
| [eis.test.ts](eis.test.ts) | 0.2% of the assumed wage rounded up to 5 sen for all 65 bands; the ceiling; ages 18 to 59 |
| [pcb.test.ts](pcb.test.ts) | LHDN's M, R, B table rebuilt from the tax brackets; reliefs by marital status and children; the RM400 rebate line; the whole-ringgit row rule; where PCB starts for each family type |
| [zakat.test.ts](zakat.test.ts) | Nisab and deductions by year; PPZ test vectors; where zakat starts; information only, never changing take-home; zakat above tax not recoverable |
| [breakdown.test.ts](breakdown.test.ts) | Take-home, employer cost and EPF total; opt-out = 2025; every worked figure in v1-baseline.md; the salary-negotiation findings |
| [interface.test.ts](interface.test.ts) | The app's interface: gross salary, total deductions, reason codes, the LINDUNG 24 Jam share, the zakat working, `checkDetails` and the offered years |
| [projection-data.test.ts](projection-data.test.ts) | The retirement projection's data files: source, years covered, checked and next-due dates; the dividend scenarios (conventional 5.20 / 5.90 / 6.90%, Syariah 4.75 / 5.65 / 6.40%) and inflation (1.77%) worked out from the covered years only, with rounding to whole basis points pinned by fixtures; Basic Savings at 60 by year (the latest published figure after 2030), Adequate and Enhanced; none read by `/rules.json`, and the law-only guard's verdict on each file |
| [projection.test.ts](projection.test.ts) | The retirement projection's interface, `projection()` (#87): 60 golden cases from `docs/research/data/projection-golden.py` (ages 30, 54, 55, 57, 59; savings 0 and RM45,000; conventional and Syariah; RM1,500, RM5,000 and RM25,000.50) checked whole, and that the committed fixture is what the script writes (needs `python3`); a higher dividend gives more; the path from now to 60; parts that add up; 75% of contributions before 55 and 100% from 55; half a year's dividend on the year's contributions; half-up rounding once a year; inflation taken out; the side against Basic Savings at its boundaries and by calendar year; `age-60-or-over` and `no-savings`. The calendar year and the rules year are passed in |
| [data-upkeep.test.ts](data-upkeep.test.ts) | The weekly data upkeep reminders (`data-upkeep.ts`): which files are due on a given day, the boundary day, a file with a missing or invalid field failing the run, no second issue while the workflow's own is open (anyone else's doesn't count), the issue's text, a failing or missing gh failing the run, unknown arguments refused, and the workflow's schedule, permissions, token, concurrency, pinned actions and Bun version. Every date is passed in, never read from the clock |
| [other-pay.test.ts](other-pay.test.ts) | Allowances, overtime and commission (#562): which deductions count each kind, the tax-free part of travel and childcare, limits crossed by other pay, ages 60 and 75, zakat, and a month without overtime and commission |
| [golden.test.ts](golden.test.ts) | 4,169 cases from the research script itself, every output to the sen |

## The golden cases

[fixtures/golden.json](fixtures/golden.json) is produced by the research script, not written by hand:

```
python3 -I tests/fixtures/generate_golden.py
```

It covers every RM100 from RM1,700 to RM30,000, plus 37 boundary salaries crossed with five ages, both offered years (2025, 2026), seven family types and the SKBBK opt-out. Regenerate it only when the research changes, and review the diff before committing.

## When a policy changes

Most changes are new numbers in a data file under `docs/research/data/`, as [formulas.md §7](../docs/research/formulas.md) describes. The tests that check a table against its rule keep passing as long as the new table follows the rule. The tests with figures written out (worked examples, thresholds) will fail, which is the point: update them from the new research, and regenerate the golden file.

Budget 2027 isn't law, so nothing here uses it.
