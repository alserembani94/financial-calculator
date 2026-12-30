# What the self-employed and sole proprietors have to pay

Status: **research only, nothing built.** Asked for by the owner on 2026-12-30: which payments the rules ask of self-employed people and sole proprietors, not only EPF, SOCSO and EIS. Rules are as of **30 December 2026**, for Year of Assessment (YA) 2026. See also issue #620 (idea) and [owner-questions.md](owner-questions.md) X3.

How sure each finding is:

- **[C] Confirmed:** we read the primary source (an Act, a gazette, or the agency's own page).
- **[I] Inferred:** our reading of a confirmed source. The source doesn't say it outright.
- **[R] Reported:** only a secondary source, or a search excerpt.
- **[U] Unknown.**

Source numbers such as [S1] are listed in §10. This file explains rules. It isn't advice.

## 1. Short answer

**Nobody deducts anything for a sole proprietor, with two exceptions** (§5). There's no payslip and no employer's share. They work out and pay everything themselves.

| Payment | Required? | How much | When |
|---|---|---|---|
| Income tax on profit | **Yes**, once there's chargeable income | Normal individual rates, 0% to 30% | Form B by 30 June |
| Tax instalments (CP500) | **Yes, if LHDN sends the notice** | LHDN sets it, usually from last year's tax | Six a year on the 2026 form, from 1 March |
| SOCSO self-employed scheme (LINDUNG Kendiri) | **Yes in 3 sectors:** passenger transport, goods or food delivery, hawkers. Voluntary in the other 17 | RM157.20 to RM592.80 a year | In advance |
| SOCSO for platform work | **Yes** | 1.25% of each job, deducted by the platform | Every job |
| EPF | No, voluntary | From RM1, up to RM100,000 a year | Any time |
| EIS | No. There's no scheme for the self-employed | None | None |
| PCB | No | None | None |
| Business zakat | A religious duty for Muslims who meet the conditions | 2.5% | After a full year |
| SSM registration | **Yes**, for most businesses | RM30 or RM60 a year | Within 30 days of starting |
| Local council licence | Depends on the council and the trade | Set by each council | Set by each council |
| Sales or service tax | Only above a sales threshold | Collected from customers | §6 |
| e-Invoice | **Not below RM3 million** in yearly sales | None | None |

**Hiring one person changes a lot:** EPF, SOCSO, EIS and PCB for that worker, plus the employer's own share (§7).

## 2. Who this covers

- A **sole proprietor** and the business are the same person for tax. The profit goes on the owner's own tax return. [C] [S2]
- A **freelancer** with no registered business can still have business income: LHDN counts any trade, profession or vocation. [C] [S2]
- **"Self-employed" means different things in different laws.** For EPF, it's anyone gainfully occupied who isn't an employee. [C] Act 452 s.2 [S3] For SOCSO, it's a citizen or permanent resident working in a listed industry. [C] Act 789 ss.2, 3 [S4]
- Someone with a job **and** a business has both sets of rules. The job's payslip doesn't change.
- **Sdn Bhd owners aren't covered here.** A director on salary is in payroll. Partnerships and LLPs weren't researched.

## 3. Income tax

### 3.1 What is taxed

**Profit, not sales and not what the owner takes out.**

- An expense counts only if it was "wholly and exclusively" for producing the income. [C] ITA s.33(1) [S1]
- These don't count: private or household expenses, money put into or drawn out as capital, half of most client entertainment, and car rental above a set limit. [C] s.39(1)(a), (c), (k), (l) [S1]
- **So the owner's own "salary" isn't an expense.** Drawing RM5,000 or RM0 a month gives the same tax. [I] from s.39(1)(a), (c)
- Equipment isn't deducted directly. It goes through capital allowances. [C] s.39(1)(e) and Schedule 3 [S1]
- **A loss** can reduce other income in the same year, such as a salary. What's left carries forward against business income only, for up to 10 years. [C] ss.43(2), 44(2) [S1]; Form B notes, part M [S2]

After that, the same reliefs, rates and rebates apply as for an employee. The repo has them in `data/tax-ya2026.json`.

### 3.2 Reliefs that work differently

- **EPF:** a self-employed person can claim up to **RM7,000**: RM4,000, plus RM3,000 shared with life insurance. LHDN's own example is a consultant who puts in RM12,000 and claims RM7,000. [C] s.49(1), (1A) [S1]; Form B notes, H17 example 3 [S2]
- **SOCSO:** the RM350 relief names only the employee scheme and EIS. **LINDUNG Kendiri isn't in it for YA2026.** [C] for the text of s.46(1)(n) [S1], [I] for the result
- Whether LINDUNG Kendiri can be a business expense instead: [U]
- **Zakat** is a rebate against the tax itself, claimed on Form B. [C] s.6A(3) [S1] That business zakat paid by an owner counts is our reading of "any zakat". [I] See [zakat.md](zakat.md).

### 3.3 Paying during the year: CP500

- LHDN can direct anyone with non-employment income to pay by instalments, and may base them on last year's tax. [C] s.107B(1), (2) [S1]
- The CP502 form for 2026 shows six: 1 March, 1 May, 1 July, 1 September, 1 November and 1 January. [R] [S5]
- The person can ask to change the amount twice: by **30 June** and by **31 October**. [C] s.107B(2) [S1]; LHDN, 5 Jan 2026 [S6]
- More than 30 days late: **10%** is added to the unpaid instalment. [C] s.107B(3) [S1]
- If they asked for a change and the real tax ends up more than 30% above the instalments, 10% is added to the part above that 30%. [C] s.107B(4) [S1]
- **2026 only:** LHDN won't charge the CP500 penalty. Its statement describes people with both a salary and other income such as rent. **It doesn't clearly cover someone who only runs a business.** [C] for the text [S6], [I] for the gap. A June 2026 press report says penalties may still apply to some. [R] [S7]
- **In the first year there may be no CP500**, because there's no earlier tax to base it on. The whole year's tax can then fall due at once. [I]

### 3.4 Yearly duties

| Duty | Rule | If missed |
|---|---|---|
| File Form B | By 30 June, online. [C] s.77(1), (1B) [S1] A 15 July e-filing date is reported. [R] | RM200 to RM20,000 fine, up to 6 months' jail, or both. Or a penalty of up to three times the tax. [C] s.112 |
| Pay the balance | By the filing due date | 10% added. [C] s.103(3) |
| Keep records | 7 years, each transaction entered within 60 days. [C] s.82(1), (6) | Not checked |
| Numbered receipts | If yearly sales pass RM150,000 (goods) or RM100,000 (services). [C] s.82(1)(b) | Not checked |

## 4. SOCSO, EIS and EPF

### 4.1 LINDUNG Kendiri (Act 789)

It covers injury and illness from the work itself. It doesn't cover invalidity from other causes, or loss of income when business is slow.

| Plan | Insured monthly income | A month | A year |
|---|---|---|---|
| 1 | RM1,050 | RM13.10 | RM157.20 |
| 2 | RM1,550 | RM19.40 | RM232.80 |
| 3 | RM2,950 | RM36.90 | RM442.80 |
| 4 | RM3,950 | RM49.40 | RM592.80 |

[C] PERKESO, read 30 Dec 2026 [S8]. The person picks the plan.

- **Required in three sectors:** passenger transport, goods or food transport, and hawkers (since 1 January 2025). The other 17 are voluntary, including online business, professional services, IT, food and agents. [C] PERKESO documents already read for [socso.md §2.5](socso.md#25-self-employed-act-789-lindung-kendiri-formerly-sksps-and-platform-gig-workers-act-872)
- **Not registering when required:** a fine of up to RM10,000, up to 2 years' jail, or both. [C] s.11(4), read on a third-party copy of the Act [S4]
- No refunds. [C] s.11(3) [S4]
- Government matching for 2026 closes on 31 December. The 2027 amounts aren't published. See socso.md §2.5.
- Parliament passed a change to this Act in December 2026. It adds voluntary cover for Malaysians working **abroad**. It doesn't make more sectors compulsory. [R] [S9]

### 4.2 EIS

EIS covers people employed under a contract of service. A sole proprietor has no such contract, so there's nothing to pay and no job-loss benefit. [C] See [eis.md](eis.md).

### 4.3 EPF

- **Voluntary.** The Act lets a self-employed person choose to contribute. [C] Act 452 s.43(8) [S3]
- **i-Saraan:** the government adds 20%, up to **RM500 a year** (reached at RM2,500) and RM5,000 in a lifetime. For Malaysians under 60. [C] KWSP, read 30 Dec 2026 [S10]
- **i-Saraan Plus**, for e-hailing and delivery riders: 20%, up to RM600 a year. See [epf.md](epf.md) §7.
- All voluntary contributions together: RM100,000 a year. [C] [S10]
- No employer adds the usual 12% or 13%.

## 5. The two cases where someone else deducts

**Platform work (Act 872, from 31 March 2026).** The platform must register the worker and deduct **1.25%** of earnings for SOCSO. [C] s.83 [S11]; P.U.(A) 143/2026 [S12] If that falls short of the plan, the worker pays the difference. [C] s.83(e) [S11]

- Any other deduction from a gig worker's earnings is an offence unless a law or the Director General allows it, or it corrects an overpayment from the last three months. [C] s.12 [S11]
- The Act also covers some work **without** a platform: actors, film crew, singers, musicians, make-up artists, translators, journalists, caregivers, photographers and videographers. [C] Schedule [S11] For them the client has **no** duty to deduct SOCSO, because s.83 names only platform providers. [I]

**Agents, dealers and distributors.** A company takes **2%** off cash payments to an individual agent it paid more than RM100,000 in the year before. It's an advance on the agent's own income tax, not an extra tax. [C] ITA s.107D [S1]

## 6. Business duties

- **SSM:** apply within 30 days of starting. RM60 a year for a trade name, RM30 for the owner's own name as on the IC, RM5 for each branch. Trading unregistered: a fine of up to RM50,000, up to 2 years' jail, or both. [C] Act 197 ss.5, 12 (text as at 2006) [S13]; SSM fee table [S14]
  - Not required for registered professions such as lawyers and doctors (s.4(d)), travelling sellers with no stall or shop, or some small farmers, fishermen and home craftsmen (Schedule). [C] [S13]
  - The Act covers Peninsular Malaysia and Labuan. Sabah and Sarawak weren't researched.
- **Council licence:** councils in Peninsular Malaysia set their own licences and fees. [C] Act 171 s.107 [S15] There's no national figure.
- **Service tax:** register when taxable services pass **RM500,000** in 12 months, or **RM1.5 million** for food and drink. [C] Customs table [S16] Some services added in July 2025 are reported at RM1 million or RM1.5 million. [R] Only listed services count.
- **Sales tax:** for manufacturers above RM500,000 in 12 months. A shop that only resells isn't a manufacturer. [C] for the threshold [S16], [I] for the shop
- **e-Invoice:** exempt below **RM3 million** in yearly sales, individuals included. LHDN raised this from RM1 million on 30 August 2026, so many guides online are out of date. [C] LHDN guideline 4.8, §1.6.1(e), §1.6.10 [S17]
- **Business zakat** (Federal Territories): small traders without accounts can use **(sales − costs) × 2.5%**, if the result reaches the nisab and a full year has passed. [C] PPZ [S18] Other states may differ. Freelance and professional fees are listed under income zakat instead. See [zakat.md](zakat.md) §2.2.

## 7. Once they hire someone

A sole proprietor is then an ordinary employer. Petawang's existing tables give the amounts.

| Duty | Rule |
|---|---|
| EPF | Register before the end of the first week of the first month wages are paid. Up to 3 years' jail, RM10,000 fine, or both. [C] Act 452 s.41 [S3] |
| SOCSO and EIS | Register within 30 days. [R] PERKESO leaflet |
| Husband or wife on staff | SOCSO covers them since 1 July 2018. [C] [S19] |
| PCB | Deduct and pay over when it's due. See [pcb.md](pcb.md) |
| Form E | By 31 March. A yearly statement to each worker by the end of February. [C] ITA s.83(1), (1A) [S1] |
| Wages | By the 7th day after the wage period. [C] Employment Act s.19(1) [S20] |
| HRD levy | 1% of wages from 10 Malaysian workers. Optional 0.5% for 5 to 9. Listed industries only. [R] [S21] |

The employer's own shares are business costs. The worker's shares come out of the worker's pay.

## 8. Worked example

**Made-up person.** Single, under 60, online seller (a voluntary SOCSO sector). RM150,000 in sales, RM90,000 in allowed costs, so **RM60,000 profit**. YA2026.

| | Pays only what's required | Also pays EPF RM2,500 and SOCSO Plan 2 |
|---|---|---|
| Profit | 60,000.00 | 60,000.00 |
| Personal relief | −9,000.00 | −9,000.00 |
| EPF relief | 0.00 | −2,500.00 |
| Chargeable income | 51,000.00 | 48,500.00 |
| **Income tax** | **1,610.00** | **1,410.00** |
| EPF paid | 0.00 | 2,500.00 |
| LINDUNG Kendiri | 0.00 | 232.80 |
| **Left to spend** | **58,390.00** | **55,857.20** |
| Into EPF, with the RM500 incentive | 0.00 | 3,000.00 |

SSM (RM30 or RM60) and any council licence would already be in the costs.

If this person is Muslim and uses PPZ's small-trader method, zakat is RM60,000 × 2.5% = RM1,500, above the 2026 nisab of RM33,996. As a rebate it would cut the first column's tax from RM1,610 to RM110.

## 9. What this means for Petawang

### 9.1 What's different from Salary

- It starts from **a year's profit**, not a month's pay. Income moves, so a monthly figure is only an average.
- Most lines are the person's choice (EPF, most SOCSO plans), so the page would ask instead of working them out.
- Tax isn't taken as they go. The useful figure is what the year's tax comes to and when it's due.
- The tax rates, reliefs, rebates and zakat income method already exist in the app.

### 9.2 Open questions for the owner

1. **Which group first?** Sole proprietors and freelancers share the same rules. Platform workers need a job-earnings input for the 1.25%.
2. **Ask for profit, or for sales and costs?** Profit is simpler. Costs means explaining what's allowed.
3. **Someone with a job and a business:** in or out of a first version?

### 9.3 Not law yet: YA2027

The Finance Bill 2026 passed the Dewan Rakyat on 30 November. The Dewan Negara is reported to have passed it on 21 December. We found **no gazetted Act** in the federal law site's latest list on 30 December 2026. [C] for the list, [R] for the votes. Reported changes that touch this group [S22]:

- Personal relief from RM9,000 to RM12,000, and lower rates in some bands.
- The RM350 SOCSO relief would include compulsory LINDUNG Kendiri. A new RM150 relief would cover the voluntary sectors.
- The one-point tax cut for small companies **doesn't** apply to sole proprietors.

Don't put any of these into a calculation until they're gazetted.

### 9.4 Not confirmed

- Whether the 2026 CP500 concession covers people with business income only (§3.3).
- Whether LINDUNG Kendiri is a deductible business expense (§3.2).
- HRD levy thresholds and the SOCSO 30-day rule, on the agencies' own pages. HRD Corp's site showed a bot check, so we didn't go further.
- **The 25% from the Threads feedback.** We still found no bank or public source for it. It would be lender practice, not a rule, and it isn't a deduction.
- Act 789 and Act 872 were read on a third-party site, because the Attorney General's site didn't serve them directly. Check both against the official PDFs before using them in the app.

## 10. Sources

Read on 30 December 2026.

- **[S1]** Income Tax Act 1967 (Act 53), [LHDN copy as at 1 Jan 2026](https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf): ss.6A, 33, 39, 43, 44, 46(1)(n), 49, 77, 82, 82C, 83, 103, 107B, 107D, 112.
- **[S2]** LHDN, [Form B explanatory notes 2025](https://www.hasil.gov.my/wp-content/uploads/explanatorynotes_b2025_1.pdf): B1, H17, H20, part M. For YA2025; the 2026 notes aren't out.
- **[S3]** Employees Provident Fund Act 1991 (Act 452), [Attorney General's Chambers](https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20452.pdf): ss.2, 41, 43(8).
- **[S4]** Self-Employment Social Security Act 2017 (Act 789), [LawPlayer copy](https://lawplayer.com/my/act/act-789): ss.2, 3, 11. Third-party copy.
- **[S5]** LHDN, [Form CP502](https://www.hasil.gov.my/wp-content/uploads/borang-cp502.pdf). Search excerpt only.
- **[S6]** LHDN, [CP500 statement, 5 Jan 2026](https://www.hasil.gov.my/wp-content/uploads/20260105-kenyataan-media-hasil-konsesi-pengenaan-penalti-cp500-bg-individu-yg-menerima-pendapatan-penggajian.pdf).
- **[S7]** The Star, [4 Jun 2026](https://www.thestar.com.my/news/nation/2026/06/04/lhdn-sheds-more-light-oncp500-penalty-exemption). Search excerpt only.
- **[S8]** PERKESO, [Pekerjaan Sendiri](https://www.perkeso.gov.my/perkhidmatan-kami/perlindungan/pekerjaan-sendiri.html). Read in a browser.
- **[S9]** Bernama, [Act 789 amendment](https://web26.bernama.com/en/region/news.php?id=2643360), and The Edge, [same](https://theedgemalaysia.com/node/828373). Search excerpts only.
- **[S10]** KWSP, [i-Saraan](https://www.kwsp.gov.my/en/member/savings/i-saraan). Read in a browser.
- **[S11]** Gig Workers Act 2025 (Act 872), [LawPlayer copy](https://lawplayer.com/my/act/act-872): ss.2, 12, 83, Schedule. Third-party copy.
- **[S12]** [P.U.(A) 143/2026](https://lom.agc.gov.my/ilims/upload/portal/akta/outputp/3434451/PUA143_2026.pdf).
- **[S13]** Registration of Businesses Act 1956 (Act 197), [reprint as at 1 Jan 2006](https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20197.pdf). Later amendments weren't checked.
- **[S14]** SSM, [fee table](https://ssm.com.my/bm/Pages/Services/Registration-of-Business-(ROB)/table-of-fees/Table-of-Fees.aspx). Read in a browser.
- **[S15]** Local Government Act 1976 (Act 171), [Attorney General's Chambers](https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20171.pdf): s.107.
- **[S16]** Customs, [Registering Business](https://mysst.customs.gov.my/registering-business/). Read in a browser. The page still describes the 2018 start, and doesn't show the July 2025 additions.
- **[S17]** LHDN, [e-Invoice Guideline 4.8](https://www.hasil.gov.my/wp-content/uploads/IRBM-e-Invoice-Guideline.pdf), 30 Aug 2026.
- **[S18]** PPZ-MAIWP, [Zakat Perniagaan](https://www.zakat.com.my/info-zakat/jenis-jenis-zakat/zakat-perniagaan/). Read in a browser.
- **[S19]** PERKESO, [Pekerja Bermajikan](https://www.perkeso.gov.my/perkhidmatan-kami/perlindungan/pekerja-bermajikan.html), citing P.U.(A) 144/2018. Read in a browser.
- **[S20]** Employment Act 1955 (Act 265), [Attorney General's Chambers](https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20265.pdf): s.19.
- **[S21]** HRD Corp, [FAQ](https://hrdcorp.gov.my/faq), and MIDA, [HRD fund](https://www.mida.gov.my/setting-up-content/human-resources-development-fund/). Search excerpts only.
- **[S22]** Rödl, [Finance Bill 2026](https://www.roedl.com/en/insights/malaysias-finance-bill-2026/) (read in a browser); The Sun, [small-business measures](https://thesun.my/news/malaysia-news/finance-bill-2026-msmes-get-tax-relief-cashless-salary-payment-exemption/) (excerpt); Dewan Negara date from tax blogs only.
