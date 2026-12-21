# Commitments: how they're totalled and set against income (research)

Researched 2026-12-07. Scope: how a person's monthly commitments are **added up** and **compared with income** in Malaysia, by lenders, by Bank Negara Malaysia (BNM) and by AKPK, and how a person can do the same sum. It's the companion to [commitments.md](commitments.md), which explains how each kind of loan works (rates, caps, regulators). This note doesn't repeat that; it links to it. **Research only. Nothing here is built, and no other file was changed.**

How this was researched, and its main limit: as for commitments.md, the session couldn't open `bnm.gov.my` or `nst.com.my`. This time it also couldn't open lender sites (CIMB, Maybank, Public Bank, RHB, Hong Leong), `akpk.org.my`, `kwsp.gov.my`, `dosm.gov.my`, `skm.gov.my`, `pidm.gov.my` or `web.archive.org`. Every fact below comes from search-engine extracts of the page named, not from a full download. Confidence is **High** only where the extract quotes the primary text and a second extract agrees; **Medium** where one extract of the primary source was seen; **Low** where only a secondary source (news, blog, aggregator) was seen. Secondary sources are marked as such and are used only to point at a primary one, or to show that a practice is *reported*.

Status labels (as in [commitments.md](commitments.md#commitments-how-malaysian-loans-and-repayments-work-research), plus **Analysis**):

| Label | Meaning |
|---|---|
| **Law** | An Act, or regulations made under one, in force today. |
| **BNM policy** | A BNM policy document or guideline. Binds the banks, Islamic banks and DFIs it regulates. |
| **Admin rule** | A government or agency rule (JPA, JANM, SKM, LPPSA, PTPTN). Binds the agency or its members. |
| **Lender practice** | What lenders do, from their own pages or PDS, or as *reported* by intermediaries. Varies by lender. Never a benchmark. |
| **Analysis** | A public body's research or statistics (for example BNM's Financial Stability Review, DOSM surveys, EPF's Belanjawanku). Not a rule. Can be a benchmark if it's a figure from a named public body with a date. |
| **Proposal** | Announced or under study, not in force. Information only. |

---

## 1. Summary for a non-expert

* **The sum is simple; the inputs aren't.** Debt service ratio (DSR) = total monthly commitments ÷ monthly net income. Net disposable income (NDI) = monthly net income − total monthly commitments. BNM requires banks to use **income after tax and EPF** and to count **all** debts, including non-bank ones [C1, C6]. That's the whole rule. Everything else (which income, which debts, how a card is counted) is each lender's own method, and lenders don't publish it in full.
* **Most commitments are just the instalment.** A housing loan, car loan, personal loan, PTPTN or BNPL plan counts as its monthly instalment. The hard cases are things without a fixed instalment: credit cards, overdrafts, charge cards, guarantees and joint loans.
* **Credit cards are counted in different ways.** The one bank page seen (CIMB) says banks take the card's **minimum monthly payment** from the CCRIS report [C11]. BNM sets the minimum payment at 5% of the balance (RM50 floor) ([commitments.md §6](commitments.md#6-credit-cards-and-charge-cards)). Many intermediaries say some banks instead count **5% of the card limit**, even with nothing owed, and one says 1% of the limit [C15]. No BNM rule for this was found. In the worked example, the choice moves DSR from 37.21% to 45.41% on the same person (§7.2).
* **Which income you divide by matters as much.** On RM5,000 gross, the same RM1,588.16 of commitments is 31.76% of gross, 32.48% of "after tax only" and 37.21% of take-home (December 2026 rules). BNM's method is the take-home one.
* **Variable income is discounted, not ignored.** BNM's 2012 guidelines told banks to check how stable overtime, allowances, commission and bonuses are, to look at a longer track record, and to leave out one-off windfalls [C2]. The percentages often quoted (50% to 80% of commission or rent) are reported lender practice, not BNM figures [C15].
* **There's no BNM DSR limit and no BNM minimum NDI.** BNM's analysis treats DSR above 60% as high, and found that borrowers with DSR above 60% **and** NDI under RM1,000 a month were more at risk. It says lenders' minimum NDI levels "vary across institutions" [C6]. Both 60% and RM1,000 are BNM analysis with a date, so they can be benchmarks. Lender DSR ceilings (60% to 70% or more) are lender practice.
* **A public body does publish a 30% to 40% range.** PIDM's financial-literacy page calls a DSR of 30% to 40% "advisable" [C10]. That's a named public body, but it's phrased as advice, not analysis. **Owner decision, 2026-12-07:** it can be a benchmark, as long as the copy makes clear that "advisable" is PIDM's word, not Petawang's (§9, Q3).
* **AKPK doesn't publish a formula.** Its counsellors build a budget of income and living costs, and the Debt Management Programme (DMP) instalment is what's left over, agreed with lenders [C20]. AKPK's 2023–2024 report says DMP participants' average DSR fell from about 84% to 40% [C21]. That's a statistic, not a target.
* **Living-cost figures exist from named public bodies.** EPF's Belanjawanku 2024/2025 (single person, Klang Valley: RM1,970 by public transport, RM2,800 with a car) [C23]; DOSM's PAKW indicator (2024, by location and household) [C26]; DOSM's Household Expenditure Survey 2024 (mean RM5,566 a month per household) [C24]; BNM's 2016 living wage for Kuala Lumpur (RM2,700 for a single adult) [C25]. Each has a different purpose and year; none is a lender rule.
* **"NDI" means two different things.** For BNM and lenders, NDI is net income minus loan repayments [C6]. The Ministry of Economy's proposed aid measure, also called NDI, is income after statutory deductions and zakat minus a reasonable living cost (PAKW) [C27]. The second is a **proposal**.

---

## 2. What counts, and how each type is counted

The question for each commitment is: **what monthly amount goes into the total?** The table gives BNM's position where one exists, then what lenders are seen or reported to do. "Reported" means a secondary source says so; it wasn't confirmed on a lender's own page.

General rule (BNM policy, High): banks must "consider all debt obligations" in assessing affordability [C1]. BNM says DSR in Malaysia "considers loans taken from banks and non-banks" [C6]. PIDM lists PTPTN, AEON Credit and COURTS instalments as non-bank debts that count [C10]. CIMB says banks start from "all fixed monthly payments found in your CCRIS report" [C11].

| Commitment | Monthly amount counted | Status | Source | Confidence |
|---|---|---|---|---|
| Housing loan or Islamic home financing | The monthly instalment. For Islamic variable-rate financing, the instalment at the effective profit rate, not the ceiling rate ([commitments.md §3.4](commitments.md#34-islamic-home-financing)). Whether a lender stress-tests at a higher rate wasn't found. | Lender practice | [C11, C15] | Medium |
| Housing loan under construction (progressive disbursement) | Not found. Interest during construction is charged only on what's been released, so the actual payment is smaller than the full instalment. How a lender counts it (full instalment on the approved amount, or the current payment) wasn't found on any lender or BNM page. | Unknown | none | Low |
| Flexi or semi-flexi loan | The scheduled instalment. Extra payments into a flexi account don't change the contractual instalment. No lender statement found. | Lender practice (inferred) | none | Low |
| LPPSA (civil-servant housing) | The salary-deducted instalment. LPPSA's own eligibility test is a deduction cap: reported as total deductions at most 60% of gross salary (2017 table: basic plus fixed allowances, with at least RM200 left), and later quoted as "up to 80% of net salary" | Admin rule | [C19] (secondary reports of LPPSA circulars) | Low |
| Car loan (hire purchase, AITAB) | The monthly instalment ([commitments.md §4](commitments.md#4-hire-purchase-car-loans)) | Lender practice | [C10, C11] | High |
| Personal loan or financing (bank, DFI, AEON-type non-bank) | The monthly instalment | Lender practice | [C10, C11] | High |
| Cooperative (koperasi) loan by salary deduction, including through ANGKASA | The deduction on the payslip. SKM's own guideline for cooperatives caps salary deductions "including all loans" at 60% of total income (jumlah pendapatan) [C18]. Whether koperasi loans appear in CCRIS wasn't confirmed, so a bank may see them only on the payslip. | Admin rule (SKM cap); lender practice | [C18] | Medium (cap); Low (CCRIS) |
| PTPTN | The monthly instalment (ujrah included) ([commitments.md §8](commitments.md#8-ptptn-education-loan)). PTPTN borrowers have been listed in CCRIS since 2013, and BNM said banks refer to that record [C17]. PIDM and CIMB both list PTPTN as a commitment [C10, C11]. | Lender practice; PTPTN in CCRIS | [C10, C11, C17] | Medium |
| Credit card | **Varies.** (a) The minimum monthly payment from CCRIS: CIMB's page [C11]. BNM sets that minimum at at least 5% of the balance, the PD's warning text giving a RM50 floor ([commitments.md §6](commitments.md#6-credit-cards-and-charge-cards)); bank PDS repeat it [C14]. (b) 5% of the **card limit**, even at zero balance: widely reported by intermediaries [C15]. (c) 1% of the limit: one report [C15]. No BNM rule on how cards enter DSR was found. | Lender practice | [C11, C14, C15] | Medium for (a); Low for (b) and (c) |
| Charge card | The full balance is due each month ([commitments.md §6](commitments.md#6-credit-cards-and-charge-cards)), so there's no minimum payment to count. How lenders count it wasn't found. | Unknown | none | Low |
| Overdraft | Overdrafts are reported to CCRIS ([commitments.md §11.2](commitments.md#112-ccris-and-credit-reports)). How a lender turns one into a monthly amount (interest on the limit, interest on the balance, or a percentage of the limit) wasn't found. | Unknown | none | Low |
| BNPL | The instalment of each open plan. A bank must assess affordability with a prudent DSR once a person's BNPL limits total RM1,500 or more ([commitments.md §7](commitments.md#7-buy-now-pay-later-bnpl)), and bank BNPL is reported to CCRIS [C4]. Non-bank BNPL under the Consumer Credit Act 2025 is reported to credit bureaus, but the bill let providers choose which [C29]. So a lender may not see every plan. | BNM policy (bank BNPL); lender practice | [C4, C29] | Medium |
| Licensed moneylender loan | The instalment, if the lender knows of it. Moneylenders under KPKT aren't among CCRIS's participating institutions as listed by BNM ([commitments.md §11.2](commitments.md#112-ccris-and-credit-reports)); whether they report to private bureaus wasn't checked. | Lender practice | none | Low |
| Microcredit (TEKUN, AIM) | The instalment converted to a monthly amount (AIM repays weekly: weekly × 52 ÷ 12) ([commitments.md §9](commitments.md#9-microcredit-and-microfinancing)). Lender treatment not found. | Inferred | none | Low |
| Guarantee given for someone else's loan | CCRIS lists "liabilities where the customer is a guarantor for other borrowers" [C16]. Whether and how a lender adds that to DSR (nothing, a share, or the full instalment) wasn't found. | Lender practice | [C16] | Medium (in CCRIS); Low (DSR) |
| Joint loan | CCRIS shows the facility with the borrower's capacity as joint [C16]. Each joint borrower is liable for the whole debt. How lenders count it varies in reports: the full instalment against combined income of both applicants, or other splits [C15]. | Lender practice | [C15, C16] | Low |
| The new commitment being applied for | Added to existing commitments to test affordability. BNM's personal-financing PD, from 1 January 2027, requires the borrower to be left with enough income for essential living costs **after** the new facility [C4, C5]. PIDM's example works the same way [C10]. | BNM policy | [C4, C5, C10] | Medium |
| Non-debt deductions on the payslip (insurance, zakat, union fees) | Not commitments. BNM's DSR counts debt obligations. But the civil-service 60% and SKM 60% caps count **all** salary deductions, debts or not ([commitments.md §10](commitments.md#10-cooperatives-and-salary-deductions)). | BNM policy; admin rule | [C1, C18] | Medium |

**What this means for a total.** Only the instalment-type rows are unambiguous. For cards, overdrafts, guarantees, joint loans and loans under construction, the same person has more than one defensible total. Lenders don't publish which they use. CIMB's page is the only lender statement seen, and its method (the minimum payment from CCRIS) is the one Petawang can reproduce from what a person knows.

---

## 3. Debt service ratio (DSR)

### 3.1 What BNM requires

| Fact | Detail | Status | Source | Confidence |
|---|---|---|---|---|
| The duty | "Financial institutions must make appropriate enquiries into a prospective borrower's income after statutory deductions for tax and EPF, and consider all debt obligations, in assessing affordability", using "a prudent debt service ratio". Effective 1 January 2012; covers housing, car, share financing and personal loans. | BNM policy (press release 18 Nov 2011) | [C1] | High |
| Net income | BNM's FSR defines DSR as the share of "monthly net income (gross income minus tax and other statutory deductions)" used to pay total debt obligations. | Analysis (BNM's own definition) | [C6] | Medium |
| Which deductions | BNM names **tax and EPF** [C1] and "other statutory deductions" [C6]. SOCSO and EIS are statutory deductions, so they fall under the second wording. BNM text naming SOCSO or EIS wasn't found. Zakat isn't a statutory deduction and isn't mentioned. | BNM policy / Analysis | [C1, C6] | Medium |
| Variable income (2012 guidelines) | Banks must enquire into "the sources and amount of income"; evaluate how variable income varies; look at a longer period of evidence for it; exclude one-off income such as windfall gains. Examples given: overtime, allowances, commission. Discretionary bonuses may be considered if stable. No percentages. | BNM policy (Guidelines on Responsible Financing, 2012; copy on a third-party site) | [C2] | Medium (one extract, paraphrased) |
| Current document | The 2012 guidelines are now a **Policy Document on Responsible Financing**, reissued 30 September 2025 alongside the personal-financing PD, which refers to it for the "prudent DSR". Its text wasn't seen, so whether the variable-income rules changed is unknown. | BNM policy | [C3, C4] | Medium (exists); Low (contents) |
| No single DSR cap | BNM sets no DSR maximum; each lender sets its own ([commitments.md §11.1](commitments.md#111-debt-service-ratio-dsr)). The 2012 guidelines say the DSR "complements, and does not replace, other factors". | BNM policy | [C2, S63 in commitments.md] | Medium |
| From 1 January 2027 (personal financing) | Lenders must verify income, establish overall indebtedness from existing repayments, and check the borrower keeps enough income for essential living costs after the new facility. No figure for "essential living costs" was found in extracts. | BNM policy | [C4, C5] | Medium |

### 3.2 What lenders say or are reported to do

All lender practice. Named lenders are illustrations only; no ranking is implied.

| Lender or source | What it says | Source | Confidence |
|---|---|---|---|
| CIMB (own article) | DSR (%) = total monthly debt commitments ÷ net monthly income × 100; banks use net monthly income; commitments are the fixed monthly payments in CCRIS, with the credit card minimum monthly payment | [C11] | Medium (extract) |
| Hong Leong Bank (own glossary) | DSR is "a ratio of your income versus debts such as credit card bills, car loans, personal loans"; banks "will generally not lend you money if your DSR is at 60% to 70%" | [C12] | Medium |
| RHB (own article) | "most banks look for a DSR of 60–70% or lower" | [C13] | Medium |
| Maybank (scheme FAQ) | A specific Maybank housing-scheme FAQ sets "DSR not more than 75%" for that scheme | [C14] | Low (scheme-specific, date unclear) |
| Intermediaries (secondary) | Variable income averaged over 3 to 6 months and counted at 50% to 80%; rental income at 70% to 80% (one says 100% at one bank); higher ceilings for higher earners; some banks use gross income | [C15] | Low |

The variable-income and rental percentages are attributed by some blogs to "BNM's responsible financing guidelines". The 2012 extract doesn't support that: it sets the duty to assess stability but gives no percentage [C2]. Treat them as reported lender practice.

### 3.3 BNM analysis (not rules)

| Figure | Value | Status | Source | Confidence |
|---|---|---|---|---|
| High-DSR marker | Borrowers with DSR above 60% are "significantly less resilient to severe unemployment and income shocks" (BNM stress tests) | Analysis | [C6] | High |
| Share of borrowers above 60% | 24.1% in June 2024 (25.0% in December 2023) | Analysis | [C9] | Medium |
| Median DSR, outstanding household loans | 33% (FSR 2H 2025, published 31 March 2026) | Analysis | [C7] | Medium |
| Median DSR, newly approved loans | 41% (FSR 1H 2025; also MOF Economic Outlook 2026) | Analysis | [C7] | Medium |
| BIS study with BNM borrower data | Negative financial margin more likely above 60% DSR before a shock, or 40% after one (2014 data) | Analysis | [advice-line report](reports/Malaysia%20personal%20finance%20and%20advice%20line.md) | Medium |
| Publication schedule | BNM now publishes the FSR **once a year**; the next is due March 2027. Check the medians then. | Fact | [C8] (secondary) | Medium |

---

## 4. Net disposable income (NDI)

### 4.1 BNM's definition

BNM: "NDI is commonly calculated by deducting borrowers' total monthly loan repayments from their monthly net income to arrive at the residual income available to borrowers to cover their consumption expenditure" [C6]. Analysis. Confidence: High (quoted in two extracts).

* **Minimum NDI is lender practice.** "Minimum NDI levels observed by financial institutions vary across institutions and may be differentiated by loan product" [C6]. Secondary sources report RM1,000 to RM1,500 for urban applicants and lower in rural areas [C15]. Lender practice, Low.
* **BNM's RM1,000 line.** BNM flags borrowers with **DSR above 60% and monthly NDI below RM1,000** as more at risk. It says RM1,000 is below the RM1,840 to RM2,440 a month that EPF's guide (Belanjawanku 2022/2023) gives for a single person in major cities [C6]. Analysis (FSR 1H 2024). Confidence: High for the definition; Medium for the RM1,840–RM2,440 range (one extract).
* **Individual or household.** BNM's NDI is per **borrower**: the person's net income less the person's repayments [C6]. For joint applications, lenders are reported to combine incomes and commitments [C15]. DOSM's surveys and the proposed aid measure (§4.2) work per **household**. Petawang's Salary breakdown is per person, so the like-for-like comparison is with BNM's per-borrower figure.

### 4.2 The other "NDI": the Ministry of Economy's aid proposal

| Fact | Detail | Status | Source | Confidence |
|---|---|---|---|---|
| What's proposed | Replace B40/M40/T20 with NDI for targeting aid. Disposable income = household gross income less EPF, tax, zakat and SOCSO; **NDI = disposable income − PAKW** (reasonable basic living expenses) | **Proposal** (under study; Dewan Rakyat answer 22 Jan 2026; still "internal discussion" in May 2026) | [C27] | Medium |
| PAKW | DOSM's indicator of basic expenditure for decent living, launched 2 November 2024 with the MyPAKW calculator. It covers consumption (food, housing, transport and so on) and **excludes** savings, investments and loan repayments | Analysis (DOSM) | [C26] | Medium |

So "NDI" in BNM's sense is income left **after debts**, before living costs; in the Ministry's sense it's income left **after living costs**, before (or regardless of) debts. They can't be compared, and the glossary needs one meaning (§10).

---

## 5. AKPK's method

| Fact | Detail | Status | Source | Confidence |
|---|---|---|---|---|
| How a DMP instalment is set | A counsellor reviews income, living expenses and all debts, builds a budget, and proposes one monthly payment to all participating lenders "based on your cash flow". No formula, percentage or living-cost table was found published. | Admin practice (AKPK) | [C20] | Medium |
| Eligibility | Enough net disposable income to cover living costs after the DMP payment; not bankrupt; total debt cap stated as RM5 million on newer pages and RM2 million on older ones (see [commitments.md §11.3](commitments.md#113-akpk)) | Admin rule (AKPK) | [C20] | Medium |
| Self-help guide | Form A is a monthly budget; Form B a repayment proposal to several lenders. AKPK's debt-management page says to list loan repayments first and "compare your total debt repayments to your income". No DSR threshold is given. | AKPK guidance | [C20] | Medium |
| Outcome statistics | 2023–2024 biennial report: over 112,000 DMP cases approved; participants' average DSR fell from **84%** (other reports: "above 80%") to **40%**; about RM3.2 billion repaid | Analysis (AKPK, via news) | [C21] | Medium |
| POWER! programme | A free half-day AKPK programme, launched with BNM, on cash flow, borrowing basics, credit cards, buying a car and a house, and managing debt. No DSR rule was found in its published description. | AKPK programme | [C22] | Medium |
| "30–40%" attributed to AKPK | Only in a 2013 opinion column; not found on AKPK's pages (see the [advice-line report](reports/Malaysia%20personal%20finance%20and%20advice%20line.md)) | Not an AKPK rule | — | Low |
| PIDM's range | PIDM's finlit page: "it is advisable to maintain your DSR between 30 to 40%"; its 2022 article: banks "generally will accept a DSR below 60%". PIDM is a statutory body (deposit insurer), not a lender. Worked example: RM2,400 ÷ RM4,500 net = 53% (53.33% to two decimals). | Public-body guidance (not a rule; not analysis) | [C10] | Medium |

AKPK's statistic is the only AKPK figure that ties to DSR. It describes what happened to participants, not what anyone should aim for.

---

## 6. Reference living costs and benchmarks

| Figure | Value | Publisher, date | Status | Can it be a benchmark? | Source | Confidence |
|---|---|---|---|---|---|---|
| Belanjawanku 2024/2025, single, Klang Valley, public transport | RM1,970 a month | EPF with UM's Social Wellbeing Research Centre, 12 Dec 2024 (2024 prices) | Analysis | Yes: named public body, dated. Latest edition; no 2025/26 or 2026 edition found | [C23] | High (several reports agree) |
| Belanjawanku 2024/2025, single, Klang Valley, with a car | RM2,800 a month | Same | Analysis | Yes, as above. Its transport line includes car-loan repayment, so subtracting it **and** a car instalment counts the car twice | [C23] | Medium |
| Belanjawanku 2024/2025, single retiree | RM2,690 a month | Same | Analysis | Yes (already used for EPF's RIA) | [C23] | High |
| PAKW, single person, Kuala Lumpur | About RM2,311 a month (one report); national average household RM5,639 (2024) | DOSM, Nov 2024; calculator updated Dec 2025 | Analysis | Yes, if read from DOSM's own calculator. Excludes loan repayments, so it's comparable to BNM-sense NDI | [C26] | Low (figures from news only) |
| Household Expenditure Survey 2024 | Mean monthly household consumption expenditure RM5,566 (RM5,150 in 2022); KL RM8,178; Selangor RM7,266 | DOSM, released 8 Oct 2025 | Analysis | Yes, but it's per **household** and a mean, so it doesn't fit a single person's NDI | [C24] | High |
| BNM living wage, Kuala Lumpur | Single adult RM2,700; couple RM4,500; couple with two children RM6,500 | BNM Annual Report 2017 box (published March 2018), 2016 data, "provisional" | Analysis | Named and dated, but based on 2016 prices and never updated. No newer BNM figure found | [C25] | High |
| BNM NDI line | RM1,000 a month | BNM FSR 1H 2024 | Analysis | Yes | [C6] | High |
| BNM DSR line | 60% | BNM FSR (several editions) | Analysis | Yes | [C6] | High |
| PIDM DSR range | 30% to 40% "advisable" | PIDM finlit page (date not seen; related article 2022) | Public-body guidance | Benchmark (owner decision 2026-12-07; copy rule in §9, Q3) | [C10] | Medium |
| Lender DSR ceilings | 60% to 70%, or 75% to 80% for higher earners | Lenders, intermediaries | Lender practice | **No.** Mention only | [C12, C13, C15] | Medium |
| Lender minimum NDI | RM1,000 to RM1,500 (reported) | Intermediaries | Lender practice | **No** | [C15] | Low |
| Card at 5% of limit | 5% | Intermediaries | Lender practice | **No** | [C15] | Low |
| Deduction caps | EA 1955 50%; civil service 60%; SKM 60% of total income | Parliament; JPA; SKM | Law; admin rule | They're limits on deductions, not benchmarks of health ([commitments.md §10](commitments.md#10-cooperatives-and-salary-deductions)) | [C18] | High / Medium |

---

## 7. How a person can total it themselves

### 7.1 The formulas

All amounts in sen, as integers (CLAUDE.md). Percentages to two decimals, rounded half up.

```
total commitments (sen) = Σ monthly amount of each commitment
DSR (%)                 = total commitments ÷ monthly net income × 100
NDI (sen)               = monthly net income − total commitments
```

* **Monthly net income** for BNM's method is income after tax and statutory deductions [C1, C6]. Petawang's **take-home** (gross − employee EPF − SOCSO − EIS − PCB) matches that.
* A weekly instalment becomes monthly as weekly × 52 ÷ 12; a yearly one as yearly ÷ 12.
* A BNPL plan paid every two weeks becomes monthly as amount × 26 ÷ 12 (#221), or, once its payments left are given, as amount × payments left ÷ the months they're paid in, whichever is lower (owner decision, 20 Dec 2026, #446). 3 payments of RM 150.00 left take 2 months: RM 225.00 a month, where the average gives RM 325.00. The payments left count down each month, so the figure falls as the plan ends, and DSR and NDI follow it.
* Everything here is deterministic once the person has chosen each commitment's monthly amount and the income basis.

### 7.2 Worked example: RM5,000 gross, single, age 30

**Income.** From this repo's take-home research ([v1-baseline.md](v1-baseline.md), [cross-check.md](cross-check.md) §6.3), no zakat:

| | May 2026 | From June 2026 (still current in December 2026) |
|---|---:|---:|
| Gross | 5,000.00 | 5,000.00 |
| EPF (11%) | 550.00 | 550.00 |
| SOCSO | 24.75 | 61.90 (SKBBK from June 2026) |
| EIS | 9.90 | 9.90 |
| PCB | 110.00 | 110.00 |
| **Take-home** | **4,305.35** | **4,268.20** |

Note: README's RM4,305.35 is **May 2026**, before SKBBK. For December 2026 the take-home is **RM4,268.20**, so the examples below use that.

Other income bases, for comparison:
* Gross: RM5,000.00.
* "After tax only" (gross − PCB): RM4,890.00.

**Commitments** (illustrative; each from the method in commitments.md):

| Commitment | Basis | Monthly (RM) |
|---|---|---:|
| Car, hire purchase under the 2026 Act | RM50,000.00 at 5.00% EIR, 7 years (84 months), annuity formula | 706.70 |
| Personal loan, flat rate (taken in 2026) | RM20,000.00 at 6.00% flat, 5 years ([commitments.md §5.1](commitments.md#51-banks-and-dfis-bnm)) | 433.33 |
| PTPTN | PTPTN's own example ([commitments.md §8](commitments.md#8-ptptn-education-loan)) | 178.13 |
| BNPL | Open instalment plans | 120.00 |
| **Subtotal before the card** | | **1,438.16** |
| Credit card | Limit RM10,000.00, balance RM3,000.00 | see below |

**The card, four ways:**

| Card counted as | Card (RM) | Total (RM) |
|---|---:|---:|
| Minimum payment: max(5% × 3,000.00, 50.00) | 150.00 | 1,588.16 |
| 5% of the limit | 500.00 | 1,938.16 |
| 1% of the limit | 100.00 | 1,538.16 |
| What the person actually pays, say | 800.00 | 2,238.16 |

**DSR and NDI by income basis:**

| Card counted as | Gross 5,000.00 | After tax only 4,890.00 | Take-home 4,268.20 (Dec 2026) | Take-home 4,305.35 (May 2026) |
|---|---|---|---|---|
| Minimum payment | 31.76% / NDI 3,411.84 | 32.48% / 3,301.84 | **37.21% / 2,680.04** | 36.89% / 2,717.19 |
| 5% of limit | 38.76% / 3,061.84 | 39.64% / 2,951.84 | 45.41% / 2,330.04 | 45.02% / 2,367.19 |
| 1% of limit | 30.76% / 3,461.84 | 31.46% / 3,351.84 | 36.04% / 2,730.04 | 35.73% / 2,767.19 |
| Actual payment 800.00 | 44.76% / 2,761.84 | 45.77% / 2,651.84 | 52.44% / 2,030.04 | 51.99% / 2,067.19 |

What to notice:
* **The income basis alone** moves the same commitments from 31.76% (gross) to 37.21% (take-home), 5.45 points.
* **The card method alone** moves it from 36.04% to 45.41% on take-home, 9.37 points, for one card.
* **A card with nothing owed:** minimum payment counts RM0.00 (total 1,438.16, DSR 33.69%, NDI 2,830.04); 5% of the limit still counts RM500.00 (total 1,938.16, DSR 45.41%, NDI 2,330.04).
* **"Actual payment"** mixes repaying debt with paying for this month's spending, so it isn't a commitment in BNM's or CIMB's sense. It's shown because people often think of it that way.
* **A new commitment being applied for** is added in the same way. With a proposed instalment of RM500.00 and the card at its minimum, the total is RM2,088.16, DSR 48.92% and NDI RM2,180.04 on take-home. With the card at 5% of the limit, RM2,438.16, 57.12% and RM1,830.04. That's the arithmetic a lender does; it says nothing about whether any lender would approve.

Checks (python, Decimal, half-up): the car instalment leaves a residual of −RM0.46 after 84 payments at RM706.70, the usual last-instalment rounding. All other figures recomputed from integers in sen.

### 7.3 Worked example: lower income, near BNM's markers

RM3,000 gross, single, age 30, 2026 rules: take-home **RM2,627.20** (EPF 330.00, SOCSO 36.90, EIS 5.90, PCB 0.00; [v1-baseline.md](v1-baseline.md)).

| | Total (RM) | DSR on take-home | NDI (RM) |
|---|---:|---:|---:|
| Car at RM563.88 (RM50,000.00, 4.50% EIR, 9 years) + personal loan 433.33 + PTPTN 178.13 + card minimum 150.00 + BNPL 120.00 | 1,445.34 | 55.01% | 1,181.86 |
| The same plus another RM300.00 instalment | 1,745.34 | 66.43% | 881.86 |

In the second row the DSR is above BNM's 60% marker **and** NDI is below BNM's RM1,000 line, the combination BNM's analysis flags [C6]. On gross income the first row would read 48.18%.

### 7.4 Worked example: a joint housing loan

Take-home RM4,268.20; housing loan instalment RM1,819.40 ([commitments.md §3.3](commitments.md#33-how-the-instalment-is-calculated-conventional-monthly-rest)) taken jointly; plus PTPTN RM178.13.

| Counted as | Total (RM) | DSR | NDI (RM) |
|---|---:|---:|---:|
| Full instalment (each joint borrower is liable for all of it) | 1,997.53 | 46.80% | 2,270.67 |
| Half the instalment (the person's share of payments) | 1,087.83 | 25.49% | 3,180.37 |

Both are arithmetic. Which one a lender uses varies (§2).

---

## 8. Implications for Petawang's Commitments section

### 8.1 Inputs

Builds on [commitments.md §12.1](commitments.md#121-what-a-person-could-enter-per-commitment). All data stays on the device (ADR-0002).

| Input | Why |
|---|---|
| Income basis: take-home from the Salary breakdown, by default | Matches BNM's method [C1, C6]; already computed |
| Other regular income (allowances, overtime, commission, rent), entered separately and **not** added by default | BNM asks lenders to assess its stability [C2]; any percentage is lender practice, so Petawang can't pick one without making a lender rule look official |
| Each commitment's monthly amount (sen) | The only thing DSR needs |
| For a card: balance and limit, and which counting method to show | Lets the person see both the minimum-payment and the 5%-of-limit view, labelled as lender practice |
| For a joint loan: full instalment and the person's share | Lets both views be shown |
| Guarantees given: count, not amount | CCRIS shows them [C16]; no counting rule is known, so they're listed, not added |
| Salary-deducted? (yes/no) | For the separate deduction-share measure against legal caps ([commitments.md §10](commitments.md#10-cooperatives-and-salary-deductions)) |

### 8.2 What's deterministic

* DSR and NDI from the formulas in §7.1, once the person's amounts and the income basis are fixed.
* The card minimum payment (5% of balance, RM50 floor) from the BNM rule.
* 5%-of-limit and the other alternatives, if shown, are deterministic too, but they're illustrations of reported practice.
* Weekly-to-monthly conversion.
* Instalments from amount, rate and tenure ([commitments.md §12.2](commitments.md#122-what-can-be-computed-deterministically)).

### 8.3 What isn't

* Which card, joint-loan, guarantee or under-construction method a given lender uses.
* How much variable income a lender would recognise.
* A lender's DSR ceiling or minimum NDI, and whether anyone would be approved.
* What CCRIS or a private bureau shows.

### 8.4 Where the advice line is (ADR-0001)

* **Fine:** "Your commitments are 37.21% of your take-home." "BNM's analysis treats above 60% as highly leveraged (FSR, date)." "Your NDI is RM2,680.04. BNM's analysis found borrowers with NDI under RM1,000 and DSR over 60% more at risk (FSR 1H 2024)." "Counted as 5% of the card limit, which some lenders are reported to use, the figure would be 45.41%." "EPF's Belanjawanku 2024/2025 puts a single person's budget in the Klang Valley at about RM1,970 a month." Showing several counting methods side by side.
* **Over the line:** "headroom" or "you could borrow up to RM X more"; "you're likely (or unlikely) to be approved"; which lender counts cards the "best" way; "keep your DSR under 40%"; which debt to clear first; "lower your card limit to improve your DSR" (that's a plan).
* **Benchmarks:** BNM's 60% DSR and RM1,000 NDI (Analysis, dated) can drive a signal. Belanjawanku, PAKW and the living wage can be shown as reference figures with source and date. Lender ceilings, minimum NDI, the 5%-of-limit method and the variable-income haircuts are lender practice: mention only. PIDM's 30% to 40% can be a benchmark, with the copy rule in §9, Q3.
* **Not law yet:** the Ministry's NDI-for-aid measure is a proposal. Budget 2027 items stay information only (commitments.md).

---

## 9. Open questions for the owner

1. **Card method.** Default to the minimum payment (BNM's 5% rule, and what CIMB says banks read from CCRIS), and show 5% of the limit as an alternative labelled "reported lender practice"? Or show only the minimum payment?
2. **Income basis.** Confirm take-home as the DSR denominator. With zakat through payroll, take-home already includes the PCB offset; zakat paid directly isn't a statutory deduction (BNM's wording). The Ministry's proposed NDI does deduct zakat. Which way for Petawang?
3. **PIDM's 30% to 40%.** *Decided 2026-12-07: a benchmark.* PIDM is a named public body, but "advisable" is advice wording, so the copy has to keep it PIDM's:
   * Name PIDM and say what it is, quote "advisable" in quotation marks, and give the source and date. For example: "PIDM, Malaysia's deposit insurer, calls a DSR of 30% to 40% "advisable" (PIDM, *What Is Debt Service Ratio*)."
   * Never put it in Petawang's voice: not "keep your DSR under 40%", "you should", "healthy", "safe" or "too high".
   * Say what it is not: it isn't a BNM rule or a lending limit, and lenders set their own.
   * Show it beside BNM's 60% analysis figure, not instead of it.
   * The date of PIDM's page wasn't seen; confirm it when the page is opened by hand (Q8).
4. **Living-cost comparison.** Show NDI next to Belanjawanku 2024/2025 (EPF) or PAKW (DOSM)? Belanjawanku is per city and household type with 2024 prices; PAKW is by location and household but its figures were only seen in news. Either is a named public body, but comparing NDI with a living-cost figure edges towards "can you afford it", which is close to a personal verdict.
5. **Which "NDI".** Use BNM's meaning (net income − commitments) for the measure and avoid the Ministry's meaning, or name them differently?
6. **Joint loans and guarantees.** Show both full and share for joint loans? List guarantees without adding them?
7. **Variable income.** Leave it out of DSR by default, or let the person add it with a note that lenders discount it?
8. **Primary-source check.** Before any number is coded: the BNM Responsible Financing PD (2025) text, the FSR 1H 2024 box, the CIMB article, SKM GP6, Belanjawanku 2024/2025 and the MyPAKW calculator should be opened by hand (this session couldn't reach any of them).

---

## 10. Proposed glossary terms (for CONTEXT.md; not added)

Adds to the terms proposed in [commitments.md §14](commitments.md#14-proposed-glossary-terms-for-contextmd-not-added).

**Debt service ratio (DSR)** (refines commitments.md's entry):
Total monthly commitments as a share of take-home. BNM requires lenders to measure it on income after tax and statutory deductions, but each lender chooses how to count each commitment.
_Avoid_: debt ratio, debt-to-income, DTI

**Net disposable income (NDI)** (refines commitments.md's entry):
Take-home less total monthly commitments, in BNM's sense. Not the Ministry of Economy's proposed aid measure of the same name, which subtracts living costs instead.
_Avoid_: disposable income, leftover, free cash, balance

**Counting method**:
How a commitment without a fixed instalment, such as a credit card, is turned into a monthly amount for the total: for example the minimum payment, or a percentage of the limit.
_Avoid_: formula, rule, haircut

**Minimum payment**:
The least a cardholder must pay by the due date: at least 5% of the outstanding balance under BNM's rules, with a RM50 floor.
_Avoid_: minimum due, min pay

**Reference living cost**:
A monthly living-cost figure published by a named public body with its year, such as EPF's Belanjawanku or DOSM's PAKW. Shown for comparison, not as a budget.
_Avoid_: cost of living, expenses benchmark, budget

---

## 11. Sources

All checked 2026-12-07, through search-engine extracts unless marked. "S" numbers refer to [commitments.md §15](commitments.md#15-sources).

**BNM**

* C1. BNM, *Measures to Promote Responsible Financing Practices* (press release, 18 Nov 2011; guidelines effective 1 Jan 2012). Primary. <https://www.bnm.gov.my/-/measures-to-promote-responsible-financing-practices> (= S24)
* C2. BNM, *Guidelines on Responsible Financing* (2012), copy on a third-party site. Primary text, third-party host. <https://islamicbankers.center/wp-content/uploads/2013/12/20120530-guidelines-on-responsible-financing.pdf>
* C3. BNM, *Policy Document on Responsible Financing* (reissued 30 Sep 2025; referred to by the Personal Financing PD). Primary; text not seen. Reference via <https://www.bnm.gov.my/documents/20124/938039/pd-pf-sep25.pdf>
* C4. BNM, *Policy Document on Personal Financing* (30 Sep 2025) (= S31); Skrine, *Bank Negara Malaysia issues New Policy Document on Personal Financing* (Oct 2025, secondary); Business Today (30 Sep 2025, secondary). <https://www.skrine.com/insights/alerts/october-2025/bank-negara-malaysia-issues-new-policy-document-on>; <https://www.businesstoday.com.my/2025/09/30/bnm-tightens-rule-on-personal-financing-and-bnpl-bans-flat-rate-loans/>
* C5. BNM, *Annual Report 2025*, chapter *Promoting Financial Stability* (2026). Primary. <https://www.bnm.gov.my/publications/ar2025/ch1b>
* C6. BNM, *Financial Stability Review 1H 2024*, Box *Looking Beyond DSR to Assess Households' Debt-Servicing Capacity*. Primary. <https://www.bnm.gov.my/media/45yfkpvg/fsr24h1_en_box1.pdf> (= S61)
* C7. BNM, *Financial Stability Review 2H 2025*, ch. 1b (31 Mar 2026) (= S62); The Star, *Highlights of Bank Negara's 1H25 financial stability review* (16 Oct 2025, secondary); MOF, *Economic Outlook 2026*, ch. 4. <https://www.bnm.gov.my/publications/fsr2025h2/ch1b>; <https://www.thestar.com.my/business/business-news/2025/10/16/highlights-of-bank-negara039s-1h25-financial-stability-review>; <https://belanjawan.mof.gov.my/pdf/belanjawan2026/economy/Chapter-4.pdf>
* C8. The Edge, *BNM cuts Financial Stability Review publication to once a year, next report due in March 2027* (2026). Secondary. <https://theedgemalaysia.com/node/820469>
* C9. BNM, *Financial Stability Review 1H 2024*, ch. 1b (household borrowers with DSR above 60%). Primary. <https://www.bnm.gov.my/documents/20124/15829666/fsr24h1_en_ch1b.pdf>

**Other public bodies**

* C10. PIDM, *What Is Debt Service Ratio* (finlit page, date not seen; and 2022 article). Primary (statutory body). <https://www.pidm.gov.my/finlit/manage-your-financial-commitments/what-is-debt-service-ratio>; <https://www.pidm.gov.my/my/info-centre/articles/spk/2022/what-is-debt-service-ratio>
* C16. BNM, *CCRIS* summary document (copy on a third-party site) and *FAQ on CCRIS*. Primary. <https://www.smeloan.com.my/Uploads/Pdf/1325-pdf2018-11-24%2009:02:10.pdf>; <https://www.bnm.gov.my/faqs/ccris>
* C17. The Star, *PTPTN borrowers listed in CCRIS can buy first home, Bank Negara says* (11 Jul 2019); The Star, PTPTN–BNM CCRIS listing (19 Aug 2013). Secondary, reporting BNM. <https://www.thestar.com.my/business/business-news/2019/07/11/ptpn-borrowers-listed-in-ccris-can-buy-first-home-bank-negara-says>; <https://www.thestar.com.my/news/nation/2013/08/19/education-ptptn-loan-bank-negara-ccris-database>
* C18. SKM, *GP6: Garis Panduan Mengenai Kemudahan Kredit Oleh Koperasi* (16 Nov 2009). Primary. <https://www.skm.gov.my/images/01-utama/perundangan/garis-panduan/gp06.pdf>
* C19. LPPSA eligibility: Bernama/The Sun on the LPPSA circular (60% of gross salary); UTM bursary table (2017); UiTM paper. Secondary. <https://thesun.my/archive/lppsa-new-requirements-restrict-civil-servants-buying-house-MUARCH502851>; <https://bursary.utm.my/wp-content/uploads/sites/2/2017/01/jadual-kadar-perumahan-baru-2017.pdf>
* C20. AKPK, *Debt Management Programme (DMP)* (= S66); *Debt management*; *Self Help Guide for Debt Relief Plan*. Primary. <https://www.akpk.org.my/my/content/198-debt-management-programme-dmp>; <https://www.akpk.org.my/debt-management>; <https://www.akpk.org.my/content/284-self-help-guide-debt-relief-plan>
* C21. AKPK 2023–2024 biennial report, as reported by FMT (14 Apr 2025), Bernama and RinggitPlus. Secondary. <https://www.freemalaysiatoday.com/category/nation/2025/04/14/more-than-112000-debt-management-cases-in-last-2-years>; <https://ringgitplus.com/en/blog/debt-management/over-113000-malaysians-received-debt-relief-from-akpk-in-2023-2024.html>
* C22. BNM, *Pengurusan Wang Ringgit Anda (POWER!) Programme*. Primary. <https://www.bnm.gov.my/-/pengurusan-wang-ringgit-anda-power-programme>
* C23. EPF, *EPF Releases Belanjawanku 2024/2025 and Retirement Income Adequacy Framework* (12 Dec 2024); MAICSA copy of the announcement; Malay Mail (17 Dec 2024, secondary). Primary. <https://www.kwsp.gov.my/en/w/epf-releases-belanjawanku-2024/2025-and-retirement-income-adequacy-framework>; <https://www.maicsa.org.my/media/9802/technical_announcements_241213_1_1.pdf>
* C24. DOSM, *Household Expenditure Survey Report, Malaysia and States 2024* (8 Oct 2025). Primary. <https://www.dosm.gov.my/portal-main/release-content/household-expenditure-survey-report--malaysia--states>
* C25. BNM, *Annual Report 2017*, Box *The Living Wage: Beyond Making Ends Meet* (March 2018); The Star, *Bank Negara: RM2,700 provisional estimate of living wage* (3 May 2018, secondary). <https://www.bnm.gov.my/insights/income/ar2017b3>; <https://www.thestar.com.my/business/business-news/2018/05/03/bank-negara-rm2700-provisional-estimate-of-living-wage/>
* C26. DOSM, *Perbelanjaan Asas Kehidupan Wajar (PAKW)* and MyPAKW calculator (launched 2 Nov 2024), as reported by Malay Mail (2 Nov 2024, 24 Dec 2025) and WeirdKaya. Secondary. <https://www.malaymail.com/news/malaysia/2024/11/02/a-new-way-to-measure-living-costs-how-does-the-basic-expenditure-for-decent-living-indicator-work-and-how-can-it-help-you/155335>; <https://malaymail.com/news/malaysia/2025/12/24/stats-dept-selangor-tops-cost-of-living-index-kelantan-among-states-with-lowest/203071>
* C27. Ministry of Economy, NDI for aid: The Star, *Govt mulls basing assistance on net disposable income, Dewan Rakyat told* (22 Jan 2026); Utusan, *Pendekatan PAKW diteliti…* (May 2026). Secondary. <https://www.thestar.com.my/news/nation/2026/01/22/govt-mulls-basing-assistance-on-net-disposable-income-dewan-rakyat-told>; <https://www.utusan.com.my/nasional/2026/05/pendekatan-pakw-diteliti-ukuran-baharu-kesejahteraan-isi-rumah/>

**Lenders (illustrative lender practice only; no ranking)**

* C11. CIMB, *How Much Debt Is Too Much? Understanding DSR (Debt Service Ratio) in Malaysia* (date not seen). Lender. <https://www.cimb.com.my/en/personal/life-goals/credit-and-debt/how-much-debt-is-too-much-understanding-dsr-debt-service-ratio-in-malaysia.html>
* C12. Hong Leong Bank, *Jargon Buster: Financial Terms* (DuitSmart). Lender. <https://www.hlb.com.my/en/personal-banking/campaigns/duitsmart/jargon-buster-financial-terms.html>
* C13. RHB, *Debt Consolidation in Malaysia*. Lender. <https://www.rhbgroup.com/learn/financing/debt-consolidation-in-malaysia/index.html>
* C14. Maybank, *Maybank 2 Cards Premier PDS* (BM) and scheme FAQ (*Att6-SPP1M-FAQ*); CIMB credit card terms (May 2024). Lender. <https://www.maybank2u.com.my/iwov-resources/pdf/personal/cards/credit_cards/PDS_Maybank_2_Cards_Premier-bm.pdf>; <https://www.maybank2u.com.my/WebBank/Att6-SPP1M-FAQ.pdf>; <https://www.cimb.com.my/content/dam/cimb/personal/documents/important-notices/bank-cardholder-tnc-eng-may-2024.pdf>

**Secondary (reported lender practice; Low)**

* C15. Intermediary and property-site guides on DSR: superhomes.my, propcashflow.my, PropertyGuru, iMoney, MET Property, StashAway, EdgeProp, iProperty (2024–2026). Secondary; used only to show what's reported. <https://www.superhomes.my/resources/dsr-debt-service-ratio-malaysia>; <https://propcashflow.my/blog/home-loan-eligibility-dsr-malaysia/>; <https://www.metproperty.com/news/mastering-dsr-a-comprehensive-guide-to-malaysian-banks/>; <https://www.stashaway.my/r/debt-service-ratio-dsr-malaysia>; <https://www.propertyguru.com.my/property-guides/how-to-calculate-debt-service-ratio-dsr-12055>
* C29. SAYS, *Is "Buy Now, Pay Later" affecting your credit score?*; The Edge on the Consumer Credit Bill (2025–2026). Secondary. <https://says.com/my/lifestyle/buy-now-pay-later-credit-score>

**Internal**

* This repo: [commitments.md](commitments.md), [v1-baseline.md](v1-baseline.md), [cross-check.md](cross-check.md) §6.3, and the [advice-line report](reports/Malaysia%20personal%20finance%20and%20advice%20line.md) (BIS study, 30–40% attribution).

(C28 was merged into the advice-line reference; the number is unused.)

---

## 12. Research status

| Area | Status |
|---|---|
| BNM's income and debt rule (after tax and EPF; all debts) | Confirmed from the 2011 press release (quoted). |
| Variable income (2012 guidelines) | One extract of a third-party copy; whether the 2025 Responsible Financing PD changed it is unknown. |
| Responsible Financing PD 2025 | Existence confirmed; text not seen. |
| Credit card counting | CIMB's minimum-payment statement seen in extract; 5%-of-limit and 1%-of-limit only in secondary sources. No BNM rule found. |
| Overdraft, charge card, guarantee, joint, under-construction counting | Not found in any lender or BNM source. |
| BNM NDI definition and RM1,000 line | Confirmed (FSR 1H 2024 box, extracts). |
| FSR medians | 33% outstanding (2H 2025), 41% new (1H 2025). FSR now annual; next March 2027. |
| AKPK method | No published formula; outcome statistic from news of AKPK's report. |
| Belanjawanku | 2024/2025 is the latest edition found; category breakdown not confirmed. |
| PAKW | Launched Nov 2024; single-person figure from news only. |
| HES 2024 | Confirmed (DOSM release, 8 Oct 2025). |
| BNM living wage | 2016 data in AR2017 box; no update found. |
| SKM GP6 60% | One extract quoting the text; date 16 Nov 2009; whether SKM's 2026 circular (S54) changed it unknown. |
| LPPSA eligibility basis | Conflicting secondary reports (gross, basic plus allowances, or net). |
| Worked examples | All recomputed in python (Decimal, half-up, integer sen). |
