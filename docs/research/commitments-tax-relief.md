# Tax relief on Commitments: can each line say whether it counts?

Research and recommendation only, 2026-12-11. Nothing is built. It checks the idea against the Commitments code on main (spec #205, merged 2026-12-11) and the Salary calculation. The relief rules themselves were checked in the doc [Tax reliefs for Petawang commitments](https://claude.ai/artifact/SgQPB9JpEstnTAzGpf9DWT) and in [data/tax-ya2025.json](data/tax-ya2025.json) and [data/tax-ya2026.json](data/tax-ya2026.json). This note doesn't repeat them.

## Short answer

**Yes, it's feasible, as an optional question on the lines that can qualify. It can't be worked out automatically**, except for zakat, which Petawang already treats as a rebate.

- Only 3 of the 10 kinds can ever count: house loan, insurance, and other regular payments. The other 7 never do (car, personal, card, BNPL, PTPTN, other loan, rent), so they shouldn't ask.
- None of the 3 can be decided from the kind alone. The insurance kind's own hint says "Life, medical, car", and car insurance gets no relief. A house loan counts only for a first home bought on an SPA from 2025 to 2027, and only the interest part. A childcare payment counts only at a registered centre.
- The tax side is cheap to add. `annualTax()` in `src/breakdown/rules.ts` already takes an `extraRelief`, unused today, so "tax with and without these reliefs" is two calls.
- **Recommendation:** show the reliefs as a separate estimate ("about RM770 less tax for the year"), and leave take-home and PCB as they are. Monthly PCB only goes down if the person declares the relief to their employer on Form TP1. Otherwise the money comes back as a refund after filing.

The right term is **tax relief** (*pelepasan cukai*): an amount taken off income before tax is worked out. A **rebate** (*rebat*) comes off the tax itself (zakat, the RM400 rebate). An **exemption** (*pengecualian*) means the income is never taxed. That last one is on the Salary side, not Commitments.

## What each kind can carry

| Kind | Can it count? | What the line would need to ask | Relief and 2026 cap |
|---|---|---|---|
| House loan | Sometimes | First home? SPA signed 2025 to 2027? Price up to RM500,000, or RM500,001 to 750,000? Then the interest for the year (see below) | First-home loan interest: RM7,000 or RM5,000, for 3 years in a row |
| Insurance | Sometimes | Which type: life or family takaful / medical or education / neither (car, home, travel) | Life RM3,000; medical or education RM4,000 |
| Other payment, childcare | Usually | Registered TASKA, TADIKA or care centre? | Childcare RM3,000 |
| Other payment, family | Rarely | Only parents' or grandparents' medical, care or carer costs; money sent for living costs doesn't count | Parents' care RM8,000 |
| Other payment, subscriptions | Sometimes | Gym or sports fees / internet in your name / neither | Sports RM1,000; lifestyle RM2,500 |
| Other payment, utilities | Partly | Only the internet bill, in your own name | Lifestyle RM2,500 (shared with books and gadgets) |
| Other payment, zakat | Yes | Nothing: it's a rebate, and zakat paid to a state zakat body counts in full | Rebate, up to the year's tax |
| Other payment, road tax, property, other | No (other: maybe) | Nothing for road tax or property. "Other" could carry a relief picked from a list | — |
| Car, personal, card, BNPL, PTPTN, other loan, rent | Never | Nothing | — |

Reliefs with no matching kind or purpose today: SSPN (RM8,000), PRS (RM3,000), voluntary EPF, education fees for yourself (RM7,000) and medical bills (RM10,000). SSPN, PRS and EPF are savings, not spending, so they may belong in the What you own work (PR 267) rather than Commitments. Education fees and medical bills are mostly one-off, which suits a monthly list poorly.

## Why not automatic

Automatic would mean deciding from the kind alone. For every kind but zakat, that would be wrong for a large share of people:

- **Insurance:** many people will enter car insurance here, so "insurance counts" would overstate the relief. Even a life policy often bundles a medical rider, and the two go under different caps. Only the insurer's yearly statement shows the split.
- **House loan:** most people paying a house loan today signed before 2025, or already own a home, so most wouldn't qualify. And the monthly amount is mostly principal, which never counts.
- **Childcare and family:** both depend on where the money goes, which the line doesn't say.

Petawang also can't check who paid, joint or separate assessment, residency, or whether the house is rented out. The answer should stay with the person, with a plain default of "No" or "Not sure", both counted as nothing.

The one sensible automatic case is a hint, not a decision: when someone picks the childcare purpose, the relief question can show first, open.

## How it fits the code

**Data (small).** Add one optional field to `Line` in `src/commitments/index.ts`, for example `relief?: "life" | "medicalEducation" | "firstHome" | "childcare" | "parentsCare" | "sports" | "lifestyle"`, plus the house loan's answers (price band, and interest for the year if asked). `lineFrom()` in `storage.ts` already checks each optional detail on its own and keeps it only on the kinds that have it, as it does for `purpose` and `contract`. A bad or missing value costs only that detail. No storage migration is needed, and prefilled links keep carrying kind and amount only.

**Counting (small).** A line's yearly amount is `monthlyAmount()` × 12, which already turns yearly and fortnightly amounts into monthly ones. Add up lines with the same relief and cap each relief. The 2026 caps come from `tax-ya2026.json`; they would need adding to the year config in `src/breakdown/data.ts`, beside `epfRelief`, as the existing reliefs are. Life insurance has its own RM3,000 cap and Salary caps mandatory EPF at RM4,000, so the shared RM7,000 cap needs no extra rule unless voluntary EPF is added later.

**Tax saved (small).** Commitments already runs Salary's `breakdown()` for take-home (`take-home.ts`). Tax saved for the year is `annualTax(without) − annualTax(with extraRelief)`. Working it out twice, rather than multiplying by a rate, handles reliefs that cross a tax band or the RM35,000 line where the RM400 rebate starts. Example, worked by hand on the 2026 rules: RM6,000 a month, single, normal EPF. Chargeable income is RM59,000 and tax RM2,490 for the year. With RM3,000 of life insurance and RM4,000 of medical insurance it drops to RM52,000 and RM1,720: **RM770 less for the year**, about RM64 a month if declared on TP1.

**Zakat (watch).** Salary counts zakat as a rebate up to the year's tax (`rebate = min(zakat, tax)`). If reliefs lower the tax, less of a large zakat can be used, so the figure to compare is tax after zakat, before and after. That keeps the two from being counted twice.

**Year.** Commitments always uses `LATEST_YEAR` (2026), and only years whose rules are law can be picked. Budget 2027 relief changes wait for the gazette, as the product rules say.

**House loan interest (medium).** The instalment isn't the interest. Two ways:

1. Ask for the year's interest from the bank's yearly statement. Exact, but one more number to find.
2. Estimate it from the loan details #222 already asks for: amount owed, monthly amount and months left. Those give the rate, and so the interest in the next 12 months. All three are optional today, so this works only when they're filled in, and it should be labelled an estimate.

Option 2 asks nothing new; option 1 is right when the estimate can't be made.

**Copy (medium).** A new question on three kinds, its choices, a summary block and a caveat, in English and Malay together.

## How it could look

On a line that can qualify, one optional question:

- English: **"Counts toward tax relief?"** Choices for insurance: "Life insurance or family takaful", "Medical or education insurance", "No, or not sure (for example car insurance)".
- Malay (draft for your review): **"Layak untuk pelepasan cukai?"** Choices: "Insurans hayat atau takaful keluarga", "Insurans perubatan atau pendidikan", "Tidak, atau tidak pasti (contohnya insurans kereta)".

Below the totals, a block that states facts and doesn't advise (ADR-0001):

- "Life insurance: RM2,400 of the RM3,000 limit" (*Insurans hayat: RM2,400 daripada had RM3,000*)
- "About RM770 less income tax for 2026, if you claim these" (*Cukai pendapatan kira-kira RM770 kurang untuk 2026, jika anda menuntutnya*)
- "Your monthly PCB only goes down if you tell your employer on Form TP1. Otherwise you claim it when you file. LHDN decides what counts, so keep your receipts for 7 years." (*PCB bulanan hanya turun jika anda memaklumkan majikan melalui Borang TP1. Jika tidak, anda menuntutnya semasa mengisi borang cukai. LHDN yang menentukan apa yang layak, jadi simpan resit selama 7 tahun.*)

"You could save more by topping up" would be advice, and stays out. So does any insurer or fund name.

## Update 2026-12-12: a section of its own

Atif's direction: Salary stays as it is, because its figures should match the payslip. Tax relief would be a section of its own, since donations, voluntary EPF and several other reliefs aren't commitments. Commitments lines can feed into it, but don't have to.

Things that are easy to get wrong, for the section's design and wording:

1. **These are reliefs and deductions, not exemptions.** An exemption means the income is never taxed (some allowances). Insurance, EPF and the rest are reliefs (*pelepasan*). Zakat is a rebate (*rebat*).
2. **A donation is a deduction, not a relief, and it works differently.** It comes off aggregate income before reliefs, capped at 10% of aggregate income, and only for gifts to LHDN-approved bodies with a receipt (s.44(6), (11B), (11C), (11D)). Gifts to government or local authorities have no cap. A donation can't be declared on TP1, so it never changes monthly PCB, and it only counts if a return is filed (`giftDeductions` in [data/tax-ya2026.json](data/tax-ya2026.json)).
3. **Voluntary EPF often adds no relief.** It shares the RM4,000 EPF cap with mandatory EPF. Mandatory EPF at 11% fills that cap from RM3,020.01 a month (the EPF table rounds up). Above that, voluntary EPF can only use life insurance's RM3,000, so someone who already pays RM3,000 of life insurance gets nothing extra from it. The section has to show this, or it will overstate the relief.
4. **The payslip's PCB can differ from Salary's.** Salary uses only the reliefs everyone gets. A payslip also takes in whatever the person declared on TP1. That's the reason to keep this section separate from Salary.
5. **The RM350 SOCSO and EIS relief belongs in this section, not Salary.** It's optional on TP1, so leaving it out of Salary matches most payslips (V3). But anyone with SOCSO can claim it on filing, so this section should count it, filled in from Salary.
6. **Spending in the year, not balances.** SSPN and PRS count deposits made in the year, less SSPN withdrawals. The balances belong to What you own (PR 267); this section only asks what went in this year.
7. **One person's claim.** A relief goes to the person who paid. A couple can't both claim the same child's childcare or SSPN in full.

What the section could hold: one list per relief (insurance, medical, education, lifestyle, sports, parents, childcare, SSPN, PRS, voluntary EPF, first-home interest), a donations line, and zakat as a rebate. Each shows the amount entered against its limit, with an estimate of less tax for the year worked out from Salary's annual tax, and a note that only TP1 changes monthly PCB, and donations never do.

## Open questions for Atif

1. ~~Separate estimate or lower PCB in take-home?~~ Decided 2026-12-12: separate section, Salary unchanged.
5. ~~Where the section lives?~~ Decided 2026-12-12: its own page. It reads amounts from Salary, Commitments and later What you own, asks the qualifying questions itself, and keeps its own entries for one-off spending (donations, medical, education, gadgets, sports, parents' care) that no other page holds.
2. House loan interest: estimate it from the loan details, or ask for the year's figure?
3. SSPN, PRS and voluntary EPF: the section asks for the year's deposits. Should it also read balances from What you own once that exists, or stay separate?
4. ~~Add the RM350 SOCSO and EIS relief to Salary?~~ No: Salary stays as the payslip. The section counts it instead.

## Sources

- [Tax reliefs for Petawang commitments](https://claude.ai/artifact/SgQPB9JpEstnTAzGpf9DWT): the checked relief list, caps by year, and YA2027 status (passed the Dewan Rakyat 30 Nov 2026, not gazetted).
- [LHDN tax reliefs page](https://www.hasil.gov.my/en/individual/individual-life-cycle/income-declaration/tax-reliefs/), [pcb.md](pcb.md), [data/tax-ya2026.json](data/tax-ya2026.json): the 2026 caps and TP1 items.
- Code on main at c915731: `src/commitments/index.ts`, `storage.ts`, `take-home.ts`, `wording.ts`; `src/breakdown/index.ts`, `rules.ts`, `data.ts`.
