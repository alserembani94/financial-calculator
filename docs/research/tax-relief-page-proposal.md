# Tax relief page: a quick structure proposal

Draft, 2026-12-12. A starting point for the Wayfinder map, not a decision: the map may find a better shape. It builds on [tax-relief-page.md](tax-relief-page.md) (the rules and pitfalls) and [commitments-tax-relief.md](commitments-tax-relief.md) (how it fits the code). Malay lines are drafts for Atif's review.

## What the page is for

One question: **"If I file my return, roughly how much tax could come back?"** The page shows what your other pages already know, adds what you paid this year that they don't hold, and compares the year's tax after reliefs with the PCB your payslip takes (Salary's PCB × 12).

It never changes Salary, Commitments or Your map. It states facts and limits, and never suggests spending to use up a limit (ADR-0001).

## Name and place

- **Name:** "Tax relief" / "Pelepasan cukai". Route `/tax-relief` and `/ms/tax-relief`, as other pages keep English paths under `/ms/`.
- **Header:** a top-level item after Commitments: Salary, Commitments, Tax relief, Your map, More. It's a tool, not a guide. The laptop header already ran tight with Commitments (#197), so the Wayfinder should check the fit. If it doesn't fit, the fallback is the More menu under a "Tools" heading.
- **Links in:** a small card on Salary under PCB ("Possible refund when you file: about RM478") and one on Commitments under the insurance and childcare lines. Both are links only, and neither changes those pages' figures.

## Page order (phone; laptop puts inputs left and results right, as Commitments does)

1. **Heading and year.** "Tax relief" with one line: "For income tax for 2026, filed in 2027. Worked out with the 2026 rules." (*Untuk cukai pendapatan 2026, yang difailkan pada 2027.*)
2. **Result (the hero).**
   - Big figure: **"Possible refund when you file: about RM478"** (*Anggaran bayaran balik semasa memfailkan: kira-kira RM478*).
   - Under it, two lines: "PCB for the year, from Salary: RM2,490" and "Tax after your reliefs: RM2,012" (RM6,000 a month, single).
   - With nothing to claim: "No refund from what you've entered." With TP1 answered yes: "Already in your monthly PCB, so nothing extra comes back."
   - Without a saved salary: no figure. Instead: "Add your salary to see the tax figure", and the limits below still work.
3. **The TP1 question.** One question for the page, "Have you told your employer about these on Form TP1?" with Yes, No and Not sure, where Not sure counts as No (decided 2026-12-12).
4. **Already counted for you** (from Salary, read-only, with a link to edit there): yourself RM9,000, spouse, children, EPF, SOCSO and EIS (RM350), and zakat as a rebate. Each shows "RM x of RM y".
5. **From Commitments.** Each line that might count, with one short question:
   - Insurance: "Which kind?" Life or family takaful / Medical or education / Neither (for example car).
   - House loan: "Your first home, with the sale agreement signed 2025 to 2027?" If yes, the price band, then the interest for the year (estimate or typed in, a Wayfinder question).
   - Childcare: "At a registered TASKA, TADIKA or care centre?"
   - Subscriptions or utilities: "Is any of it a gym, sports or internet bill in your name?"
   - Lines that never count (car, personal, PTPTN, rent and so on) aren't listed. One line says so: "Car, personal and education loans, cards and rent don't have a tax relief."
   - The answers are kept by the tax page, against each line's id, so the Commitments form doesn't change.
6. **Paid this year** (entered here). An "Add" button opens the same sheet pattern as Commitments: pick a relief, type the year's amount, optionally a name. Common reliefs first:
   - Medical for you, your spouse or children
   - Parents' and grandparents' care
   - Course fees for yourself
   - Books, gadgets and internet
   - Sports
   - Childcare (when it isn't in Commitments)
   - SSPN
   - PRS
   - Voluntary EPF
   - Donations

   A last choice, "Other reliefs", opens the rare ones: supporting equipment, breastfeeding equipment, EV charging or composting, tourism (2026 only), and alimony. Each entry shows its limit and sub-limits as it's typed.
7. **How it adds up.** A short table: income for the year, donations taken off, reliefs taken off, chargeable income, tax, rebates (RM400, zakat), tax after rebates, and PCB × 12. It's the working, folded on a phone.
8. **What to know.** These are plain facts, not advice:
   - It's an estimate.
   - LHDN decides what counts.
   - Keep receipts for 7 years.
   - Donations only count when you file.
   - You can owe more if you had a bonus or other income.
   - Couples can't both claim the same child's relief in full.
9. **Sources.** LHDN, the Income Tax Act and the Finance Act, each with its date, as the other pages show.

## Data

- **Its own storage record,** say `petawang-tax`. It holds `{ tp1, answers: { [commitmentLineId]: tag }, entries: [{ id, relief, sub?, amount, name }] }`. "Clear saved details" clears it with the rest. Each field is checked on its own when read, as Commitments does.
- **Reads but never writes** Salary's and Commitments' records. A deleted Commitments line drops its answer on the next read.
- **What you own:** until it exists, SSPN, PRS and voluntary EPF are page entries. Later they're read from it, with the year's deposits, not balances.
- **Prefilled links:** not in the first version.

## Calculation (one pure module, say `src/tax/`)

```
gifts    = min(approved gifts, 10% of salary × 12) + uncapped gifts
extra    = Σ each relief's min(entered, cap, sub-caps)
         + (s.49 total − min(mandatory EPF × 12, 4,000))
         + min(SOCSO + EIS for the year, 350)
taxAfter = annualTax({ ...salary, extraRelief: extra + gifts }) − zakat used
pcbYear  = Salary's PCB × 12
refund   = tp1 ? 0 : max(0, pcbYear − taxAfter)
```

Everything is in sen. It reuses `annualTax()` and the year config, plus `salaryZakatCounted()`'s rule for zakat. The new caps go into the year config from `tax-ya2025.json` and `tax-ya2026.json`, beside `epfRelief`.

## A first version, if the map wants a small start

1. The result, the TP1 question, "Already counted for you" and "How it adds up".
2. "From Commitments", with insurance and childcare only.
3. "Paid this year" with the 10 common reliefs.

Later: the house loan (needs the interest question settled), "Other reliefs", the cards on Salary and Commitments, reading from What you own, and prefilled links.

## Questions this leaves for the Wayfinder

The 8 in [tax-relief-page.md §6](tax-relief-page.md) still stand, minus the TP1 one. This proposal adds four:

1. Top-level header item, or More?
2. Keep the Commitments answers on the tax page (as proposed), or ask them on the Commitments line?
3. Is "Possible refund" the right hero wording, or "Tax back when you file"?
4. Is the small first version right?
