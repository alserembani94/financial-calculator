# Salary by month: a year with known and assumed pay

Status: **research only, nothing built.** Asked for by the owner on 2026-12-24: enter the pay already known (say January to June), assume a flat salary for the rest of the year, and work out the breakdown. Two uses: the rest of the financial year, and comparing an offered salary with the current one.

Figures are for 2026 rules, single, age 30, basic pay only, no zakat through payroll and no TP1 claims, unless stated. **[F]** is stated by the source cited. **[I]** is our inference. Worked figures are **computed by us**, not LHDN output (§6 says how the model was checked).

## 1. Short answer

**Yes, it can be done, and it matches how PCB already works.**

- **PCB is the only one of the four deductions that looks at the rest of the year.** Each month LHDN's formula takes what's been paid so far, assumes this month's pay continues to December, and spreads the tax left over the months left. "Known until June, flat from July" is the formula's own assumption.
- **It needs only totals for the months already paid:** taxable pay, EPF and PCB (and zakat, if taken through payroll). Month-by-month figures add nothing to PCB.
- **EPF, SOCSO and EIS are worked out one month at a time.** The new salary's own row is enough.
- **The monthly gain in accuracy is small for a modest raise and large for a big one.** From RM5,000 to RM6,500 in July, PCB is RM250.00 a month, against RM262.50 in today's flat breakdown. From RM5,000 to RM10,000, it's RM728.35 against RM929.20.
- **The bigger finding is the change of employer.** If the new employer isn't told about the earlier job (Form TP3), PCB can be far too low and the person owes the rest when they file. In the RM5,000 to RM6,500 example that's RM1,500.
- **Comparing an offer is a separate question.** A fair comparison is a full steady year of each salary, which Petawang can already work out. The rest-of-this-year figure is affected by when the change happens.

**Recommended:** ask for pay as periods ("January to June, RM5,000; July to December, RM6,500"), not twelve boxes, with totals from a payslip as an optional, more exact way in. Build the side-by-side steady-year comparison separately (§5).

## 2. How PCB uses earlier months

The formula, from LHDN's 2026 specification §D(b)(1) ([S1]; written out in [pcb.md §3.1–3.2](pcb.md#31-variables)):

| What it takes | Symbol | From |
|---|---|---|
| Taxable pay already received this year | Y | Payslips, or TP3 C1 |
| EPF already deducted | K | Payslips, or TP3 C3 |
| PCB already deducted, without CP38 | X | Payslips, or TP3 C5 |
| Zakat and departure levy already taken | Z | TP3 C4 |
| TP1 reliefs already claimed | ∑LP | TP3 part D |
| This month's pay and EPF | Y1, K1 | The new salary |
| Pay for each month left, always equal to Y1 | Y2 | Assumed by the formula |

- **[F]** Y, K, X, Z and ∑LP are all running totals ([S1] §D(b)(1), §E.10). So two people with the same totals in June get the same PCB in July, however the months were made up.
- **[F]** Each month re-projects the year and takes off what's been deducted, so a pay change corrects itself over the months left. **No earlier month is reopened.**
- **[F]** LHDN's 2027 specification says there's no change to the formula ([S2] §C), although its rates come from Budget 2027. Under the project's rule, those rates can't be used until gazetted.

### What happens when pay changes

| Case | PCB, Jan–Jun | PCB, Jul–Dec | Year's PCB | Year's tax | Left to settle |
|---|---|---|---|---|---|
| Raise, RM5,000 to RM6,500 | 110.00 | 250.00 | 2,160.00 | 2,160.00 | 0 |
| Cut, RM6,500 to RM5,000 | 262.50 | 97.50 | 2,160.00 | 2,160.00 | 0 |
| Small raise, RM3,300 to RM4,000 | 0 | 12.35, then 12.30 from Nov | 74.00 | 74.00 | 0 |
| Large raise, RM5,000 to RM10,000 | 110.00 | 728.35, then 728.30 from Nov | 5,030.00 | 5,030.00 | 0 |
| Large cut, RM8,000 to RM3,000 | 514.20, then 514.15 from Apr | 0 | 3,085.05 | 1,830.00 | **1,255.05 refund** |

