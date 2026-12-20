# Tax relief page (*Pelepasan cukai*): what it would show and how it adds up

Research only, 2026-12-11. Nothing is built. It's for the planned standalone **Tax relief** page (Malay: *Pelepasan cukai*), as Atif decided it on 2026-12-12 ([commitments-tax-relief.md](commitments-tax-relief.md#update-2026-12-12-a-section-of-its-own)):

- Salary's numbers stay as they are, because they match the payslip. The page never changes Salary's take-home, Commitments' "Left after commitments", or net disposable income (NDI), which stays Bank Negara Malaysia's loans-only measure.
- The page reads what's already entered: Salary (income, EPF, SOCSO and EIS, marital status, children, zakat), Commitments (insurance, childcare, house loan, other payments and their purposes) and, later, What you own (SSPN, PRS, voluntary EPF). It adds one-off spending entered on the page itself, such as donations, medical bills, education fees, gadgets, sports and parents' care.
- It shows each relief against its limit, and an estimate of less tax for the year, worked out by running Salary's `annualTax()` twice.

It builds on, and doesn't repeat, [commitments-tax-relief.md](commitments-tax-relief.md) (which commitment kinds can qualify), [pcb.md](pcb.md) §3.13 and §4 (the annual tax and the relief table) and the year files [data/tax-ya2025.json](data/tax-ya2025.json), [data/tax-ya2026.json](data/tax-ya2026.json) and [data/tax-ya2027-proposed.json](data/tax-ya2027-proposed.json). **Sources:** LHDN's site (hasil.gov.my), the news sites and KWSP couldn't be reached from this session, so LHDN figures come from the repo's data files, which cite LHDN's PDFs and the Act, and were checked in the November deep pass. See [What I couldn't verify](#what-i-couldnt-verify).

## Short answer

1. **The page is feasible with the code that exists.** `annualTax()` in `src/breakdown/rules.ts` already takes an `extraRelief` in sen. "Less tax" = `annualTax(as Salary has it)` − `annualTax(with extraRelief)`, then zakat taken off both. That handles band edges and the RM35,000 rebate line. Donations can ride through the same `extraRelief`, once the page has capped them at 10% of aggregate income, because both come off before chargeable income.
2. **Most reliefs can lower monthly PCB, but only if declared to the employer on Form TP1.** Donations never can. Everything else waits for the annual return (Form BE). So the page's figure is "less tax for the year", not "more take-home".
3. **Nothing double-counts with Commitments or NDI**, because the page changes no other page's figure. The real risks are inside the page: one payment fed from two places (a Commitments line and a page entry), EPF counted again as voluntary EPF, and zakat counted twice.
4. **Mandatory EPF fills the RM4,000 EPF relief from a monthly salary of RM3,020.01** (RM335 a month on the Third Schedule, RM4,020 a year). Above that, voluntary EPF can only use life insurance's RM3,000. The earlier note's "about RM3,031" was 11% without the table's rounding.
5. **YA2025 and YA2026 are law. YA2027 isn't yet.** The Finance Bill 2026 passed the Dewan Rakyat on 30 November 2026 (reported in the earlier doc), and I found no record of Dewan Negara passage, royal assent or gazette by 11 December 2026.

## 1. The words, as LHDN uses them

| English | Malay (LHDN) | What it does | Examples | On the page |
|---|---|---|---|---|
| Exemption | *pengecualian* | The income is never taxed | Some allowances and perquisites, part of a retrenchment payment | No: Salary's side, and Salary asks for salary without allowances (D4) |
| Deduction (gifts) | *potongan* (approved gifts and donations: *hadiah/derma yang diluluskan*) | Taken off **aggregate income** before reliefs, capped | Donation to an approved charity, wakaf | Yes, as its own block |
| Relief | *pelepasan* | Taken off **total income**, each with its own cap | Self, EPF, life insurance, medical, lifestyle | Yes: most of the page |
| Rebate | *rebat* | Taken off the **tax itself**, ringgit for ringgit | RM400 self rebate, zakat, umrah departure levy | Yes, after the tax |

A RM1,000 relief saves RM1,000 times the person's top rate (RM110 in the 11% band). RM1,000 of zakat saves up to RM1,000 of tax. That's why the page shouldn't add reliefs and rebates into one total.

## 2. How the year's tax is worked out

The order, from ITA s.5 (aggregate, total, chargeable income) and s.6A, as in [pcb.md §3.13](pcb.md#313-annual-tax-be-for-reconciliation):

| Step | Malay (BE form) | Petawang |
|---|---|---|
| 1. **Aggregate income**: employment income for the year | *pendapatan agregat* | `salary × 12` from Salary (no bonus or allowances, D4) |
| 2. Less **approved gifts**: 10% of aggregate income for most; some uncapped (s.44) | *hadiah/derma diluluskan* | Entered on the page |
| 3. = **Total income** | *jumlah pendapatan* | |
| 4. Less **reliefs**, each to its cap (s.45A–49) | *pelepasan* | Salary's (self, spouse, children, EPF) + the page's |
| 5. = **Chargeable income** | *pendapatan bercukai* | |
| 6. Tax at the year's rates (Sch.1 Part I) | *cukai dikenakan* | |
| 7. Less **rebates**: self and spouse RM400 each if chargeable income is RM35,000 or less, zakat, departure levy. All together never more than the tax: excess is lost (s.6A(4); PR 3/2023) | *rebat* | `annualTax()` already takes off the RM400 (through the spec's B values); zakat comes from Salary or Commitments |
| 8. = **Tax payable**, compared with PCB deducted: the difference is a refund or a balance | *cukai kena dibayar* | Shown as an estimate |

**How it maps to the code.** `annualTax()` takes `P = salary × 12 − reliefs(...)`, where `reliefs()` already counts self, spouse (category 2), RM2,000 per child and mandatory EPF up to RM4,000. The page passes everything else as `extraRelief`: the gifts allowed, the page's reliefs, and the extra s.49 amount below. Because the RM400 rebate is inside B and the result is floored at 0, `max(0, annualTax − zakat − levy)` gives the same answer as the pooled s.6A(4) cap.

**Worked example (2026 rules, by hand).** Single, RM6,000 a month, normal EPF (RM660 a month, so capped at RM4,000). Aggregate RM72,000; reliefs RM13,000; chargeable RM59,000; tax RM2,490. Add SOCSO and EIS (RM350, see §5), life insurance RM3,000 and a RM1,000 donation to an approved body: chargeable RM54,650, tax RM2,011.50. **About RM478 less for the year.**

**The rebate line.** From [pcb.md §3.13](pcb.md#313-annual-tax-be-for-reconciliation): chargeable income RM36,000 gives tax RM660. A RM1,000 donation brings it to RM35,000: tax RM600 less the RM400 rebate, RM200. **RM460 less from RM1,000**, which a "times your rate" shortcut (RM60) gets badly wrong.

### EPF and life insurance share one RM7,000 (s.49)

ITA s.49(1)(a) gives up to RM3,000 for life insurance, family takaful **or additional voluntary EPF**. s.49(1)(b) gives up to RM4,000 for EPF, mandatory and voluntary together. Combined, never more than RM7,000. The rule in [data/tax-ya2026.json](data/tax-ya2026.json) (`section49Rule`, checked against LHDN's e-BE YA2025 notes G17):

```
epfPart    = min(4,000, mandatory + voluntary)
voluntaryLeft = voluntary − (epfPart − mandatory, if above 0)
lifePart   = min(3,000, life insurance + voluntaryLeft)
s.49 total = epfPart + lifePart          (at most 7,000)
```

- **When mandatory EPF fills RM4,000:** from a salary of **RM3,020.01 a month** under 60 (Third Schedule Part A row 3,020.01–3,040.00: RM335 a month, RM4,020 a year; [data/epf-third-schedule-2025-10-partA.json](data/epf-third-schedule-2025-10-partA.json)). One row lower gives RM333 a month, RM3,996 a year.
- **Example:** RM6,000 a month, RM1,500 of life insurance and RM2,000 of voluntary EPF. Without the voluntary EPF, s.49 is RM5,500. With it, RM7,000: the voluntary EPF adds RM1,500, not RM2,000. With RM3,000 of life insurance already, it adds nothing.
- **For the code:** Salary's `reliefs()` already counts `min(EPF × 12, 4,000)`. The page passes `s.49 total − min(mandatory × 12, 4,000)` as extra. From age 60 there's no employee EPF, so voluntary EPF can use the whole RM7,000 if it's at least RM4,000.

## 3. Every relief, gift and rebate, with where its number comes from

Caps in RM a year. **TP1** = can be declared on Form TP1 so monthly PCB goes down (item number from LHDN's 2026 TP1 notes). **BE only** = only at filing. **Source** = which Petawang page feeds it. The legal references are the Act as at 1 Jan 2026, through the data files.

### Reliefs, YA2025 and YA2026 (both law)

| Relief | YA2025 | YA2026 | Who it covers | Legal ref | TP1? | Source in Petawang |
|---|---|---|---|---|---|---|
| Self | 9,000 | 9,000 | Self | s.46(1)(a) | Automatic | Salary (already in `reliefs()`) |
| Disabled self (extra) | 7,000 | 7,000 | Self, registered with JKM | s.46(1)(e) | Employer status | Not supported (Salary doesn't ask) |
| Spouse, or alimony to a former wife | 4,000 shared | 4,000 | Spouse with no income or joint assessment | s.45A; s.47 | Category 2; alimony C10 | Salary (married, spouse not working). Alimony: page entry or not supported |
| Disabled spouse (extra) | 6,000 | 6,000 | Only where spouse relief applies | s.45A(1); s.47(1)(b) | Employer status | Not supported |
| Child under 18 | 2,000 each | 2,000 | Unmarried child | s.48(1)(a) | Employer status | Salary (children count, all treated as under 18, V4) |
| Child 18+ at A-level, matriculation and similar | 2,000 | 2,000 | | s.48(1)(b)/(c) | Employer status | Not supported (V4) |
| Child 18+ at diploma (Malaysia) or degree (abroad) | 8,000 | 8,000 | | s.48(3)(a) | Employer status | Not supported (V4) |
| Disabled child; disabled child 18+ studying | 8,000; 16,000 | same | | s.48(1)(d), (3)(a)(ii) | Employer status | Not supported (V4) |
| EPF, mandatory and voluntary | 4,000 | 4,000 | Self | s.49(1)(b) | Automatic (mandatory); C11(a) (voluntary) | Salary (mandatory); What you own (voluntary) |
| Life insurance, family takaful, or extra voluntary EPF | 3,000 | 3,000 | Self, spouse; **children added from YA2026** | s.49(1)(a) | C11(b) | Commitments: insurance, type "life" |
| PRS and deferred annuity (to YA2030) | 3,000 | 3,000 | Self | s.49(1D) | C12 | What you own |
| Education or medical insurance | 4,000 | 4,000 | Self, spouse, child | s.49(1B) | C13 | Commitments: insurance, type "medical or education" |
| SOCSO and EIS contributions | 350 | 350 | Self | s.46(1)(n) | C14 (optional) | Salary (employee SOCSO + EIS × 12) |
| Parents' and grandparents' medical, special needs and carer costs (full check-up and vaccination: 1,000 within) | 8,000 | 8,000 | Parents, grandparents | s.46(1)(c) | C1 | Commitments: other payment, family (only if it's care); page entry |
| Basic supporting equipment, disabled person | 6,000 | 6,000 | Self, spouse, child, parent | s.46(1)(d) | C2 | Page entry |
| Education fees, self (up-skilling courses: 2,000 within, to YA2026) | 7,000 | 7,000 | Self | s.46(1)(f) | C3 | Page entry |
| Medical: serious disease, fertility, vaccination (1,000), dental (1,000), check-ups and mental health (1,000), child learning disability (6,000 in 2025, **10,000** in 2026) | 10,000 | 10,000 | Self, spouse, child | s.46(1)(g), (h), (ha) | C4 | Page entry |
| Lifestyle: books, computer, phone, tablet, internet in own name, self-enrichment course | 2,500 | 2,500 | Self, spouse, child | s.46(1)(p) | C5 | Commitments: subscriptions or utilities (internet part); page entry |
| Sports: equipment, facility rental, competition fees, gym, training | 1,000 | 1,000 | Self, spouse, child, parents | s.46(1)(u) | C6 | Commitments: subscriptions (gym); page entry |
| Breastfeeding equipment, child up to 2, once every 2 years | 1,000 | 1,000 | Working mother | s.46(1)(q) | C7 | Page entry |
| Childcare: TASKA or TADIKA, child 6 or under; **from 2026** also a registered care centre (Act 506), child 12 or under | 3,000 | 3,000 | Child | s.46(1)(r) | C8 | Commitments: other payment, childcare |
| SSPN net deposit (to YA2027) | 8,000 | 8,000 | Deposits for own child, less withdrawals | s.46(1)(k) | C9 | What you own |
| EV charging, composting machine; **from 2026** food-waste grinder and home CCTV | 2,500 | 2,500 | Self | s.46(1)(v), (1A) | C15 | Page entry |
| First-home loan interest: house up to RM500,000 / RM500,001–750,000 | 7,000 / 5,000 | same | SPA 1 Jan 2025–31 Dec 2027, 3 years in a row, not rented out | s.46B | C16 | Commitments: house, with the page's questions |
| Tourist attractions and cultural events | — | 1,000 (YA2026 only) | Self | s.46(1)(sa) | C17 | Page entry |

Where the 2026 TP1 notes and the Act disagree, the Act wins: the notes cite "s.46C" for the first-home relief (the Act has s.46B), and they put the childcare age at 12 for all premises (the Act keeps 6 for TASKA and TADIKA).

### Gift deductions (s.44), all three years

| Gift | Limit | Legal ref | TP1? | Source |
|---|---|---|---|---|
| Money to an approved institution or fund | Shared: **10% of aggregate income** | s.44(6) proviso | **No, BE only** | Page entry |
| Money for an approved sports activity | Shared 10% | s.44(11B) | No | Page entry |
| Money or in kind for an approved national-interest project | Shared 10% | s.44(11C) | No | Page entry |
| Wakaf or endowment | Shared 10% | s.44(11D) | No | Page entry |
| Money to Federal or State Government, or a local authority | None | s.44(6) | No | Page entry |
| Library facilities; healthcare facility or medical equipment | 20,000 each | s.44(8), (10) | No | Not supported (rare) |
| Facilities for disabled people; artefacts, manuscripts, paintings | Amount or value as determined | s.44(9), (6A), (11) | No | Not supported (rare) |

The shared 10% applies from YA2020 (Act 823 s.8; PR 7/2025 para 5.2). LHDN's example: aggregate RM220,000, gifts RM26,000, RM22,000 allowed (PR 7/2025 Example 2). No carry-forward was found. Budget 2026 widened the scope (anti-corruption programmes under (11C), teaching hospitals under (11D)); Budget 2027 proposes school funds under (6).

### Rebates, all three years

| Rebate | Amount | Condition | Legal ref | TP1? | Source |
|---|---|---|---|---|---|
| Self | 400 | Chargeable income RM35,000 or less | s.6A(2)(a) | Built into PCB | Salary (inside `annualTax()`) |
| Spouse | 400 | Same, and spouse relief or alimony allowed | s.6A(2)(b), (c) | Built in for category 2 | Salary (category 2) |
| Zakat and fitrah | Amount paid, with receipt, to a Malaysian religious authority | Own payment | s.6A(3); PR 3/2023 | Through payroll, or TP1 D1(a) | Salary's zakat option, or a Commitments zakat line (one, not both) |
| Umrah or religious-trip departure levy | Levy paid (RM8 to RM150 a trip) | At most twice; not hajj | s.6A(2A), (2B) | TP1 D1(b) | Page entry |
| **All rebates together** | Never more than the tax | Excess lost | s.6A(4) | | |

Rebates are for residents only (s.6A(1)).

### YA2027: proposed, not law

Budget 2027 was tabled on 9 October 2026 ([MOF tax measures](https://belanjawan.mof.gov.my/pdf/belanjawan2027/ucapan/langkah-cukai.pdf)). **Status on 11 December 2026:** the Finance Bill 2026 passed the Dewan Rakyat on 30 November 2026; I found no Dewan Negara passage, royal assent or gazette. Until the Act is gazetted, the page can show these only as information, labelled "Proposed in Budget 2027, not yet law", and never in a calculation (product rules). Details in [data/tax-ya2027-proposed.json](data/tax-ya2027-proposed.json):

| Item | Proposal | Lampiran |
|---|---|---|
| Self relief | 9,000 → 12,000 | 2 |
| Rates | 19% → 18% (RM70,001–100,000); new 24% band to RM150,000; 30% from RM1 million | 1 |
| Parents' care | Widened to all care at home, day care or a care home; carer certificate or permit, no doctor's certificate | 3 |
| Medical → "health and well-being" | Adds post-natal care (3,000 within); breastfeeding equipment moves in (1,000) | 4 |
| Education fees | Any field, certificate to PhD; TVET 3,000 (self or spouse); non-work courses or children's tuition 2,000 | 5 |
| Lifestyle | Adds AI subscriptions and pet adoption and vet costs; courses move to education | 6 |
| Sports | Sports shoes, 300 within 1,000 | 7 |
| Tourist attractions | One more year, YA2027 | 8 |
| SOCSO | Mandatory LINDUNG KENDIRI inside the 350; plus 150 for voluntary schemes | 9 |
| Gifts | School funds under s.44(6) | 10 |

SSPN (to YA2027), EV charging (to YA2027) and the first-home SPA window (to 2027) end with YA2027 unless extended.

## 4. Points people often get wrong

1. **Relief isn't rebate isn't exemption isn't deduction.** See §1. LHDN's own pages use *pelepasan* for reliefs and *rebat* for rebates; zakat is a rebate (s.6A(3)), not a relief. Copy should never call a relief a "saving" of its full amount.
2. **Donations.** Only gifts to bodies approved under s.44(6) (or the other s.44 provisions) count, with the official receipt. They come off aggregate income, capped at 10% of it, and **can't go on TP1**, so they never change monthly PCB and only count if a return is filed ([pcb.md §3.13](pcb.md#313-annual-tax-be-for-reconciliation); `giftDeductions` in the year files). Money given to a person, a mosque fund that isn't approved, or a crowdfunding page doesn't count. The page can't check approval; it can say LHDN lists approved bodies.
3. **Voluntary EPF.** It shares the RM4,000 with mandatory EPF, which fills it from RM3,020.01 a month. Above that, only the life-insurance RM3,000 is left (§2). Showing "voluntary EPF: RM5,000" against a RM4,000 cap without this would overstate the relief.
4. **Insurance types.** Only life policies and family takaful (s.49(1)(a)) and education or medical policies (s.49(1B)) have a relief. Car, home, travel and other general insurance appear in neither paragraph, so they get none. A life policy with a medical rider splits: the medical part goes under the RM4,000, and the insurer's yearly statement shows the split (the earlier doc; not rechecked against LHDN here).
5. **First-home loan interest.** Interest only, never the principal or the whole instalment; SPA completed 1 Jan 2025 to 31 Dec 2027; first residential home; 3 years of assessment in a row from the first interest paid; not rented out; RM7,000 up to RM500,000, RM5,000 for RM500,001–750,000, nothing above (s.46B; PR 7/2025 para 6.16). Most people paying a house loan today signed before 2025 and get nothing.
6. **Lifestyle.** The internet bill counts only if the subscription is in the person's own name (LHDN reliefs page, through the earlier doc). Gadgets count in the year of purchase, for the person's own use. Whether a phone bought on instalment or BNPL counts in full in the year of purchase, or as paid, I couldn't confirm.
7. **Childcare premises.** Only a registered TASKA or TADIKA (child 6 or under) or, from YA2026, a registered care centre under Act 506 (child 12 or under). A babysitter, a relative or an unregistered centre doesn't count (s.46(1)(r), as substituted by Act 874).
8. **Parents' care isn't money sent to parents.** s.46(1)(c) covers medical treatment, special needs, carer costs, full check-ups and vaccination, with receipts. Monthly money for living costs gets nothing. (Older years had a separate parents' relief; I didn't check its years, so the page shouldn't mention it.)
9. **SSPN is the net deposit.** Deposits in the year less withdrawals in the year, up to RM8,000, until YA2027 (s.46(1)(k)). The balance doesn't count.
10. **Who may claim.** A relief goes to the person who paid. Children: a husband and wife choose who claims each child; where two people are each entitled (for example divorced parents) each gets half (s.48(4)). For childcare the sources conflict on whether both parents can claim for the same child ([pcb.md §4.4](pcb.md#44-relief-list-with-caps-and-tp1-eligibility)). Spouse relief needs the spouse to have no income or a joint assessment (s.45A, s.47; joint assessment under s.45).
11. **Residency.** A non-resident pays 30% flat, with no reliefs and no rebates (Sch.1 para 1A; s.6A(1)). Resident generally means 182 days or more in Malaysia in the year (s.7). Petawang assumes a resident (the v1 baseline).
12. **Keep receipts for 7 years.** LHDN can ask for them; a relief without evidence can be disallowed (ITA s.82A(1); [pcb.md §3.13](pcb.md#313-annual-tax-be-for-reconciliation)).
13. **Filing is how reliefs not on TP1 are claimed.** Reliefs not declared on TP1 lower tax only through the BE.
14. **PCB as final tax.** An employee with only employment income, one employer and no joint assessment may choose not to file, and PCB then becomes the final tax (s.77C; Practice Note 1/2021). Doing that gives up every relief not on TP1, every donation and any refund. The page should say so plainly, without telling anyone to file.

## 5. Double counting

**With Commitments and NDI: none, by design.** The page doesn't feed back. Salary's take-home stays the same, so Commitments' "Left after commitments" (take-home less all lines) and NDI (take-home less loan lines, BNM's definition) don't move. A relief is a separate estimate of tax for the year. Showing "about RM478 less tax" next to a take-home that doesn't include it isn't a double count, but the copy has to say why they differ: the take-home matches the payslip, and the payslip changes only through TP1.

**Inside the page: five places to be careful.**

| Overlap | Rule |
|---|---|
| **EPF** | Mandatory EPF comes from Salary and is already in `reliefs()`. Voluntary EPF comes from What you own. The page passes only the extra from the s.49 rule, never the mandatory EPF again. |
| **SOCSO and EIS, RM350** | Salary leaves it out of PCB on purpose (V3 in [owner-questions.md](owner-questions.md); it's optional on TP1). The page counts it from Salary's employee SOCSO and EIS × 12, capped at RM350. At RM4,200 a month or less the two together stay under RM350, so the full amount isn't automatic. Whether the SKBBK part counts is open ([data/tax-ya2026.json](data/tax-ya2026.json) `skbbkInclusion`). This is why the page's "tax for the year" will always differ a little from Salary's PCB × 12, even with nothing entered. |
| **Zakat** | Counted once: Salary's zakat when the option is on, or a Commitments zakat line, never both. `salaryZakatCounted()` in `src/commitments/index.ts` already makes this choice for Commitments; the page should use the same rule. It's a rebate, so it's taken off the tax after reliefs. Lower tax can leave part of a large zakat unused, so "less tax" compares tax after zakat both times. |
| **The same spending from two places** | A gym fee on a Commitments subscriptions line and a sports entry on the page; the internet in utilities and a lifestyle entry. The page should show Commitments amounts as filled in, which the person can change, not add a page entry on top. |
| **Monthly lines × 12** | A Commitments line counts `monthlyAmount() × 12`. A line added mid-year, or a policy that started in June, overstates the year. The page should let the person change the year's figure. |

Two limits on Salary's side carry over: aggregate income is salary × 12 without bonus or allowances (D4), so the 10% gift cap may be lower than the person's real cap; and every child counts as under 18 (V4).

### Decided 2026-12-12 (Atif, "all as suggested")

- **The result is PCB × 12 against the tax after reliefs,** shown as a possible refund when filing.
- **One TP1 question for the page:** "Have you told your employer about these on Form TP1?" If yes, the reliefs are already in the payslip's PCB, so no refund is shown for them.
- **Reliefs alone never make "pay more".** They only lower tax, so the page shows a possible refund or nothing. Copy explains that someone can owe more for reasons Petawang doesn't hold: a bonus, other income, or PCB deducted too low.
- **Always an estimate.** Salary's PCB is the year's tax divided by 12. Payslips use LHDN's month-by-month formula and rounding, so a small gap remains.
- **One EPF relief, not two.** Mandatory and voluntary EPF share RM4,000. Voluntary EPF can also use life insurance's RM3,000, which is the usual reason people think there are two.

## 6. Open questions for the Wayfinder map

1. **Which year?** The YA2026 return is filed in March and April 2027, so YA2026 is the year most people would use the page for, and it is `LATEST_YEAR` today. When YA2027 is gazetted, does the page move to it on 1 January (tax for the year now running) or stay on YA2026 until the filing season ends?
2. ~~**"Declared on TP1?"**~~ Decided: one question for the page (above). Was: ask per relief, so the page can say which part lowers monthly PCB and which comes back as a refund, or keep one sentence for all? Per relief is more accurate but adds a question to every line.
3. **House loan interest:** estimate from the #222 loan details, or ask for the year's figure from the bank statement? (Carried from the earlier note.)
4. **What you own before it exists:** until PR 267 lands, should SSPN, PRS and voluntary EPF be page entries, moved later, or wait?
5. **SOCSO and EIS RM350 with SKBBK:** count SKBBK toward the RM350 on the Act's reading, or leave it out until LHDN says? (Affects only salaries of RM4,200 or less.)
6. **How far down the list:** all 25 reliefs, or the common ones with "Other reliefs" folded? Rare ones (supporting equipment, breastfeeding, EV, tourism, departure levy) add copy in two languages.
7. **Gifts:** two inputs (approved bodies, capped; government, uncapped) as [pcb.md](pcb.md) question 13 suggests, or one?
8. **What's shown without a saved Salary:** caps used only, with no tax figure?

## What I couldn't verify

- **Finance Bill 2026 after 30 November 2026.** Web searches found nothing on Dewan Negara passage, royal assent or gazette; the news sites (thestar.com.my, bernama.com) and lom.agc.gov.my's listings couldn't be read from this session. The 30 November Dewan Rakyat passage comes from the earlier doc's source, not reopened.
- **No LHDN page or PDF was reopened.** hasil.gov.my doesn't resolve from this session. Every cap, TP1 item and legal reference here comes from the repo's data files and [pcb.md](pcb.md), which cite the Act as at 1 Jan 2026, the 2026 TP1 notes, PR 7/2025 and PR 3/2023.
- **KWSP, PTPTN and SC pages** returned 403 or a holding page, so voluntary EPF, SSPN and PRS details rest on the Act and the data files, not the schemes' own pages. Whether both parents can each claim RM8,000 SSPN for different deposits is unconfirmed (the data says "either parent").
- **LHDN's Malay terms on the BE form** (*hadiah/derma yang diluluskan*, *jumlah pendapatan*, *pendapatan bercukai*) are from the usual BE wording, not checked against the YA2025 form.
- **Medical rider split** and **internet in own name**: from the earlier doc's reading of LHDN's reliefs page and notes, not rechecked.
- **Lifestyle purchases on instalment or BNPL:** whether the full price counts in the year of purchase. Not found.
- **First-home relief with a joint loan:** how co-borrowers split it. Not found.
- **ITA s.82 subsection** for the 7-year record rule was not checked here. The LHDN check found it is s.82A(1) ([tax-relief-lhdn-check.md](tax-relief-lhdn-check.md)).
- **The worked examples** are my arithmetic on the 2026 brackets, not run through `annualTax()` (the code imports data through Vite, which a quick script can't load).

## Sources

- Income Tax Act 1967 as at 1 Jan 2026 (LHDN online text): s.5, s.6A, s.7, s.44, s.45, s.45A, s.46, s.46B, s.47, s.48, s.49, s.77C, s.82A(1), Sch.1. [hasil.gov.my](https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf)
- Finance Act 2025 (Act 874). [lom.agc.gov.my](https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3276537_BI/Act%20874%20-%20FINANCE%20ACT%202025.pdf)
- LHDN: [2026 PCB specification](https://www.hasil.gov.my/wp-content/uploads/spesifikasi-kaedah-pengiraan-berkomputer-pcb-2026.pdf), [2026 TP1 notes](https://www.hasil.gov.my/wp-content/uploads/nota-penerangan-tp1-2026.pdf), [Public Ruling 7/2025](https://www.hasil.gov.my/wp-content/uploads/pr-7-2025.pdf), [Public Ruling 3/2023](https://www.hasil.gov.my/wp-content/uploads/ku-3-2023-pencukaian-individu-bermastatutin-bahagian-iii-pengiraan-cukai-pendapatan-dan-cukai-kena-dibayar.pdf), [tax reliefs page](https://www.hasil.gov.my/en/individual/individual-life-cycle/income-declaration/tax-reliefs/). All through the repo's data files.
- MOF: [Budget 2026 speech](https://belanjawan.mof.gov.my/pdf/belanjawan2026/ucapan/ub26.pdf), [Budget 2027 tax measures](https://belanjawan.mof.gov.my/pdf/belanjawan2027/ucapan/langkah-cukai.pdf).
- EPF Act 1991, Third Schedule Part A (Oct 2025): [data/epf-third-schedule-2025-10-partA.json](data/epf-third-schedule-2025-10-partA.json).
- Legislative status: the doc [Tax reliefs for Petawang commitments](https://claude.ai/artifact/SgQPB9JpEstnTAzGpf9DWT), citing The Star, 30 Nov 2026.
- Code read on this branch: `src/breakdown/rules.ts` (`reliefs`, `annualTax`, `extraRelief`), `src/breakdown/index.ts`, `src/commitments/index.ts` (`KINDS`, `PURPOSES`, `Line`, `salaryZakatCounted`), `src/commitments/take-home.ts`.
