# One Income page for employees and the self-employed

Status: **research only, nothing built.** Asked for by the owner on 2027-01-02, who wants to rename Salary to Income so it suits freelancers and sole proprietors too. Checked against main at `ff27fad7` and the law as of 2 January 2027. It builds on [self-employed-deductions.md](self-employed-deductions.md) and [self-employed-prototype-gaps.md](self-employed-prototype-gaps.md).

**[C]** confirmed in a primary source or the code, **[I]** inferred, **[U]** unknown. Recommendations are ours, not decisions.

## 1. Short answer

1. **"Income" is the right name for the page.** LHDN uses it for both groups. Keep "gross salary" for an employee's amount.
2. **The name is the small part.** The bigger one is that every page after Salary expects an employee's payslip: PCB, an employer and a monthly salary.
3. **The pages can still work the same way.** They need three figures from Income: what's left a month, EPF paid, and what the year's tax is worked out on. An employee and a freelancer can both give those.
4. **The 2027 tax law is out**, and it changes this group's figures (§5).

## 2. The name

| Question | Finding |
|---|---|
| What does LHDN call it? | "Statutory income" from "sources of business(es)" and from "sources of employment". One word covers both. [C] [I1] items B1a, B7 |
| How does LHDN split people? | By whether they carry on a business: Form B if so, Form BE if not. [C] [I1] |
| What does our glossary say? | It tells us to avoid "income" and "pendapatan" for *gross salary*, *total pay* and *take-home*. [C] CONTEXT.md. That still holds, because those are parts of the page, not its name |

**Two places where the new name could confuse people:**

- **Zakat.** Commitments already has a kind called "Income (pendapatan)", and "Use Salary's figure" beside it. With the rename that would read "Use Income's figure", about zakat on income. These lines need rewriting, not replacing a word.
- **Other income.** Rent, dividends and a side job are income too. The page has to say early what it covers.

"How are you paid?" at the top answers the second. Two choices are enough to start: "By an employer" and "I work for myself".

**What the rename touches:** the word Salary or salary is in 15 English wording files and their Malay pairs, about 190 lines in English and 350 in Malay. Most mean the amount ("your salary") and stay. Only the lines that name the page change, such as "Change in Salary" and "Your pay on Salary". Pay changes and Tax relief have the most. 59 test files mention the page or its address. Code names don't need to change.

**Keep `/salary` as the address.** Prefilled links, `llms.txt`, the AI tools and search results use it. The search title can stay "Salary take-home calculator for Malaysia" until the page does both jobs.

## 3. What was merged, and what it means here

| Merged on 1 and 2 January | Effect on the self-employed |
|---|---|
| Payments every 3 and 6 months, with the next due month | Helps with yearly bills. CP500 is every two months, which isn't a choice, so it still has no natural place |
| One Zakat row with eight kinds | "Business (perniagaan)" is already there. What's missing is working out the amount |
| Zakat through an employer counts only above PCB | With no PCB there's nothing to cover it. Someone without an employer shouldn't see the "through my employer" choice |
| A zakat paid once, and a figure for one year, on Tax relief | Fits income that changes from year to year |
| One zakat calculation read by every page | Business zakat has one place to go |

The prototype was made before all of this, so its Commitments and zakat screens are out of date.

## 4. What each page takes from Salary today

| Page | Takes | For the self-employed |
|---|---|---|
| **Header** | Whether salary, age and status are filled in | Needs its own test. Today no salary means "Add details" |
| **Commitments** | Take-home, PCB, Salary's zakat | Works with what's left after deductions. PCB is none |
| **DSR and NDI** | Take-home | See the definition below |
| **Your map** | Take-home with its full breakdown | The picture needs its own parts: costs, tax, SOCSO, EPF |
| **What you own, Simulator** | Employee and employer EPF from the salary | No employer part. Voluntary EPF goes in as the person's own amount |
| **Tax relief** | Taxed pay, EPF, SOCSO and EIS, PCB | Profit in place of pay. CP500 paid in place of PCB |
| **Pay changes** | Salary, month by month under LHDN's PCB method | Doesn't apply. Hide it, or say it's for employees |
| **AI tools and links** | A salary, age and status | Stay employee-only at first, and say so |

**DSR and NDI need care.** BNM defines net income as gross income minus tax and other statutory deductions ([commitments-source-check.md](commitments-source-check.md), row 3). Two things follow:

- **Voluntary EPF isn't a statutory deduction.** If someone puts RM500 a month into EPF by choice, "left after deductions" is RM500 lower than BNM's net income, so DSR would look worse than BNM's method gives. [I] The page needs both figures, or has to put voluntary EPF after the line DSR uses.
- **Tax has to come off.** It isn't taken monthly, but DSR without it would look better than it should. Use a twelfth of the year's estimate. [I]

How lenders count this income is still their own practice, and BNM's page gives no rule for the self-employed. [U]

