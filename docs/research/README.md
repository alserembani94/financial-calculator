# Statutory deductions research: status

Research for the year-keyed Malaysian take-home-salary calculator. It covers EPF, SOCSO, EIS, PCB/MTD and Zakat (Wilayah Persekutuan) for 2025, 2026 and 2027, and cross-checks the old app (github.com/alserembani94/financial-view-app).

Last updated: 2026-11-06. **Research only: the owner has asked not to start building yet.** Nothing here is committed.

## Start here

1. **[v1-baseline.md](v1-baseline.md):** the first iteration: inputs, assumptions, calculation, worked figures, accuracy, and a roadmap from each later feature to its research.
2. **[owner-questions.md](owner-questions.md):** decisions made so far, the v1 decisions (none left open), and the rest grouped for later iterations.
3. **[cross-check.md](cross-check.md):** how the schemes fit together, conflicts between reports, and worked examples from gross salary to take-home pay.
4. **[formulas.md](formulas.md):** each line of the breakdown as a formula, which numbers change by year, and how each kind of policy change is handled.
5. **[config-schema.md](config-schema.md):** the proposed year-keyed config, with effective-date periods and a blank 2027 template.
6. **[design-reference-summary.md](design-reference-summary.md):** the general design lessons from studying a fintech design system as a reference: how colours, money, mobile and dark mode are handled, and what can and can't be reused.
7. **[reports/Malaysia personal finance and advice line.md](reports/Malaysia%20personal%20finance%20and%20advice%20line.md):** the Malaysian personal-finance landscape, public benchmarks and their reuse terms, where education ends and regulated advice begins, and how to present indicators and projections. Product decisions that follow from it are in `../brief.md` and `../adr/`.

## Next research (requested 2026-11-06)

**Budget 2027:** deep research on the PM's announced changes to income tax rates and to the personal (self) relief, and what they'd mean for YA2027. **Research only.** Don't change any calculation, because the budget isn't gazetted yet: v1 keeps 2027 = 2026 values (D6). Build on what's already recorded: [data/tax-ya2027-proposed.json](data/tax-ya2027-proposed.json), the 2027 PCB template (now [data/pcb-spec-2027.json](data/pcb-spec-2027.json)) and [pcb.md](pcb.md). Status: **done 2026-11-06.** Report: [reports/Malaysia Budget 2027 tax changes.md](reports/Malaysia%20Budget%202027%20tax%20changes.md), notes in `research_notes/`. **Law since 31 December 2026** (Act 890), and in the calculator from 2 January 2027: see the top of [pcb.md](pcb.md). Still to come: the minimum wage order (RM2,000 from June 2027) and PPZ's 2027 nisab.

## Self-employed people and sole proprietors (researched 2026-12-30)

[self-employed-deductions.md](self-employed-deductions.md): what the self-employed and sole proprietors have to pay, required and voluntary apart: income tax and CP500 instalments, LINDUNG Kendiri, platform deductions, voluntary EPF, business zakat, SSM, service tax, e-Invoice, what counts as a cost, tax on payments abroad, Sarawak's own licence, what changes once they hire, a worked example, and what isn't confirmed. **Research only.**

[self-employed-prototype-gaps.md](self-employed-prototype-gaps.md): a critical review of the self-employed research prototype, part by part, with the facts behind it: how the platform's 1.25% works, who else must have SOCSO cover, a driver's car, i-Saraan Plus. **Research only.**

[employment-types.md](employment-types.md): every type of worker side by side (private employees, government, people who work for themselves, a job plus a business, not working), with who pays EPF, SOCSO, EIS and tax in each. **Research only.**

[income-page.md](income-page.md): one Income page for employees and the self-employed (2027-01-02): the name, what each page takes from Salary, what the January 2027 changes mean for it, and the 2027 tax law now that it is out. **Research only.**

## Salary by month (researched 2026-12-24)

[salary-by-month.md](salary-by-month.md): working out a year from pay already known plus a flat salary for the rest: how PCB carries earlier months, changing employer with and without Form TP3, comparing an offered salary, what to ask for and what would change in the code. **Research only.**

## Commitments (researched 2026-12-07)

[commitments.md](commitments.md): how Malaysian commitments work, for a future Commitments section of Your map: housing loans and Islamic home financing, hire purchase (including the June 2026 move from the Rule of 78 to reducing balance), personal financing, credit cards, BNPL, PTPTN, microcredit, cooperatives and salary-deduction caps, DSR, CCRIS and AKPK. **Research only.** BNM and AGC pages couldn't be opened directly from the research session, so caps should be checked against the primary PDFs before any goes into code (its open question Q1).