- **A raise or a modest cut settles by December.**
- **A large cut may not.** Once more has been deducted than the year's tax, the formula gives nothing or less than nothing, and no PCB is taken. It has no step that pays money back ([S1] §D(b)(1)). The excess comes back through the tax return, because electing PCB as final tax gives up a refund ([S3] para 2.2) **[F]**.
- **The RM10 rule still applies.** A month whose PCB is under RM10 isn't deducted, and the amount carries into later months ([pcb.md §3.6](pcb.md#36-rounding-and-minimums-spec-2026-e14-e6)). A change late in the year can leave a small amount uncollected.
- **A bonus fits the same way.** With the raise above and an RM6,500 bonus in December, December's PCB is RM965.00 (250.00 for the salary and 715.00 for the bonus), and the year still settles at RM2,875.00.

### Against today's Salary page

Petawang uses the salary typed for all 12 months ([v1-baseline.md §3](v1-baseline.md#3-fixed-assumptions), D5).

| From July | Flat today: PCB | By month: PCB | Flat today: take-home | By month: take-home |
|---|---|---|---|---|
| RM5,000 to RM6,500 | 262.50 | 250.00 | 5,436.20 | 5,448.70 |
| RM6,500 to RM5,000 | 110.00 | 97.50 | 4,268.20 | 4,280.70 |
| RM5,000 to RM10,000 | 929.20 | 728.35 | 7,884.50 | 8,085.35 |

## 3. Changing employer

### With Form TP3

- **[F]** An employee who joins during the year submits TP3 to the new employer, and its amounts go into the formula as Y–K, X, Z and ∑LP ([S1] §E.10). The form says employers "hendaklah meminta" (must ask for) it if the person worked elsewhere in the same year ([S4], notes), and LHDN's notes tell employers to make sure new staff complete it ([S5]).
- **Result:** the same as a raise with one employer. RM250.00 a month, nothing left to settle.

### Without it

The new employer's totals start at zero, so its payroll sees a year that began in July. This follows from the formula with Y, K and X at 0. LHDN publishes no worked example, but its 2026 calculator gives the app's PCB for a new employer both with and without the earlier pay typed in (`lhdnCalculator2026ChangingPay` in `data/pcb-verification-cases.json`, 2026-12-26, #577). Payroll software could still behave differently.

| From July | PCB a month without TP3 | With TP3 | Owed at filing without TP3 |
|---|---|---|---|
| RM5,000 to RM6,500 | 0 | 250.00 | **1,500.00** |
| RM5,000 to RM10,000 | 220.00 | 728.35 | **3,050.00** |
| RM6,500 to RM5,000 | 0 | 97.50 | **585.00** |

The payslip looks better by the same amount that falls due later. That is worth showing as a fact: "Without TP3, PCB would be about RM0, and about RM1,500 of the year's tax would be left for your tax return."

### A month with no pay

With July unpaid and RM6,500 from August, and TP3 given: PCB is RM162.00 a month, and the year settles at RM1,470.00. EPF, SOCSO and EIS are nil for a month with no wages ([socso.md §3](socso.md), s.9(1); [epf.md](epf.md), s.43(1)). Without TP3, PCB is nil and RM810.00 is left to pay.

### Filing the return

- **[F]** The choice to treat PCB as final tax and not file needs "the same employer in that year of assessment" (Income Tax Act s.77C(1)(c), [S6]). LHDN's practice note allows less than 12 months with that one employer ([S3], YA2015 onward), so a first job starting in July can still qualify.
- **So someone with two employers in the year can't use that choice**, and the ordinary duty to file in s.77 applies if they're chargeable. **[I]** for how it applies to people whose tax is nil; check before writing copy.

## 4. The other deductions

| | Depends on earlier months? | What to do |
|---|---|---|
| EPF contribution | **No.** One calculation per wage month ([epf.md §3.4](epf.md#34-bonus-commission-arrears-and-separate-payroll-runs)) | Use each period's salary |
| EPF tax relief | **Yes.** RM4,000 for the whole year, across employers | Carry K; TP3 C3 does this |
| SOCSO and EIS | **No.** The month's wage picks the row; RM6,000 ceiling each month ([socso.md §3](socso.md), [eis.md §3](eis.md)) | Use each period's salary |
| Zakat | **Yes.** Assessed on the year against the nisab ([zakat.md §3.9](zakat.md#39-bonus-and-irregular-income)) | Use the year's pay and EPF |

- **Zakat example.** RM5,000 then RM6,500 counts RM49,410.00, so RM1,235.25 for the year. The flat page at RM6,500 says RM1,435.50.
- **LINDUNG 24 Jam (SKBBK) started in June 2026.** Petawang includes it for all 12 months (decision N1). That's harmless for July to December, and doesn't touch PCB. It would overstate deductions for January to May if past months were shown or added up: RM37.15 a month at RM5,000. **Don't recreate past payslips.** Show the months ahead, and take past amounts as entered.
- **Age** stays one whole-year figure (decision D3). Someone turning 60 mid-year would need month-level age, which this doesn't solve.
- **A part month in a new job.** The formula projects that smaller pay to December, so the first month's PCB comes out low and later months correct it. Suggest leaving this out and saying so.
- **Rules by year.** All months must fall in one calendar year, because tax restarts in January.

## 5. What to ask for

| Way in | Asks | Right when | Wrong when |
|---|---|---|---|
| **A. Periods** | Salary and start month for each period | Pay was steady within each period | Earlier months had a bonus, overtime, allowances or unusual PCB |
| **B. Totals so far** | Taxable pay, EPF and PCB up to a month | Always, for PCB, with zakat and TP1 claims added where they apply | The person can't find the totals or types the wrong ones |
| **C. Month by month** | Up to 12 salaries | The same as A, with uneven pay | Same gaps as A, unless EPF and PCB are asked too, which makes 36 boxes |

**Recommended: A, with B as an optional step.** A needs one extra amount and one month for the usual case. B is what LHDN's own form carries, so it handles a past bonus without asking about it. C asks the most and gives PCB nothing that B doesn't.

One more question matters for a new job: **"Is this with a new employer?"** If yes, show both results, with and without TP3, instead of asking whether the person has given the form.

### Comparing an offer

Two different questions, best kept apart:

1. **A full steady year of each salary.** Both columns use the same rules, so only the salary differs.

| A month, steady year | RM5,000 | RM6,500 | Difference |
|---|---|---|---|
| Take-home | 4,268.20 | 5,436.20 | +1,168.00 |
| Into EPF, both shares | 1,200.00 | 1,495.00 | +295.00 |
| PCB | 110.00 | 262.50 | +152.50 |

2. **The rest of this year if the change happens in a given month.** This is §2 and §3. It answers "what will my payslip show?", not "which pays more?": the RM5,448.70 above includes tax room left from the lower months and won't repeat in January.

Under [ADR-0001](../adr/0001-education-not-advice.md), show the figures and the differences only. No "better offer", no score, no salary to ask for and no working backwards from a wanted take-home. Say what isn't counted: allowances, bonus, medical cover, leave and travel.

## 6. Model and checks

A throwaway script implemented [pcb.md §3.2 and §3.8](pcb.md#32-normal-remuneration-each-month) in exact decimals, with EPF from the Third Schedule table. It isn't in the repo. Before use, it matched these to the sen, all from [data/pcb-verification-cases.json](data/pcb-verification-cases.json):

- **Specification Exhibit 5, January to April:** 110.00, 110.00, 108.20, 833.70 (with TP1 claims and a bonus).
- **LHDN briefing slides p20, all 12 months:** RM3,500 to October, RM4,000 from November, RM10,000 bonus in October. This is an official example of a mid-year raise.
- **LHDN briefing slides p18:** RM4,000 with no EPF, 70.00 in every month.
- **LHDN's calculator (2024 page), January:** RM5,000, RM10,000, RM3,777 (nil), RM3,778 (10.00), and RM5,000 with a RM10,000 bonus.

**No official answer was found for a TP3 case.** LHDN's 2026 testing questions include one (Question 1, two employers, [S7]) but publish no answers. It also uses the C-suite 15% rate, which Petawang doesn't model.

## 7. What would change in the code

| Part | Today | Needed |
|---|---|---|
| `src/breakdown/rules.ts` | `annualTax()` takes one monthly salary and multiplies by 12; `pcbMonths()` spreads one yearly tax evenly | Tax from the year's pay and EPF, and a PCB function that carries totals and re-projects each month. The flat case must give today's figures |
| Reference script and golden cases | Flat year only | New cases, including the slides p20 example |
| Salary page and storage | One salary | Optional periods. An old saved record must still load |
| Prefilled links and calculator tool | One `gross` | Leave alone at first; `gross` stays the steady monthly salary |
| Commitments, Your map, What you own, projection | The flat take-home and EPF | **Keep them on the steady current salary.** A part-year take-home would shift DSR for reasons that end in December |
| Tax relief | Salary × 12 for income, EPF and PCB | It's a yearly page, so it's wrong for a year with a pay change. It should take the year's totals, or say it assumes a steady year |

**Overlap.** Bonus needs the same month-by-month PCB function, so the two should share one engine. The owner chose allowances, overtime and bonus as the next Salary fields (2026-12-24); they would sit inside a period. Issue #299 ("What if") is wider, covering loans and other decisions; the offer comparison could be its first small case, or stay on Salary.

## 8. Open questions

1. **Periods, totals or months?** Recommended: periods, with totals as an optional step.
2. **Where does it live?** Recommended: an optional "My pay changed this year" step on Salary, closed by default, so salary and age alone still work.
3. **Is comparing an offer part of it?** Recommended: a separate small feature showing two steady years side by side, built first because it needs no new tax maths.
4. **Show the result without TP3?** Recommended: yes, for a new employer, as two outcomes with no instruction.
5. **Which pages use the changed year?** Recommended: Salary's rest-of-year result and Tax relief only.
6. **Order against bonus and allowances?** Recommended: build the month-by-month engine once, then bonus and pay changes on top.

## 9. Not verified

- PCB without TP3 (§3) is our reading of the formula. Check one case against payroll software or a real payslip.
- How s.77's duty to file applies to someone with two employers and no tax due.
- Real payslips showing year-to-date totals. Many do, but no source was checked, so option B's ease is a guess.
- No user research was done on which use matters more.

## Sources

Opened 2026-12-24 unless noted.

- [S1] LHDN, *Specification for MTD Calculations Using Computerised Calculation Method 2026*: https://www.hasil.gov.my/wp-content/uploads/spesifikasi-kaedah-pengiraan-berkomputer-pcb-2026.pdf
- [S2] LHDN, the same for 2027: https://www.hasil.gov.my/wp-content/uploads/Spesifikasi-Kaedah-Pengiraan-Berkomputer-PCB-2027.pdf
- [S3] LHDN, Practice Note 1/2021, *Cukai Muktamad*: https://www.hasil.gov.my/wp-content/uploads/NA_1_2021.pdf
- [S4] LHDN, Form PCB/TP3 (1/2026): https://www.hasil.gov.my/wp-content/uploads/bm-borang-tp3-2026.pdf
- [S5] LHDN, TP3 explanatory notes 2026: https://www.hasil.gov.my/wp-content/uploads/nota-penerangan-tp3-2026.pdf
- [S6] Income Tax Act 1967, online text as at 1 January 2026, s.77C: https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf
- [S7] LHDN, MTD testing questions 2026: https://www.hasil.gov.my/wp-content/uploads/mtd-testing-question-2026.pdf
- Repository notes, linked where used: [pcb.md](pcb.md), [epf.md](epf.md), [socso.md](socso.md), [eis.md](eis.md), [zakat.md](zakat.md), [v1-baseline.md](v1-baseline.md), [owner-questions.md](owner-questions.md)