**Saved details.** The saved record has a salary and no "how are you paid". Adding one, with employee as the default, keeps everyone's saved details working. [I] The self-employed amounts are best kept apart from the salary, so switching between the two loses nothing.

## 5. The 2027 law is out

The **Finance Act 2026 (Act 890)** was published on **31 December 2026**, with royal assent on 26 December. [C] [I2] This replaces "not law yet" in the two earlier documents. From YA2027:

| Change | Was | Now | Where |
|---|---|---|---|
| Personal relief | RM9,000 | **RM12,000** | s.6(a)(i) |
| Tax on RM70,001 to RM100,000 | 19% | **18%** | s.12 |
| Tax on RM100,001 to RM150,000 | 25% | **24%** | s.12 |
| SOCSO relief, up to RM350 | Employee SOCSO and EIS | **Also LINDUNG Kendiri in the three required sectors** | s.6(a)(v) |
| New SOCSO relief, up to RM150 | None | **LINDUNG Kendiri in the other sectors**, and LINDUNG 24 | s.6(a)(v) |
| Small items claimed in full | RM2,000 each, RM20,000 a year | **RM3,000 each, RM30,000 a year** | s.13(b) |

The Act names paragraphs 1, 9 and 10 of Act 789's schedule. LHDN's PCB document names the three sectors: passenger transport, goods or food transport, and hawkers. [C] [I3]

**Example.** Made up: single, RM60,000 profit, personal relief only. Tax is **RM1,610** for YA2026 and **RM1,380** for YA2027.

**CP500:** from YA2028, a request to change it must be made online. Act 891, s.6. [C] [I4]

**This also affects employees.** LHDN updated its PCB method for 2027 on 1 January 2027, with the RM12,000 relief and the new rates. [C] [I3] Petawang has offered 2027 since 2 January 2027 (#675), so this page no longer waits on it.

## 6. Suggested shape

**Top of the page:** "How are you paid?", then the matching form.

| | By an employer | I work for myself |
|---|---|---|
| Asks | Gross salary and other pay | Sales or fees, and costs |
| Takes off | EPF, SOCSO, EIS, PCB | SOCSO plan and EPF, if any |
| Shows | Take-home | Left after deductions |
| Tax | In PCB each month | The year's estimate, on its own line |

**Monthly or yearly?** Save a usual month, and let people type a year's total instead. Every other page reads a month, and Salary already takes a month as the same all year. The tax is still worked out by the year. The weak point is uneven income: a usual month is only an average, and the page should say so.

**Accurate or estimate?** An estimate, said plainly. Income, costs and tax reliefs are only known once the year ends.

**Leave out of a first version:** a job plus side income, app drivers' 1.25%, capital allowances, partnerships and losses. Anyone with both a job and a business gets a wrong tax figure from either form, so the page must say that before they start.

## 7. Questions for the owner

1. **Who first?** Sole proprietors and freelancers paid directly, or app drivers as well? We suggest the first two, because they share the same rules.
2. **Is a usual month right**, with a year's total as another way to enter it?
3. **Sales and costs, or just profit?** We suggest both boxes, because zakat on business also starts from sales less costs.
4. **Should voluntary EPF be taken off before "left after deductions"?** We suggest showing it below that line, so DSR keeps to BNM's definition.
5. **2027 rules first?** Yes, the owner decided, and they're live (#675).

## 8. Not confirmed

- Whether someone pays both business zakat and income zakat on the same profit. We assume not, and didn't look it up.
- Who gets the 2027 government matching for LINDUNG Kendiri, for which plan, and from when. PERKESO's [Belanjawan 2027 page](https://www.perkeso.gov.my/belanjawan-2027.html), opened 2 January 2027, repeats the Budget's 70% for the 17 voluntary sectors and 35% to 50% for e-hailing and p-hailing. [C] We found no open scheme or amounts there, and nothing for hawkers or transport outside the apps, who paid full price in 2026. Use the full price of each plan until PERKESO publishes them.
- How BNM expects lenders to treat self-employed income. Our search found only its 2011 notice and 2018 remarks.

## Sources

Read 2 January 2027.

- **[I1]** LHDN, [Form B explanatory notes 2025](https://www.hasil.gov.my/wp-content/uploads/explanatorynotes_b2025_1.pdf).
- **[I2]** [Finance Act 2026 (Act 890)](https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3901594_BI/ACT%20890%20-%20FINANCE%20ACT%202026.pdf), Attorney General's Chambers: ss.3, 6, 12, 13. Dates from its page on the same site.
- **[I3]** LHDN, [PCB computerised calculation, 2027](https://www.hasil.gov.my/wp-content/uploads/Spesifikasi-Kaedah-Pengiraan-Berkomputer-PCB-2027.pdf), updated 1 January 2027.
- **[I4]** [Measures for the Collection, Administration and Enforcement of Tax Act 2026 (Act 891)](https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3901595_BI/Act%20891.pdf): ss.3(2), 6.