[commitments-calculation.md](commitments-calculation.md): how commitments are totalled against income: what counts and how each type is counted (credit cards especially), DSR and net disposable income, AKPK's approach, public living-cost references (Belanjawanku, DOSM, BNM living wage), and worked examples showing how the income basis and card method change the result.

[commitment-types.md](commitment-types.md): the catalogue of commitment types a person could add (proposed: 12 debt types that count in DSR and 8 other regular payments that don't), how BNM, the credit bureaus, AKPK and payslip rules classify them, the fields and calculation each type needs, a proposed v1 set, and a data model sketch.

[commitments-form-proposal.md](commitments-form-proposal.md): a proposal for the Commitments form (the ten-choice picker, one required number per choice, optional loan details) and how it compares with take-home (a three-way split, DSR and NDI with their signals), with the prefilled-link shape and Malay terms. Mockups in the project files under `commitments-form/`.

[commitments-tax-relief.md](commitments-tax-relief.md): whether each commitment line can say it counts toward tax relief (2026-12-11): which kinds can, why it can't be automatic, how it fits the Commitments and Salary code, and open questions. **Research only.**

[tax-relief-page.md](tax-relief-page.md): the planned standalone Tax relief page (*Pelepasan cukai*), 2026-12-11: every YA2025 and YA2026 relief, gift deduction and rebate with its cap, legal reference, whether it can go on TP1 and which Petawang page feeds it; the order of the year's tax and the s.49 EPF and life-insurance rule; points people often get wrong; where double counting could creep in; open questions. YA2027 items are listed as proposals, not law. **Research only.**

[tax-relief-page-proposal.md](tax-relief-page-proposal.md): a quick structure proposal for the Tax relief page (2026-12-12): page order, data, calculation and a small first version. **Draft for the Wayfinder.**

[tax-relief-lhdn-check.md](tax-relief-lhdn-check.md): the YA2025 and YA2026 relief, gift and rebate data checked against the Act, Act 874, TP1 2026 and PR 7/2025 (2026-12-12): every cap confirmed, six notes to correct, Islamic financing and co-borrowers answered, SKBBK still open. **Research only.**

[tax-relief-copy.md](tax-relief-copy.md): every string for the Tax relief page, the Tools menu, the link lines on Salary, Commitments and the PCB guide, and the "How tax relief works" guide, in English and Malay (2026-12-12, #298): ids, drafts marked, notes for the builder and owner questions. **Draft for review.**

## Several kinds of zakat (researched 2027-01-01)

For the zakat rework for employees. **Research only.** Rates, nisab and formulas are in [zakat.md](zakat.md).

- [zakat-several-kinds.md](zakat-several-kinds.md): which zakat can go through payroll or Form TP1, which year a payment counts in, and zakat taken by ASNB, EPF and Tabung Haji.
- [zakat-types.md](zakat-types.md): every type PPZ and Selangor list, what each is on, its nisab and rate, when it's paid, and which ones fit an employee.
- [zakat-copy.md](zakat-copy.md): every new or changed zakat string in English and Malay, approved 2027-01-01 (#634).

## Retirement projection (researched 2026-12-07)

For Your map's EPF retirement savings at 60 (spec #85, ADR-0007). None of it is law, so none of it is in `/rules.json`. Each data file carries `source`, `coversYears`, `checkedOn` and `nextExpected` for the yearly upkeep (#70); [src/projection/data.ts](../../src/projection/data.ts) works the scenarios and the inflation rate out from the yearly figures.

Research data holds published figures only. Anything derived from them (the scenarios, the ten-year average) is computed in code, not stored in the file, so a new year in the file is all an update needs and a test can't read an answer back.

- [epf-dividend-record.md](epf-dividend-record.md), [data/epf-dividends.json](data/epf-dividends.json): EPF's dividends, conventional and Syariah, 2016 to 2025 (#58).
- [dosm-cpi-average.md](dosm-cpi-average.md), [data/dosm-cpi.json](data/dosm-cpi.json): DOSM headline CPI, 2016 to 2025, and why the compound average (#59).
- [epf-account-rules-for-projection.md](epf-account-rules-for-projection.md), [data/epf-basic-savings-at-60.json](data/epf-basic-savings-at-60.json): EPF's accounts from 55 to 60, and Basic Savings at 60 by calendar year with Adequate and Enhanced (#60). `data/epf-basic-savings-by-age.json` is a secondary-source by-age path, not the benchmark.
- [what-you-own-source-check.md](what-you-own-source-check.md) (rows 1, 4, 5, 6, 8), scheme records for What you own's projections (#316, decision #278): [data/asnb-distributions.json](data/asnb-distributions.json) (ASNB's six fixed-price funds; the projection reads ASB's last 10 years, without special bonuses, and Class B after 2.57% zakat), [data/tabung-haji-profit.json](data/tabung-haji-profit.json) (2019 onwards), [data/sspn-dividends.json](data/sspn-dividends.json) (2016 to 2025; 2024's announced 30 April 2025) and [data/bnm-deposit-rates.json](data/bnm-deposit-rates.json) (BNM Tables 2.1 and 2.2, 2016 to 2025). ASNB's and BNM's files come from the `research/payout-histories` branch, checked against the source check. Each is in `data-upkeep.ts`'s list.
- [data/projection-golden.py](data/projection-golden.py): golden cases for the retirement projection (#87), written from spec #85 with exact integer arithmetic, its EPF from `verify-epf.py`'s generating rule. It writes `tests/fixtures/projection-golden.json` (`--write`) and checks it (`--check`).
- Upkeep: each Monday, `.github/workflows/data-upkeep.yml` opens an issue for any of these three files whose `nextExpected` has come (`data-upkeep.ts`, #93).

## Reports

| Scheme | Report | Facts confirmed | Facts disproved | Data in `data/` |
|---|---|---|---|---|
| PCB / MTD + income tax | [pcb.md](pcb.md) | 5 | 13 | `tax-ya*.json`, `pcb-*.json` |
| EPF (KWSP) | [epf.md](epf.md) | 8 | 4 | `epf-*.json`, `verify-epf.py` |
| SOCSO (Act 4 + SKBBK) | [socso.md](socso.md) | 6 | 6 | `socso-*.json` |
| EIS (Act 800) | [eis.md](eis.md) | 9 | 3 | `eis-2025.json` (also used for 2026 and the 2027 template) |
| Zakat WP (PPZ-MAIWP) | [zakat.md](zakat.md) | 10 | 2 | `zakat-wp.json` |

`/rules.json` (#37) is generated at build from `data/`, through the calculator (`src/breakdown/data.ts`), for the years it offers. It never reads the data files another way, and never reads the 2027 proposal files, so these files stay the one source.

Each fact had three independent checks: primary source, whether it's current for each year, and recalculation. "Disproved" means at least two checks refuted it, and each report's reviser then weighed the evidence. Many are narrow corrections. Each report's "Verification log" gives every verdict and action, and its "Research status" says what remains. Each report's discrepancies section lists the bugs in the old app.

## Test results (re-run 2026-11-05)

- `bun run test` (from the repo root): the vitest suite in [tests/](../../tests/README.md) locks each part of the breakdown to this research. 168 tests passed on 2026-11-06, including 6,759 golden cases from `data/v1-baseline.py`.

- `python3 -I docs/research/data/verify-epf.py`: 30 passed, 0 failed, 0 skipped.
- PCB model `.research-cache/scripts/pcb_ref_official.py`: 17 of 17 official LHDN results to the sen, plus 60 of 60 and 50 of 50 saved results from LHDN's calculator.
- Worked examples, single, RM5,000, age 30, zakat through payroll: May 2026 RM4,305.35 and July 2026 RM4,268.20 with Kaedah 2; RM4,290.35 and RM4,253.20 with Kaedah 1.

## Known limits

- **Official calculators not run for 2025 or 2026.** LHDN's calculator only runs for 2024, so the PCB rounding order for later years is by proxy. The KWSP, PERKESO and e-PCB Plus calculators weren't run.
- **No live web search for 45 of the 180 checks** (19 EPF, 22 SOCSO, 4 PCB), because a session cap of 200 searches ran out. They used saved sources and direct page fetches, and the verification logs mark them. The 28 "still current?" checks affected were re-run with live search.
- **Facts left out of the deep pass.** Each report lists its `droppedClaims` as "not independently verified".
- **Non-resident PCB** isn't in the reference model.
- **2027's nisab isn't announced** (checked 2 January 2027; PPZ usually does in about February). The calculator uses 2026's and says so on the screen. Everything else for 2027 is law or LHDN's own.

<a id="agc-listings-owner-decision-needed-d1"></a>
## AGC listings: not relied on (D1, decided 2026-11-06)

A few findings rested on saved copies of the Federal Legislation portal's (lom.agc.gov.my) P.U.(A) and P.U.(B) listings that weren't obtained through a normal page view. No contribution amount depends on them.

**The owner decided not to rely on them, and the copies were deleted on 2026-11-06.** The findings stay in `eis.md` and `socso.md`, labelled as unconfirmed until someone checks the portal by hand (manual action M7).

## Local files (not committed)

`.research-cache/` is excluded through `.git/info/exclude`, so it exists only on this machine. It holds downloaded sources by scheme, the old app clone, the PCB model and scripts, and the deep-pass working files in `deep-pass/`: briefs, per-scheme results in `slices/`, new results in `extra/`, and the partial results export `deep-pass-results-partial.json`.

## First-pass questions (superseded)

Replaced by [owner-questions.md](owner-questions.md). They stay here only because its traceability table refers to these numbers. Answer the new list, not this one.

### Cross-cutting (several agents asked)

1. **Who to support.** Assume a Malaysian citizen in the private sector, or also model PRs, foreign workers, domestic workers, government contract staff and the self-employed? This affects EPF, SOCSO and EIS. *(Asked by EIS and SOCSO.)*
2. **Age precision.** Is age in whole years enough, or should we ask for birth month? Several cut-offs (55, 57, 60) switch on a specific month, and some rules depend on the birthday month vs the month after. *(EIS, SOCSO.)*
3. **Multiple employers.** Should we support someone with more than one employer? This affects EIS, SOCSO and SKBBK (which is paid through one chosen employer only). *(EIS, SOCSO.)*

### EIS

4. Should the app ask about residency, or assume Malaysian citizen? (See Q1.)
5. Month-level birthday precision for the 57/60 cut-offs? (See Q2.)
6. Support for multiple employers? (See Q3.)

### SOCSO

7. Model foreign, domestic and government-contract workers now, or only Malaysian private-sector employees at first? (See Q1.)
8. For **June 2026**, show the amount legally due (with SKBBK), or what many payslips actually showed (SKBBK collected later as arrears)?
9. Include a **self-employed** option with the four LINDUNG Kendiri plans and the 2026 government matching (70% / 50%)?
10. Show the **future SKBBK phases** (1.00% from Jun 2028, 1.25% from Jun 2031) as a preview?

### Zakat (WP)

11. Which method should be the **default** for new users: no deductions (2.5% of gross) or with deductions?
12. **Female payers:** offer a spouse deduction, or none (PPZ's official calculator only offers a deduction for wives)?
13. **2027 before PPZ publishes nisab:** block 2027, or show the 2026 nisab marked "provisional"? Built on 2 January 2027: 2026's nisab, with a note naming its year.
14. For take-home pay, assume zakat is paid **through payroll** (offset against PCB) or **directly to PPZ**?

### EPF

15. **Foreign-worker rounding** (2% + 2%): round each share separately (the agent's recommendation) or the combined total?
16. **Bonus vs regular wage:** can the app collect bonus separately from the regular monthly wage? Someone whose regular wage is RM5,000 or less **keeps the 13% employer rate** even when a bonus pushes that month above RM5,000, so the calculation needs the two kept apart.
17. **Age precision** for the 60 and 75 switches: whole years, or birth month? (See Q2.)
18. **Government sector:** treat pensionable staff as no EPF and contract staff as Part A, or leave government out of v1? (See Q1.)
19. **Foreign workers, Jan–Sep 2025** (before mandatory EPF): show "no EPF unless they opted in"?
20. **Basic Savings (Simpanan Asas):** two sources disagree on the phase-in figures. Show them in projections or not, until this is resolved?

### PCB / MTD

21. **SOCSO + EIS relief (RM350):** by default, assume the user has declared it on TP1 (lower monthly PCB, as some payroll software does) or not (strictly per the spec)? Agent suggests **off** for monthly PCB and **on** for the annual tax estimate.
22. **TP1 reliefs default:** "declared to employer" (lower monthly PCB) or "claimed at annual filing" (refund later)?
23. Show only the steady-state January PCB, or **simulate all 12 months** whenever a bonus or claim month is entered?
24. **Scope:** support mid-year joiners (TP3) and the special 15% tax regimes, or leave them out?
25. **YA2027:** show the Budget 2027 proposed figures by default with a warning, or fall back to YA2026 until the Finance Act passes? Settled: it fell back, and 2027 came in once the Act was gazetted.

## What you own: savings, investments and net worth (researched 2026-12-11)

**Research and proposal only.** Sites of KWSP, SC, ASNB, Tabung Haji, PPA and Bursa couldn't be opened from the research session, so their facts come from search snippets of their own pages, marked in each note; check them on the primary page before any goes into code.

**Verification pass, 2026-12-12.** The SC, ASNB/PNB and PPA facts in these notes were checked on asnb.com.my, pnb.com.my, ppa.my and sc.com.my, and marked P (with URLs) or corrected. KWSP, Bursa and Tabung Haji facts were not re-checked (sites still refused or timed out) and still need a hand check.

- [savings-kwsp.md](savings-kwsp.md): EPF's accounts and access rules, the voluntary routes (i-Simpan, i-Topup, i-Saraan, i-Saraan Plus, i-Suri), i-Invest, past emergency withdrawals, tax relief, what i-Akaun shows, and Malay names.
- [savings-instruments.md](savings-instruments.md): bank accounts and fixed deposits (PIDM), BSN, ASNB, Tabung Haji, unit trusts, PRS, SSPN, sukuk, cash-value policies and cooperative shares, with the values each needs.
- [savings-market-and-real-assets.md](savings-market-and-real-assets.md): shares, ETFs, REITs, gold, crypto, P2P, property, vehicles, cash and e-wallets, plus net worth definitions and public ratios (AKPK, BNM FSR, FEN) and the advice line.
- [what-you-own-proposal.md](what-you-own-proposal.md): how What you own fits with Salary and Commitments (net worth, access groups, EPF reuse, measures) and the open questions for a Wayfinder map.
- [what-you-own-copy.md](what-you-own-copy.md): every What you own and Simulator string in English and Malay (draft, #300), with six questions for the owner.
- [savings-round2-kwsp.md](savings-round2-kwsp.md), [savings-round2-others.md](savings-round2-others.md): second round (2026-12-12) on the 34 unconfirmed items, item by item with sources.
- [what-you-own-source-check.md](what-you-own-source-check.md): source check (2026-12-12, #302) of every figure the What you own build will use, each marked Direct, Reputable indirect or Not confirmed, with a date to check it again.

## Your map overview (checked 2026-12-18)

[your-map-overview.md](your-map-overview.md): the proposed one-screen Your map overview (#393), with tiles ranked and labels, and every legal, privacy and benchmark claim from the earlier research doc traced to its primary source (CMSA, PDPA, FSA, IFSA, Consumer Credit Act, SC guidance, BNM, PIDM, KWSP). The 36 legal and privacy items keep their risk ratings, with each source's status added. **Research only. Not legal advice.**

[bento-grid.md](bento-grid.md): how to build Your map's bento (#413, 2026-12-20): gridstack, react-grid-layout, dnd-kit (both lines) and Pragmatic drag and drop against our CSP, the React Compiler, the app's motion setting and the EN+MS strings, and the recommendation to build it on React Aria's hooks. Its last section notes where the build (#419-#426) departed from it. **Research only.**

## Page layouts at the wider width (2026-12-23)

[wide-layout-audit.md](wide-layout-audit.md): how Salary, Commitments, Tax relief, What you own and the Simulator use the 80rem page, measured with full data, against published layout guidance; a layout for each, and Atif's five decisions. **Research only.**

## Code audit (2026-12-22)

[code-audit.md](code-audit.md): the app and Worker code checked against frontend, React and security practice, and for readability, complexity and reuse, with what to fix first and what turning on Strict Mode found. Tests are out of scope.

[test-suite-audit.md](test-suite-audit.md): every unit and e2e test judged on standards, readability, usefulness, overlap and how it's split, with measured flakiness, timings and coverage, and what to fix first. Seven detailed reports, with a grade for each file, are in `test-suite-audit/`. **Research only.**

## Building the calculator tools and a skill (2026-12-25)

[building-mcp-and-skills.md](building-mcp-and-skills.md): how MCP servers and Agent Skills are designed, versioned, tested and distributed, what six companies do, and what it means for the Commitments and What you own tools and a Petawang skill, with a delivery order and six questions for the owner. **Research only.**
