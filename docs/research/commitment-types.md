# Commitment types: a catalogue for adding commitments by type (research)

Researched 2026-12-07. Scope: **how many kinds of commitment a person in Malaysia can have**, how official sources group them, and what each kind needs so that a future Commitments section of Your map can let a person add one by type and later use it in calculations (monthly amount, DSR, NDI, schedules, deduction caps). **Research only. Nothing here is built, and no other file was changed.**

It's the third note in a set. It doesn't repeat the other two; it links to them:

* [commitments.md](commitments.md): how each loan type works (rates, caps, regulators), with its candidate entry fields in [§12.1](commitments.md#121-what-a-person-could-enter-per-commitment).
* [commitments-calculation.md](commitments-calculation.md): how each type is counted into DSR and NDI, worked examples, and the owner's decisions so far (including the PIDM 30–40% copy rule in [§9, Q3](commitments-calculation.md#9-open-questions-for-the-owner)).

How this was researched, and its main limit: in this session **no web page could be opened directly**. Every host tried (bnm.gov.my, data.gov.my, akpk.org.my, ctoscredit.com.my, jtksm.mohr.gov.my, belanjawan.mof.gov.my, mylaw.my, smeloan.com.my, ringgitplus.com) failed to resolve from the research container. Every fact below comes from search-engine extracts of the page named. Confidence is **High** only where an extract quotes the primary text and a second source agrees; **Medium** where one extract of a primary source was seen; **Low** where only a secondary source was seen, or the figure is derived. Before any type list or field goes into code, the CCRIS explanatory notes and the AKPK budget calculator should be opened by hand ([Q1](#9-open-questions-for-the-owner)).

Status labels (as in the companion notes):

| Label | Meaning |
|---|---|
| **Law** | An Act, or regulations made under one, in force today. |
| **BNM policy** | A BNM policy document, guideline or reporting requirement. |
| **Admin rule** | A government or agency rule or form (JPA, JANM, JTKSM, SKM, PTPTN, AKPK). |
| **Lender practice** | What lenders or credit bureaus do or show. Varies. Never a benchmark. |
| **Analysis** | A public body's statistics or research (BNM FSR, MOF Economic Outlook, DOSM). |
| **Proposal** | A suggestion in this note for the owner to decide. Not a decision. |

Source numbers: **T** numbers are this note's ([§11](#11-sources)). **S** numbers are [commitments.md §15](commitments.md#15-sources); **C** numbers are [commitments-calculation.md §11](commitments-calculation.md#11-sources).

---

## 1. Summary for a non-expert

* **The count, under the grouping proposed here: 20 distinct types.** 12 are **debt commitments**, which count in the debt service ratio (DSR). 8 are **other regular payments** that people often call komitmen but that aren't debts, so they don't count in DSR. Add one "Other" in each group and a picker would offer **22 entries**. (Proposal; [§5](#5-how-many-types-there-are)).
* **Official sources don't agree on one list.** BNM's credit register (CCRIS) sorts borrowing by facility type: housing, cars, personal, other term loans, credit cards, overdrafts, staff loans, leasing and more [T1, T2, T3]. BNM's statistics sort household debt by purpose: residential property, non-residential property, passenger cars, personal use, credit cards, purchase of securities [T26]. The credit bureaus add things banks don't report, such as PTPTN, salary deductions through ANGKASA and non-bank trade credit [T6, T7]. AKPK's budget calculator mixes loans with insurance, cable TV and maintenance under "fixed expenses" [T9].
* **"Commitment" means two things.** For BNM, a DSR commitment is a **debt** repayment [C1, C6]. For AKPK and PIDM's budgeting tools, "fixed" or "commitment" also covers rent, insurance, bills and childcare [T9, T11]. Petawang's glossary already uses the narrow, debt-only meaning (`CONTEXT.md`).
* **Most of the money owed is in three types.** At June 2025, housing and car loans were about 75% of Malaysian household debt, and personal financing plus credit cards about 15% [T17, T20]. Housing alone was about 61% and car loans 13.5% in MOF's mid-2024 figures [T18].
* **Some types are small in ringgit but common in people.** BNPL was only about 0.2% of household debt in mid-2025 [T20], but about 7.5 million people were active users by the end of 2025 [T21]. PTPTN had about 1.2 million borrowers **in arrears** alone in October 2025 [T22].
* **Most types need only one number for DSR: the monthly amount.** Extra fields (amount borrowed, rate, tenure, start month) unlock schedules, months left, flat-to-effective-rate conversion and early-settlement explanations. Cards, charge cards, overdrafts and pawn loans have no fixed instalment, so they need a balance and a counting method instead ([commitments-calculation.md §2](commitments-calculation.md#2-what-counts-and-how-each-type-is-counted)).
* **Conventional and Islamic versions are one type each.** The calculation is the same reducing-balance or flat formula; only the words (interest or profit) and some protections (ibra', ceiling rate) differ. A "contract" field covers it.
* **Proposed v1:** six debt types plus "Other debt": housing, hire purchase, personal financing, credit card, BNPL and education loan (PTPTN). Together they cover about nine-tenths of household debt by value, plus the two types most common by headcount. (Proposal; [§7](#7-proposed-v1-set-and-other)).
* **The data model can stay small.** Each entry has a type, an optional monthly amount in sen, and optional fields per type. Nothing asks for a lender's name. Everything stays on the device. (Proposal; [§8](#8-data-model-sketch)).

---

## 2. How official sources classify commitments

### 2.1 BNM's CCRIS (the central credit register)

CCRIS is the backbone because it's the list banks actually read when they add up a person's commitments ([commitments-calculation.md §2](commitments-calculation.md#2-what-counts-and-how-each-type-is-counted), CIMB [C11]).

**What must be reported.** "Financial institutions are required to report all types of credit facilities extended to their borrowers, including credit cards, overdrafts, trade facilities and housing loans." Current accounts aren't reported, but an overdraft on a current account is [T1]. BNM policy. Confidence: High (BNM FAQ, several extracts; agrees with S64).

**Who reports.** Licensed commercial, Islamic and investment banks, DFIs, certain insurers, payment instrument issuers, rehabilitation institutions, building societies, credit leasing companies and government agencies. BNM notes that some credit institutions don't participate [T1]. Confidence: High.

**What a facility row carries.** "Type of credit facilities, conduct of account, instalment amount and credit limit" [T5]. Each row also has the borrower's **capacity** (own, joint, or linked to a business) and the **collateral type** [T4]. The limit is the approved amount, or for revolving facilities such as cards and overdrafts, the assigned limit [T4]. The 12-month conduct line shows 0 for paid on time and 1 or more for months in arrears [T4]. Confidence: Medium (BNM for the data list; secondary guides for layout).

**Facility types seen on reports.** BNM's own explanatory document (a copy on a third-party site) lists facilities as "Overdraft, Housing Loan, Hire Purchase for scheduled goods, Leasing facilities, Staff Loans, Other Term Loans including personal loans, Credit Cards, etc." [T2]. The eight-letter codes on reports, as seen in a CTOS sample report and secondary guides:

| Code on report | Meaning (English / Malay as printed) | Source | Confidence |
|---|---|---|---|
| HSLNFNCE | Housing loans/financing (pinjaman perumahan) | [T3, T4] | Medium |
| PCPASCAR | Purchase of passenger cars (pinjaman kereta) | [T3, T4] | Medium |
| PELNFNCE | Personal loans/financing (pinjaman peribadi) | [T4] | Low |
| OTLNFNCE | Other term loans/financing (pinjaman/pembiayaan berjangka lain); BNM's note: "include personal loan/finance" | [T2, T3] | Medium |
| CRDTCARD | Credit card (kad kredit) | [T2, T3] | Medium |
| OVRDRAFT | Overdraft | [T3] | Medium |
| STLNFNCE | Staff loans | [T4] | Low |

Not found as printed codes: hire purchase for goods other than passenger cars, leasing, revolving credit, trade facilities, charge cards and PTPTN. They're in BNM's list of facility kinds [T1, T2], but their codes weren't seen. BNM's full code table wasn't found in any extract. Status: BNM reporting practice. **Confidence in the code list as a whole: Low to Medium.** Don't hard-code it until the eCCRIS explanatory notes are read ([Q1](#9-open-questions-for-the-owner)).

**Status fields.**

| Field | What it means | Source | Confidence |
|---|---|---|---|
| Special Attention Account | "Impaired loans that the participating financial institution has placed under special monitoring (in view of recovering the loan or in the midst of collection)". Some guides say AKPK DMP accounts can appear here too. | [T1] (BNM FAQ); AKPK point secondary | High (definition); Low (AKPK point) |
| Legal status | Whether legal action has been taken on the facility. The value list wasn't found. | [T4] | Low |
| Guarantor | The report lists liabilities where the person is a guarantor for someone else (C16). "The extent of the liability of a guarantor will be as specified in the guarantee document" [T5]. | [C16, T5] | Medium |
| Special Name | A tag while a disputed record is being checked | [T1] | Medium |

**What this means for types.** CCRIS splits by **what the money is for** and **how it's repaid** (term vs revolving). It doesn't split conventional from Islamic. Capacity (own, joint, guarantor) is a field on any facility, not a type. Analysis.

### 2.2 BNM's statistics: household debt by purpose

BNM's Monthly Highlights and Statistics, and the FSR, classify household loans by **purpose**: purchase of residential property, purchase of non-residential property, purchase of passenger cars, personal uses, credit cards, purchase of securities, and others [T26, T19]. MOF's Economic Outlook uses the same groups [T17, T19]. Analysis. Confidence: Medium (definitions seen in extracts; the current table wasn't opened).

"Purchase of securities" matters for a type list: it's a lending purpose BNM tracks separately, and BNM's 2011 responsible-financing measures named "share financing" alongside housing, car and personal loans [C1]. Neither companion note covers it.

### 2.3 Credit bureaus (CTOS, Experian, Credit Bureau Malaysia)

Ten bureaus are registered under the Credit Reporting Agencies Act 2010 ([commitments.md §11.2](commitments.md#112-ccris-and-credit-reports)). Three publish consumer reports. All lender practice; each bureau's own pages, through extracts.

| Bureau | Sections relevant to commitments | Source | Confidence |
|---|---|---|---|
| CTOS | CCRIS data; **eTR / Trade Referee**: payment experience reported by non-financial creditors (who was owed, how long overdue, the ageing amount); **eTR Plus**: "non-bank monthly payment information", laid out like CCRIS but "exclusive to Non-Bank lenders", with fixed and varying monthly payments | [T6] | Medium |
| Experian (i-SCORE personal report) | Banking information (CCRIS); **SPGA** (Skim Potongan Gaji ANGKASA, the civil-service salary-deduction scheme); legal and bankruptcy; trade references (non-banking); **PTPTN**. Data sources named in its statutory notice include CCRIS, banks, licensed moneylenders and payment systems issuers. Experian says it holds non-bank lender credit information (NLCI). | [T7] | Medium |
| Credit Bureau Malaysia (MySCoRE) | Credit score, CCRIS information, **trade credit reference**, litigation | [T8] (secondary) | Low |

What the bureaus add to CCRIS: **PTPTN** (Experian), **cooperative salary deductions through ANGKASA** (Experian's SPGA), **licensed moneylenders** (Experian's sources), **non-bank instalment lenders** (CTOS eTR Plus), and **unpaid bills from non-lenders** such as telcos (trade references). No bureau page seen names a **BNPL** section. Under the Consumer Credit Act 2025, non-bank BNPL providers report to credit bureaus but could choose which (C29). Confidence: Medium for sections; Low for BNPL.

### 2.4 AKPK's budget tools

AKPK (set up by BNM) publishes a budget calculator in English and Malay [T9]:

| AKPK calculator | Fixed expenses (perbelanjaan tetap) | Variable expenses | Discretionary |
|---|---|---|---|
| English (Tools page) | Savings, house loan, hire purchase loan, personal loan, other loan, insurance, cable TV, maintenance, other fixed | Food and household, car maintenance, travel and fuel, utilities and phone, education, medical, children, entertainment, other | Not seen |
| Malay | Adds **credit card** (kad kredit) and **childcare** (taska) to fixed | Similar | Cinema, shopping, holidays, gifts and similar |

AKPK's general definition: fixed expenses are "housing loans, hire purchase instalments, rental payments, insurance/takaful premiums, etc." [T9]. AKPK guidance. Confidence: Medium (extracts of AKPK's pages; not opened).

AKPK also publishes rules of thumb: at most 40% of income on debt instalments, at most 50% on household expenses, at least 10% saved [T9]; total repayments on loans and cards not above 40% of **gross** income on one page and 40% of **net** income in its FAQ; a car instalment not above 15% of take-home pay [T10]. These are AKPK guidance, not analysis, and the pages disagree on the income basis. They **aren't benchmarks** under CLAUDE.md's rule unless the owner decides otherwise, as was done for PIDM ([Q6](#9-open-questions-for-the-owner)).

The "Pengurusan Wang Ringgit Anda" (POWER!) programme covers cash flow, borrowing, credit cards, buying a car or house and managing debt (C22). Its own worksheet categories weren't found.

### 2.5 PIDM

PIDM's financial-literacy site has a section "Manage your financial commitments", described as managing "debt, repayments and other financial commitments" [T11]. Its DSR page uses "total monthly commitments" and counts **bank and non-bank debts**, naming PTPTN and non-bank instalment plans (C10). Its emergency-savings calculator asks for a wider set: bills and utilities, home and car loans, credit card payments, BNPL and "other recurring monthly expenses" [T11]. So PIDM uses "commitments" in the debt sense for DSR and a wider sense for budgeting. Public-body guidance. Confidence: Medium.

### 2.6 EPF Belanjawanku and DOSM: non-debt regular spending

* **Belanjawanku 2024/2025** (EPF with UM's Social Wellbeing Research Centre) covers food, housing, transport, utilities, healthcare, personal care, childcare, discretionary spending, social participation and savings, for nine household types in 12 cities [T12]. Its "with a car" transport line **includes car-loan repayment** (C23), so it mixes one debt into a living-cost category. Analysis. Confidence: Medium (categories from news reports of the key-findings document).
* **DOSM's Household Expenditure Survey 2024** groups spending into 13 main groups under COICOP 2018 [T13]. The four largest in 2024: housing, water, electricity, gas and other fuels 23.5%; restaurants and accommodation 17.0%; food and non-alcoholic beverages 15.7%; transport 11.0% [T13]. COICOP 2018 also has an "insurance and financial services" group; DOSM's 2024 figure for it wasn't seen. Consumption expenditure in this sense **excludes** loan principal repayments, and DOSM's PAKW living-cost indicator explicitly excludes loan repayments (C26). Analysis. Confidence: High for the four shares (two reports of the DOSM release); Medium for the classification.

Neither publishes a list of "commitments". They're useful for the **other regular payments** group, as a check that the categories match how public bodies describe living costs.

### 2.7 Salary deductions (payslip)

**Private sector: Employment Act 1955 s.24** (Law). An employer may deduct only what s.24 allows. The Act sorts deductions into tiers: those made without the employee's request (such as EPF, SOCSO and tax), those made **at the employee's written request** (s.24(3)(a): payments to a registered trade union or a **co-operative thrift and loan society**; also credit purchases at a cooperative shop), and those needing the **Director General of Labour's prior permission** (s.24(4), (7)) [T14]. Total deductions in a month can't exceed 50% of wages (s.24(8)) (S59). Since 1 January 2023 this applies to all employees [T14]. Confidence: Medium (extracts of the AGC reprint and law-firm summaries).

**JTKSM's application forms** show the kinds of deduction the Director General is asked to permit (Admin rule) [T15]:

| Form | Deduction for | Commitment group (proposal) |
|---|---|---|
| Lampiran C(i) | Insurance scheme (skim insurans) | Other regular payment |
| Lampiran C(ii) | Sports or recreation club fees | Other regular payment |
| Lampiran C(iii) | FOMEMA medical examination (foreign workers) | Not a commitment of the person |
| Lampiran C(iv), C(v) | Not seen (one extract cut off at "share purchase") | Unknown |
| Lampiran C(vi) | Medical payments | Other regular payment |
| Lampiran C(vii) | **Repayment of housing, vehicle, computer, education or personal loans** (asks the interest rate, period and lender) | Debt commitment |
| Lampiran C(viii) | Welfare or savings scheme | Savings (not a commitment) |
| Lampiran C(ix) | Purchase of the company's products | Debt commitment (instalment) |
| Lampiran C(x) | Other deductions | Either |

Each form has the employer declare that deductions won't exceed **50%** of monthly wages, or **75%** where a housing loan is involved [T15]. This confirms the 75% housing exception that [commitments.md §10.3](commitments.md#103-private-sector-employees-employment-act-1955-s24) marked as unconfirmed, at Medium confidence (JTKSM's forms, through extracts; the statutory wording of s.24(9) still unseen).

**Civil servants: JANM and ANGKASA** (Admin rule). The 60% cap and its formula are in [commitments.md §10.2](commitments.md#102-the-civil-servant-deduction-cap-60). JANM's list of deduction agencies includes ANGKASA, BSN, Yayasan Ihsan Rakyat, MBSB and others [T16]. ANGKASA collects about RM1.2 billion to RM1.5 billion a month in loan deductions [T16]. JANM's FAQ asks which deductions take priority when the cap is exceeded, but the answer wasn't seen. Confidence: Medium.

---

## 3. What counts as a commitment

### 3.1 How each body uses the word

| Body | What it counts | Status | Source | Confidence |
|---|---|---|---|---|
| BNM | **Debt obligations** only: "all debt obligations", from banks and non-banks, on income after tax and statutory deductions. Living costs are treated separately ("essential living expenses" from 2027). | BNM policy; Analysis | [C1, C4, C6] | High |
| AKPK (DMP and DSR statistics) | Debts: "loans and credit card payments" [T10]. | AKPK guidance | [T10, C21] | Medium |
| AKPK (budget calculator) | "Fixed expenses": loans **and** insurance, rent, cable TV, maintenance, childcare, savings | AKPK guidance | [T9] | Medium |
| PIDM (DSR) | "Total monthly commitments": bank and non-bank debts, PTPTN, instalment plans | Public-body guidance | [C10] | Medium |
| PIDM (savings calculator) | Debts **and** bills, utilities, other recurring expenses | Public-body guidance | [T11] | Medium |
| EPF (Belanjawanku) | Living costs by category; car loan sits inside transport | Analysis | [T12, C23] | Medium |
| DOSM (HES, PAKW) | Consumption spending; loan repayments excluded | Analysis | [T13, C26] | Medium |
| Payslip law | Any lawful deduction: debts, insurance, club fees, savings schemes, zakat | Law; admin rule | [T14, T15] | Medium |
| Petawang today | "A regular repayment the user owes, such as a loan or an instalment plan" | Glossary | `CONTEXT.md` | — |

So the **DSR sense is debt-only** in every source that computes a DSR. The **budget sense is wider** in every source that builds a budget. Both are legitimate; they answer different questions.

### 3.2 Proposed grouping (for the owner to decide)

**Proposal.** Two groups in the Commitments section:

1. **Debt commitments** (komitmen hutang): money owed to a lender and repaid over time. They **count in DSR and NDI**, in BNM's sense. This matches `CONTEXT.md`'s "Commitment" exactly.
2. **Other regular payments** (bayaran tetap lain): obligations that recur but aren't debts, such as rent, insurance or takaful, zakat paid directly, childcare and school fees, support for family, utilities, subscriptions and property charges. They **never enter DSR or NDI**. They could feed a separate, clearly labelled total ("regular payments"), but no public benchmark for that total was found.

Why this split, rather than one list:

* **BNM's DSR is the only commitment measure with a named public benchmark** (60%, and PIDM's 30–40%). Mixing rent or insurance into it would produce a number that looks like BNM's but isn't (Analysis).
* **Adding non-debt items to "income less commitments" turns BNM's NDI into the Ministry of Economy's proposed NDI** (income less living costs), which is a different measure ([commitments-calculation.md §4.2](commitments-calculation.md#42-the-other-ndi-the-ministry-of-economys-aid-proposal)).
* **People still think of rent and insurance as komitmen** (AKPK and PIDM tools do too), so leaving them out entirely would feel incomplete.

Two ways to name it (owner's choice, [Q2](#9-open-questions-for-the-owner)):

* **A (keeps the glossary):** "Commitment" stays debt-only. The second group gets its own term, "regular payment". Only commitments appear in DSR. Less change, less ambiguity.
* **B (wider word):** "Commitment" covers both, split into "debt commitments" and "other commitments". Closer to everyday Malay usage, but `CONTEXT.md` and `brand.md` ("Repayments and the debt service ratio") would need changing, and every DSR line has to say "debt commitments".

Things that are **neither** (proposal): savings and investment contributions (voluntary EPF, PRS, savings schemes) belong in What you own, though AKPK lists savings as a fixed expense [T9]; statutory deductions (EPF, SOCSO, EIS, PCB) are already in the Salary breakdown; zakat through payroll is already a Salary option.

---

## 4. The catalogue

### 4.1 Debt commitments (count in DSR)

"Min fields" are what's needed to get a monthly amount. Every instalment type can also take the **monthly amount** directly, which is always enough for DSR and NDI. "Optional" fields unlock more. Money in sen; rates as annual rates. "Common" uses the data in [§6](#6-prevalence).

| # | Type (Malay) | What it is | Official class | In DSR? | Calculation method | Min fields (if not entering the monthly amount) | Optional fields unlock | Salary-deducted? | Mechanics | Common? |
|---|---|---|---|---|---|---|---|---|---|---|
| D1 | **Home financing** (pinjaman / pembiayaan perumahan) | A loan to buy, build or refinance property, conventional or Islamic. Includes LPPSA for civil servants and non-residential property. | CCRIS HSLNFNCE; BNM purpose: residential (or non-residential) property | Yes: the instalment [C1, C11] | Annuity, monthly rest or **daily rest**; Islamic at the **effective** profit rate, never the ceiling; LPPSA 4% fixed, monthly rest | Amount borrowed, annual rate, tenure (months) | Start month → months left, balance, schedule; rest (monthly/daily); contract (conventional/Islamic) and ceiling rate; rate type (fixed/variable, reference rate + spread); property use; joint share; under construction (amount released) | Yes: LPPSA and civil-service deductions; private sector by JTKSM C(vii), with the 75% cap [T15] | [§3.3](commitments.md#33-how-the-instalment-is-calculated-conventional-monthly-rest), [§3.4](commitments.md#34-islamic-home-financing), [§3.8](commitments.md#38-lppsa-federal-civil-servants); [calc §2, §7.4](commitments-calculation.md#2-what-counts-and-how-each-type-is-counted) | **Common**: about 61% of household debt [T18] |
| D2 | **Hire purchase** (sewa beli) | Financing for a car, motorcycle or consumer goods under the Hire-Purchase Act; Islamic AITAB is the same type. | CCRIS PCPASCAR (cars); "Hire Purchase for scheduled goods" [T2]; BNM purpose: passenger cars | Yes [C10, C11] | **Flat add-on** (agreements before 1 Jun 2026, or with lenders in transition to 31 Mar 2027) with **Rule of 78** settlement; **annuity at the EIR** for new agreements | Amount financed, rate, rate basis (flat or EIR), tenure | Agreement month (picks the method); flat → EIR; Rule of 78 rebate and net settlement; goods (car/motorcycle/other); contract | Possible: JTKSM C(vii) "vehicle loan" [T15]; civil-service deductions | [§4.3](commitments.md#43-calculation-the-old-method-agreements-before-1-june-2026-or-with-lenders-not-yet-switched), [§4.4](commitments.md#44-calculation-the-new-method-agreements-under-the-2026-act), [§4.6](commitments.md#46-islamic-aitab) | **Common**: about 13.5% of household debt [T18] |
| D3 | **Personal financing** (pinjaman / pembiayaan peribadi) | A term loan for personal use from a bank, DFI, credit company, cooperative, licensed moneylender or employer. | CCRIS PELNFNCE, OTLNFNCE, STLNFNCE (staff); BNM purpose: personal uses | Yes [C10, C11]; cooperative loans may be visible only on the payslip [C18] | **Flat add-on** (banks until 31 Dec 2026; others may continue) or **annuity** (reducing balance, required for new bank personal financing from 1 Jan 2027); moneylender method unconfirmed | Amount, rate, rate basis, tenure | Lender kind (bank/DFI, credit company, cooperative, moneylender, employer); flat → EIR; months left; secured on a home | **Yes, often**: cooperatives through ANGKASA [S57]; JTKSM C(vii) "personal loan" [T15] | [§5.1](commitments.md#51-banks-and-dfis-bnm), [§5.3](commitments.md#53-licensed-moneylenders-kpkt), [§10.1](commitments.md#101-cooperative-personal-financing) | **Common**: about 12.4% of household debt [T18] |
| D4 | **Credit card** (kad kredit) | A revolving card limit, including card instalment plans (easy payment, balance transfer). | CCRIS CRDTCARD; BNM purpose: credit cards | Yes, but the **counting method varies** [C11, C15] | **Revolving minimum payment**: max(5% of balance, RM50) plus any instalment-plan amounts; 5%-of-limit as reported lender practice | Statement balance | Limit (for the 5%-of-limit view and the BNM issuer rule); instalment-plan amounts; finance-charge tier → payoff illustration | No (not seen) | [§6](commitments.md#6-credit-cards-and-charge-cards); [calc §2, §7.2](commitments-calculation.md#72-worked-example-rm5000-gross-single-age-30) | **Common**: about 3% of household debt by value (derived) [T24] |
| D5 | **Charge card** (kad caj) | A card whose full statement balance is due each month. | BNM's separate Charge Card PD (S37); CCRIS code not seen | Unknown: no counting rule found | **Full balance** due monthly | Statement balance | None useful | No | [§6](commitments.md#6-credit-cards-and-charge-cards) | **Niche** (no data found) |
| D6 | **Buy now pay later** (beli sekarang bayar kemudian) | A purchase split into a few instalments, usually 3 to 6, from a bank or a licensed non-bank provider. | Bank BNPL in CCRIS [C4]; non-bank reported to a credit bureau of the provider's choice [C29] | Yes [C4, T11] | **Fixed instalments**, usually no interest if on time; each open plan is its own entry or one combined amount | Instalment amount and instalments left | Plan total and number of instalments; next due month → when it ends; late charges | No | [§7](commitments.md#7-buy-now-pay-later-bnpl) | **Common by people** (about 7.5 million users) [T21]; tiny by value (0.2%) [T20] |
| D7 | **Education loan** (pinjaman pendidikan) | PTPTN, and other study loans (for example from state foundations or MARA). | CCRIS (PTPTN listed since 2013) [C17]; Experian PTPTN section [T7] | Yes [C10, C11, C17] | PTPTN: **flat ujrah** 1% a year on the balance; others not researched | Balance and repayment period, or the instalment | Scheme (PTPTN or other); deferment; months left; arrears | **Yes**: PTPTN Act s.29; JTKSM C(vii) "education loan" [T15] | [§8](commitments.md#8-ptptn-education-loan) | **Common**: 1.2 million PTPTN borrowers in arrears alone [T22] |
| D8 | **Overdraft or credit line** (overdraf / kredit pusingan) | A revolving limit on a current account or a personal line of credit. | CCRIS OVRDRAFT [T1, T3]; revolving credit in BNM's list [T2] | In CCRIS; **how lenders count it is unknown** | **Interest on the drawn balance**, usually daily; no fixed instalment | Drawn balance and annual rate | Limit; agreed monthly reduction | No | [§11.2](commitments.md#112-ccris-and-credit-reports); [calc §2](commitments-calculation.md#2-what-counts-and-how-each-type-is-counted) | **Niche** (no data found) |
| D9 | **Investment financing** (pembiayaan pelaburan / saham) | A loan to buy shares or unit trust units, repaid in instalments. | BNM purpose: purchase of securities [T26]; "share financing" in BNM's 2011 measures [C1] | Yes [C1] | **Annuity** (lender practice; not researched) | Amount, rate, tenure | Months left; links to an asset in What you own | Possible (not confirmed) | Not covered by the companion notes | **Medium**: purchase of securities was 3.6% of commercial bank loans in 2017 [T19]; no current figure |
| D10 | **Microfinancing** (pembiayaan mikro) | Small business financing repaid personally, often weekly or by group (TEKUN, AIM, BNM's micro scheme through banks). | Bank and DFI micro financing in CCRIS; agencies not confirmed | Probably, if known; no lender statement found | **Fixed instalment**, weekly or monthly; flat or reducing | Instalment and frequency | Amount, rate, tenure; weekly × 52 ÷ 12 | No (weekly collection) | [§9](commitments.md#9-microcredit-and-microfinancing); [calc §7.1](commitments-calculation.md#71-the-formulas) | **Niche** overall; common among low-income entrepreneurs (no figure) |
| D11 | **Pawn loan** (pajak gadai / Ar-Rahnu) | Cash against pledged gold, repaid as a lump sum at redemption, with a monthly charge or safekeeping fee. | Not in CCRIS for pawnbrokers (KPKT); Ar-Rahnu from banks not confirmed | Unknown | **Monthly charge** on the loan (pawnbroker up to a reported 2% a month; Ar-Rahnu ujrah), principal due at redemption | Loan amount and monthly charge rate | Redemption month | No | [§5.4](commitments.md#54-pawnbroking-and-ar-rahnu-brief) | **Niche** (no data found) |
| D12 | **Informal loan** (hutang keluarga / kawan) | Money owed to family, friends or an employer outside a lending licence. | None; no register | BNM's wording is "all debt obligations" [C1], but no lender can see it | **Fixed amount** agreed by the people involved | Monthly amount | Amount still owed | Employer advances: yes, s.24 allows recovery of advances [T14] | None | **Unknown** |
| D+ | **Other debt** | Anything else owed and repaid over time (for example an instalment plan for tax or fees owed). | — | Yes, if it's a debt | Monthly amount only, or amount + rate + tenure + method (annuity or flat) | Monthly amount | Amount, rate, basis, tenure | Any | — | — |

Notes on merging:

* **Conventional vs Islamic** is one type with a `contract` field. The arithmetic is the same; Islamic adds ibra' on early settlement and a ceiling rate ([commitments.md §3.4](commitments.md#34-islamic-home-financing)). Analysis.
* **Old vs new hire purchase** is one type with an `agreementMonth` field. The method differs, but the person thinks of it as one car loan. Analysis.
* **Cooperative, moneylender and staff loans** are one type (D3) with a `lenderKind` field, because the arithmetic is the same and only the rules and the visibility in CCRIS differ. The lender kind is a category, never a lender's name (ADR-0001). Proposal.
* **Charge card** is kept apart from credit card because its monthly amount is the full balance, not a minimum. Proposal; it could be a `cardKind` field instead if the owner prefers fewer types.
* **Guarantees** aren't a type. Being a guarantor is a `capacity` on someone else's facility, and no DSR counting rule was found ([commitments-calculation.md §2](commitments-calculation.md#2-what-counts-and-how-each-type-is-counted)). Joint loans are also a capacity.

### 4.2 Other regular payments (don't count in DSR)

All proposal. None of these is a debt, so none counts in BNM's DSR [C1, C6]. The sources show only that public bodies list them in budgets.

| # | Type (Malay) | What it is | Where a public body lists it | Calculation | Min fields | Optional | Salary-deducted? | Watch for double counting |
|---|---|---|---|---|---|---|---|---|
| R1 | **Rent** (sewa) | Rent for a home or room. | AKPK fixed expense [T9]; Belanjawanku housing [T12]; DOSM housing group [T13] | Fixed amount | Monthly amount | — | Sometimes (employer housing) | — |
| R2 | **Insurance and takaful** (insurans / takaful) | Regular premiums or contributions: life, medical, family takaful, car insurance. | AKPK fixed expense [T9]; JTKSM C(i) [T15]; COICOP insurance group [T13] | Fixed amount; yearly ÷ 12 | Amount and frequency | Kind (life, medical, motor, other) | Yes: JTKSM C(i) [T15] | MRTA or MRTT financed into a home loan is already in D1's instalment |
| R3 | **Zakat paid directly** (zakat) | Zakat on income paid to a state zakat body outside payroll. | — (CLAUDE.md treats zakat as a Salary option) | Fixed amount | Monthly amount | — | Payroll zakat is already in the breakdown | Zakat through payroll is already in Salary; only direct payments belong here |
| R4 | **Childcare and school fees** (taska / yuran sekolah) | Regular fees for childcare, kindergarten, tuition or school. | AKPK Malay calculator "taska" [T9]; Belanjawanku childcare [T12]; COICOP education | Fixed amount; termly or yearly ÷ 12 | Amount and frequency | Child count | No | — |
| R5 | **Family support** (nafkah keluarga / ibu bapa) | Money sent regularly to parents or family, or court-ordered maintenance. | Not found as its own line | Fixed amount | Monthly amount | Court-ordered (yes/no) | Court-ordered maintenance can be | — |
| R6 | **Utilities and phone** (bil utiliti / telefon) | Electricity, water, internet, mobile. | AKPK variable expense [T9]; PIDM calculator "bills and utilities" [T11]; DOSM housing group [T13] | Fixed or average amount | Monthly amount | — | No | — |
| R7 | **Subscriptions** (langganan) | Pay TV, streaming, gym and similar. | AKPK "cable TV" fixed expense [T9] | Fixed amount | Amount and frequency | — | Club fees: JTKSM C(ii) [T15] | — |
| R8 | **Property charges** (yuran penyelenggaraan, cukai) | Strata maintenance and sinking fund, quit rent, assessment rates. | AKPK "maintenance" fixed expense [T9] (meaning not confirmed) | Fixed amount; yearly ÷ 12 | Amount and frequency | — | No | — |
| R+ | **Other regular payment** | Anything else that recurs and isn't a debt. | — | Fixed amount | Amount and frequency | — | Any | — |

Left out on purpose: groceries, fuel, dining out and other spending that varies (that's a budget, not a commitment); savings and investment contributions (What you own section); statutory deductions (Salary).

---

## 5. How many types there are

**Under the proposed grouping: 20 distinct types**, plus one Other per group (Proposal):

| Group | Types | Count |
|---|---|---|
| Debt commitments (count in DSR) | Home financing, hire purchase, personal financing, credit card, charge card, BNPL, education loan, overdraft or credit line, investment financing, microfinancing, pawn loan, informal loan | **12** (+ Other debt) |
| Other regular payments (not in DSR) | Rent, insurance and takaful, zakat paid directly, childcare and school fees, family support, utilities and phone, subscriptions, property charges | **8** (+ Other regular payment) |

How the count moves with other choices:

* **Fewer, by merging:** charge card into credit card, and overdraft into "other debt", gives 10 debt types.
* **More, by splitting:** separating cooperative, moneylender and staff loans from personal financing, LPPSA from home financing, and AITAB from hire purchase gives about 17 debt types, with no change to any calculation.
* **Official anchors:** CCRIS's printed facility codes seen here number 7 [T2, T3, T4]; BNM's household purposes number 6 plus "others" [T26]; AKPK's English calculator has 4 loan lines plus 4 non-debt fixed lines [T9].

---

## 6. Prevalence

What's common depends on whether you count **ringgit owed** or **people**. Analysis.

| Type | Share of household debt (value) | People | Source | Confidence |
|---|---|---|---|---|
| Housing + cars together | About 75% (June 2025; 74.6% Dec 2024) | — | MOF Economic Outlook 2026 and BNM FSR 1H 2025 [T17, T20] | Medium |
| Housing | About 61% (mid-2024) | — | MOF figures cited by CAP [T18] | Low (secondary) |
| Hire purchase (cars) | 13.5% (mid-2024); one 2026 report says 13.9% for 2025, but its RM113 billion is only about 6.6% of RM1.7 trillion, so that report is inconsistent | — | [T18, T23] | Low |
| Personal financing + credit cards | 15.2% (June 2025); 15.1% (Dec 2025) | — | [T17] | Medium |
| Personal financing | 12.4% (mid-2024) | — | [T18] | Low |
| Credit cards | About 3.0% (derived: RM50.7 billion card debt, Sept 2025, ÷ RM1.67 trillion household debt, June 2025; dates differ) | — | [T24, T17], our arithmetic | Low |
| BNPL | 0.2% (June 2025) | About 7.5 million active users (end-2025), up from 2.6 million in 2023 | BNM FSR 1H 2025 [T20]; MOF/SKP [T21] | Medium |
| PTPTN | Not in BNM's household-debt split | 1.2 million borrowers in arrears (31 Oct 2025, RM11 billion); 911,788 borrowers from STR households had fully repaid | Parliamentary answer as reported [T22] | Medium |
| Purchase of securities | 3.6% of commercial-bank loans (Aug 2017) | — | MOF statistical table [T19] | Low (old) |
| Cooperative / ANGKASA deductions | — | About 800,000 civil servants have loans through deductions (2024 report); RM1.2–1.5 billion collected a month | [T16] | Low (secondary) |
| Older reference (June 2019) | Residential 54.2%, personal use 14.1%, passenger cars 12.9% | — | MOF Economic Outlook 2020 [T19] | Medium |

Not found: AKPK's DMP debt mix by product (its 2023–2024 report as reported gives case counts and DSR only, C21); the number of credit-card holders; any count for overdrafts, charge cards, pawn loans or informal loans. BNM's household-debt dashboard on data.gov.my, which draws on CCRIS, shows **new borrowing by purpose** each month [T25] but couldn't be opened.

---

## 7. Proposed v1 set and Other

**Proposal, for the owner to decide** (it refines [commitments.md §13, Q2](commitments.md#13-open-questions-for-the-owner)).

**v1: six debt types plus Other debt.**

| v1 type | Why it's in |
|---|---|
| Home financing | About 61% of household debt by value [T18] |
| Hire purchase | About 13.5% [T18]; the June 2026 method change makes the agreement month matter |
| Personal financing | About 12.4% [T18]; covers cooperative and salary-deducted loans through `lenderKind` |
| Credit card | About 3% by value, but the type whose counting method moves DSR most ([calc §7.2](commitments-calculation.md#72-worked-example-rm5000-gross-single-age-30)) |
| BNPL | Tiny by value but about 7.5 million users [T21]; may not appear in CCRIS, so people forget it ([commitments.md §13, Q9](commitments.md#13-open-questions-for-the-owner)) |
| Education loan (PTPTN) | Over a million borrowers in arrears alone [T22]; flat ujrah needs its own method |
| **Other debt** | Monthly amount only, or amount + rate + tenure + method (annuity or flat). Catches charge cards, overdrafts, investment financing, microfinancing, pawn and informal loans until they have their own types. |

By value, home, hire purchase, personal financing and cards cover about 90% of household debt (75% + 15.2%) [T17]. Analysis.

**Later candidates:** investment financing (a BNM purpose of its own, and links to What you own); microfinancing (weekly instalments); overdraft or credit line; charge card; pawn loan; informal loan.

**Other regular payments:** two options for the owner.
* **Not in v1.** Keeps the section to "Repayments and the debt service ratio", as `brand.md` describes it.
* **In v1 as a short list**: rent, insurance and takaful, and Other regular payment, shown as their own total and never in DSR.

**Proposed picker (2026-12-07, after the owner's brief).** The owner wants commitments taken from take-home, with a type list that doesn't overwhelm or confuse. The proposal: 10 choices in two short groups, named in everyday words, with the long tail folded into them. This is a proposal, not yet decided.

| Group | Choice | Example line | Folds in |
|---|---|---|---|
| Loans and credit (count in DSR) | House loan | "For a house or flat, conventional or Islamic" | Home financing, LPPSA |
| | Car or motorbike loan | "For your car or motorbike" | Hire purchase, AITAB |
| | Personal loan | "Cash loans, including ones taken from your salary" | Personal financing; cooperative, salary-deducted, moneylender and microfinance loans through `lenderKind` |
| | Credit card | "Any card you pay back monthly" | Charge card (as a flag) |
| | Buy now, pay later | "Instalments at checkout" | BNPL |
| | PTPTN or study loan | "Education loans" | PTPTN, other education loans |
| | Other loan | "Anything else you repay" | Overdraft, investment financing, pawn, informal loans |
| Other monthly payments (optional; not in DSR) | Rent | | |
| | Insurance or takaful | | |
| | Other regular payment | | Zakat paid directly, childcare and fees, family support, utilities, subscriptions, property charges |

How it stays simple:
* **Only the monthly amount is required.** Rate, tenure and start month sit behind an optional "add details" step that unlocks schedules, months left and the flat-rate comparison.
* **Contract (Islamic or conventional) and lender kind are fields, not choices.** The arithmetic doesn't change.
* **Order by prevalence.** The first four cover about 90% of household debt by value [T17].
* **Payroll deductions already in the breakdown (EPF, SOCSO, EIS, PCB, zakat through payroll) are never offered**, so nothing is counted twice.

**The "Other" entries, in detail:**

| Other | Required | Optional | Method |
|---|---|---|---|
| Other debt | Monthly amount | Amount borrowed, annual rate, rate basis (flat or reducing), tenure, start month, salary-deducted, a nickname | Fixed amount; or annuity / flat add-on if the optional fields are given |
| Other regular payment | Amount and frequency (monthly, yearly) | Nickname | Fixed amount, yearly ÷ 12 |

---

## 7b. Inputs per picker choice (proposal, 2026-12-07)

How each of the 10 picker choices ([§7](#7-proposed-v1-set-and-other)) takes its input. Every choice follows the same two steps, so the form feels the same whatever is picked:

1. **Required: one number** that gives the monthly amount straight away (for cards and BNPL, the number on the statement or the app).
2. **Optional "add details"**: the loan's terms. They unlock months left, balance owed (for net worth later), the schedule and, for flat rates, the true yearly rate. If the person gives both, the amount they typed wins and the terms are only used for those extras.

Common to all: an optional nickname ("Myvi", "Mum's house"). The app never asks for the lender's name.

| Choice | Required | Optional details | Method used | Extras unlocked | Notes |
|---|---|---|---|---|---|
| House loan | Monthly instalment | Amount borrowed, yearly rate, tenure, start month; Islamic or conventional; fixed or floating; property type (own home, other) | `annuityMonthly` (or daily rest) | Months left, balance, schedule; "Add this property to What you own?" | Floating-rate instalments change when the OPR does; show as an estimate ([commitments.md §3](commitments.md#3-housing-loans-and-home-financing)) |
| Car or motorbike loan | Monthly instalment | Car or motorbike; amount financed, rate, tenure, agreement month; Islamic or conventional | Agreement before 2026-06: `flatAddOn` (Rule of 78); from 2026-06: `annuityMonthly` | Months left, balance, flat → true yearly rate, early-settlement figure; "Add this vehicle to What you own?" | The agreement month decides the method ([commitments.md §4](commitments.md#4-hire-purchase-car-loans)) |
| Personal loan | Monthly instalment | Who lends (bank, cooperative, moneylender, employer, microfinance); amount, rate, flat or reducing, tenure, start month; taken from salary? | `flatAddOn` or `annuityMonthly` from the rate basis | Months left, balance, flat → true yearly rate; salary-deduction share against the 50% / 60% caps | From 2027-01 new bank loans can't be flat rate ([commitments.md §5](commitments.md#5-personal-loans-and-personal-financing)) |
| Credit card | Amount owed on the latest statement | Credit limit; monthly instalment plans on the card; charge card (pay in full)? | `cardMinimum`: max(5% of balance, RM50) + plans; charge card: `fullBalance` | Optional alternative views: 5% of the limit (reported lender practice) | One entry per card. Balance RM0.00 means RM0.00 counted ([calc §7.2](commitments-calculation.md#72-worked-example-rm5000-gross-single-age-30)) |
| Buy now, pay later | Amount per payment and payments left | How often (monthly or every 2 weeks) | `fixedAmount`, ends after the payments left | Month it ends | One entry per plan, or one combined entry; may not show in CCRIS, so worth prompting ([commitments.md §7](commitments.md#7-buy-now-pay-later-bnpl)) |
| PTPTN or study loan | Monthly instalment | PTPTN or other; amount borrowed, repayment years, start month; taken from salary? | PTPTN: `flatUjrah` (1% a year, flat) | Months left, balance | ([commitments.md §8](commitments.md#8-ptptn-education-loan)) |
| Other loan | Monthly amount | What kind (overdraft, share or ASB financing, pawn, family or friends, other); amount, rate, flat or reducing, tenure; how often (weekly for some microfinance) | `fixedAmount`, or `annuityMonthly` / `flatAddOn` from details | Months left, balance; for share or ASB financing, "Add these units to What you own?" | Catches the long tail ([§4.1](#41-debt-commitments-count-in-dsr)) |
| Rent | Amount and how often (monthly default) | None | `fixedAmount` | None | Not in DSR or NDI |
| Insurance or takaful | Amount and how often (monthly or yearly) | Taken from salary? | `fixedAmount`, yearly ÷ 12 | None | Includes car insurance and investment-linked policies; not in DSR or NDI |
| Other regular payment | Amount and how often (monthly or yearly) | What it's for (zakat paid directly, fees, family support, utilities, subscriptions, road tax, property charges) | `fixedAmount`, yearly ÷ 12 | None | Not in DSR or NDI |

Validation (proposal): amounts are entered in ringgit and stored as whole sen; rate 0% to 30% a year; tenure 1 to 35 years for house loans and 1 to 9 years for hire purchase (legal maximum), otherwise 1 to 35 years; start or agreement month not in the future, except for a loan not yet started.

## 7a. How commitments fit with the other sections (structure agreed in discussion, 2026-12-07)

The owner and Claude talked through where commitments end and other things begin. The owner asked for the structure to be recorded here. Section names follow `docs/brand.md`. **Owner decision, 2026-12-07:** assets live in **What you own**, the widened "Savings and investments" section (savings, investments, property and vehicles), not in Commitments. Commitments only offers a shortcut that writes to the same asset list.

**Flows and stocks.** A *commitment* is a flow: money that has to leave take-home each month because it's owed or contracted. A *balance* or *asset* is a stock: what you have or own at a point in time. The two are kept apart.

**The monthly waterfall** (worked out in one place, on Your map, from each section's entries):

| Step | Owned by | In DSR / NDI? |
|---|---|---|
| Take-home | Salary | Denominator |
| − Loans and credit (the 7 debt choices) | Commitments | Yes |
| = NDI (BNM's meaning: take-home minus debt only) | Your map | Is NDI |
| − Other monthly payments (rent, insurance or takaful, other) | Commitments | No |
| − Saving and investing (unit trust, ASB, Tabung Haji, PRS, voluntary EPF top-ups) | What you own | No |
| = Left to spend (name to be decided; must not be called NDI) | Your map | No |

* **One calculation, not one per section.** If each section worked out its own "spendable" figure, two numbers could disagree, or an item could be taken off twice.
* **Owed before chosen.** Commitments come before saving and investing.
* **NDI keeps BNM's meaning** so BNM's RM1,000 finding still applies ([calc §4](commitments-calculation.md#4-net-disposable-income-ndi)). The last line gets a different name.
* `brand.md`'s rule that Your map "never adds them up" is about signals (no overall score). The waterfall is arithmetic on money, not a combined rating.

**Investments.**
* Regular payments *into* an investment are saving, not commitments: they can be stopped and nothing is owed. They belong to What you own, and enter the waterfall from there.
* Borrowing *to* invest (ASB financing, share margin financing) is a debt with a fixed instalment, so it's a commitment and counts in DSR. BNM tracks it as "purchase of securities" ([§2.2](#22-bnms-statistics-household-debt-by-purpose)). In the picker it sits under **Other loan** unless it later gets its own choice.
* An investment-linked insurance policy's premium is contracted, so it sits under **Insurance or takaful**.

**Assets (in What you own).**
* Buying something with cash isn't a commitment: nothing is owed afterwards. The car or house is an asset; the purchase was a one-off spend from savings.
* Buying on a loan creates three things: the asset, the debt still owed against it (a balance), and the instalment (the commitment).
* Running costs that come with an asset are regular payments, not debt: car insurance and road tax (yearly ÷ 12) go under **Insurance or takaful** and **Other regular payment**; petrol and servicing are day-to-day spending and stay out.
* Commitments never asks what someone owns. Later, a loan entry could optionally link to the asset it paid for, so a net-worth view can show the asset and its outstanding balance together.

**Assets, liabilities and net worth (discussed 2026-12-07; not yet researched).**
* Net worth = assets − liabilities.
* **Liabilities come from Commitments**, so nothing is entered twice: the balance still owed on each debt entry. Use the balance if the person gives it; otherwise compute it from amount, rate, tenure and start month (remaining balance of an annuity for reducing-balance loans; unpaid instalments less the Rule of 78 rebate for old flat-rate hire purchase, [commitments.md §4.3](commitments.md#43-calculation-the-old-method-agreements-before-1-june-2026-or-with-lenders-not-yet-switched)). Cards and BNPL: the balance owed today. Other regular payments (rent, insurance) aren't liabilities.
* **Assets**, in three kinds: cash and savings (bank, Tabung Haji, ASB); investments (unit trusts, shares, PRS); things owned (house, car), valued by the person's own estimate, since there's no official valuation table Petawang could use. EPF is an asset but locked to 55 or 60, so it's shown apart (the retirement projection already covers it).
* **Possible ratios:** debt ÷ assets; liquid assets against monthly commitments. BNM's FSR publishes household-level ratios (for example financial assets to debt) that might serve as dated benchmarks. **Not verified**: needs its own research pass.

**Creating an asset from a commitment (discussed 2026-12-07; proposal).**
* Offered as an optional step after saving a loan that paid for one specific thing: house loan → property; car or motorbike loan → vehicle; investment financing → the units or shares. Not for personal loans, cards, BNPL or PTPTN (the money went on many things, or on something that isn't an asset).
* The asset's value is asked, never assumed. The loan amount isn't the value (deposit excluded, cars lose value, houses change). Purchase price may be shown as a labelled hint.
* Two linked records, not one: a commitment carries an optional `assetId`. One asset can have several loans (main loan plus top-up or refinance). The asset outlives the loan (paid off → owing RM0.00). Deleting a loan never deletes the asset.
* Not needed at the Commitments rollout. Designing the `assetId` field in from the start avoids a migration when Assets arrives.
* Liquidity is a property of assets, not of commitment types, so commitment types carry no liquidity label.

## 8. Data model sketch

**Proposal**, for the owner to react to. TypeScript-ish; not code. It follows the repo's existing conventions: money as whole sen (`Sen`), rates in basis points (`rateBp`, as in `src/breakdown/data.ts`), months as `YYYY-MM`.

```ts
type Sen = number;            // whole sen, integer. Shown only through formatRinggit.
type RateBp = number;         // annual rate in basis points: 4.20% = 420. (See Q7 for 3-decimal rates.)
type YearMonth = string;      // "2026-06"

type Frequency = "monthly" | "weekly" | "yearly" | "termly";

type Method =
  | "fixedAmount"        // the amount entered, converted to monthly
  | "annuityMonthly"     // reducing balance, monthly rest
  | "annuityDaily"       // reducing balance, daily rest
  | "flatAddOn"          // flat rate; Rule of 78 on early settlement
  | "flatUjrah"          // PTPTN: balance × 1% × years, spread evenly
  | "cardMinimum"        // max(5% of balance, RM50) + instalment plans
  | "fullBalance"        // charge card
  | "interestOnBalance"  // overdraft or credit line
  | "pawnCharge";        // monthly charge; principal due at redemption

interface CommitmentBase {
  id: string;                 // local only (ADR-0002)
  nickname?: string;          // the person's own label; the app never asks for a lender
  amount?: Sen;               // per `frequency`; if absent, computed from the terms
  frequency: Frequency;       // default "monthly"
  salaryDeducted?: boolean;   // for the EA 50%/75% and civil-service 60% caps
  capacity?: "own" | "joint"; // guarantor isn't a commitment entry (Q8)
  jointSharePct?: number;     // for showing full vs share, as in calc §7.4
}

interface LoanTerms {         // shared by instalment types
  principal?: Sen;
  rateBp?: RateBp;
  rateBasis?: "flat" | "reducing";
  tenureMonths?: number;
  startMonth?: YearMonth;     // → months left, balance, schedule
  contract?: "conventional" | "islamic";
  rateType?: "fixed" | "variable";
}

type DebtCommitment = CommitmentBase & { group: "debt" } & (
  | ({ type: "home"; rest?: "monthly" | "daily"; ceilingRateBp?: RateBp;
       propertyUse?: "home" | "otherResidential" | "nonResidential" } & LoanTerms)
  | ({ type: "hirePurchase"; agreementMonth?: YearMonth;
       goods?: "car" | "motorcycle" | "other" } & LoanTerms)
  | ({ type: "personal";
       lenderKind?: "bankOrDfi" | "creditCompany" | "cooperative" | "moneylender" | "employer" } & LoanTerms)
  | { type: "creditCard"; balance: Sen; limit?: Sen; planInstalments?: Sen }
  | { type: "chargeCard"; balance: Sen }
  | { type: "bnpl"; instalment: Sen; instalmentsLeft: number }
  | ({ type: "education"; scheme?: "ptptn" | "other" } & LoanTerms)
  | { type: "creditLine"; drawn: Sen; rateBp: RateBp; limit?: Sen }
  | ({ type: "investment" } & LoanTerms)
  | ({ type: "micro" } & LoanTerms)                 // frequency often "weekly"
  | { type: "pawn"; principal: Sen; monthlyChargeBp: RateBp; redeemBy?: YearMonth }
  | { type: "informal" }                            // amount only
  | ({ type: "otherDebt"; method?: "fixedAmount" | "annuityMonthly" | "flatAddOn" } & LoanTerms)
);

type RegularPayment = CommitmentBase & { group: "regular" } & {
  type: "rent" | "insurance" | "zakatDirect" | "childcareSchool" | "familySupport"
      | "utilities" | "subscriptions" | "propertyCharges" | "otherRegular";
};  // amount + frequency only; never enters DSR or NDI

type Entry = DebtCommitment | RegularPayment;
```

Rules the sketch assumes (proposal):

* **One function per method** turns an entry into a monthly amount in sen. If `amount` is given, it wins; terms are only used when it's absent, or to show the schedule.
* **Monthly from other frequencies:** weekly × 52 ÷ 12, yearly ÷ 12, termly × terms ÷ 12, rounded half up to the sen ([calc §7.1](commitments-calculation.md#71-the-formulas)).
* **DSR and NDI** sum only `group: "debt"`.
* **Hire purchase method** comes from `agreementMonth`: before 2026-06 → `flatAddOn`; from 2026-06 → `annuityMonthly`, unless the person says their lender was still in transition (to March 2027).
* **No lender names, no product names**, no ranking (ADR-0001). `lenderKind` and `scheme` are categories that change which rules apply, nothing more.
* **Everything stays in the browser's storage** (ADR-0002).

---

## 9. Open questions for the owner

1. **Primary-source check.** Before any type list or field is coded, open by hand: BNM's eCCRIS explanatory notes (full facility-code table, legal-status values), AKPK's budget calculator (English and Malay), JTKSM's Borang C(1) with Lampiran C(iv) and C(v), and BNM's latest "loans by purpose" table. None could be opened in this session.
2. **What "commitment" means.** Option A (debt only, plus a new term "regular payment") or B (one word, two groups)? See [§3.2](#32-proposed-grouping-for-the-owner-to-decide).
3. **v1 set.** The six debt types plus Other debt ([§7](#7-proposed-v1-set-and-other))? Include investment financing in v1, given it's a BNM purpose of its own?
4. **Other regular payments in v1?** Not at all, or rent, insurance and Other only?
5. **Types or fields.** Keep charge card, cooperative and moneylender loans as fields of broader types (as proposed), or as types of their own in the picker? It changes the count, not the arithmetic.
6. **AKPK's 40% and 15% figures.** AKPK is a BNM-set-up public body, but these are rules of thumb phrased as advice, and its pages disagree on gross vs net income. Mention only (as proposed), or treat them like PIDM's 30–40% with the same copy rule?
7. **Rate precision.** Basis points can't hold a rate like 3.875%. Use basis points (matching the breakdown code) and round, or a finer unit for commitment rates?
8. **Guarantees.** Record them at all (a count, as [calc §8.1](commitments-calculation.md#81-inputs) suggests), and if so, as a flag outside the type list?
9. **Weekly and termly amounts.** Accept them as entered and convert, or ask for monthly only?

---

## 10. Proposed glossary terms (for CONTEXT.md; not added)

Adds to [commitments.md §14](commitments.md#14-proposed-glossary-terms-for-contextmd-not-added) and [commitments-calculation.md §10](commitments-calculation.md#10-proposed-glossary-terms-for-contextmd-not-added).

**Commitment type**:
The kind of commitment, such as home financing or a credit card, which decides how its monthly amount is worked out and which rules apply.
_Avoid_: category, product, loan type

**Regular payment** (only if option A in §3.2 is chosen):
A recurring payment that isn't a debt, such as rent or an insurance premium. Shown beside commitments, never counted in the debt service ratio.
_Avoid_: expense, bill, fixed cost, commitment

**Debt commitment** (only if option B is chosen):
A commitment that repays money owed, and so counts in the debt service ratio.
_Avoid_: loan, debt

**Calculation method**:
The formula that turns a commitment's terms into a monthly amount: for example reducing balance, flat rate or a card's minimum payment.
_Avoid_: formula, mode, algorithm

**Capacity**:
Whether the person holds a commitment alone or jointly, as a credit report records it.
_Avoid_: ownership, role

**Lender kind**:
The kind of body a commitment is owed to, such as a bank, a cooperative or a licensed moneylender, never its name.
_Avoid_: lender, bank, provider

---

## 11. Sources

All checked 2026-12-07, through search-engine extracts (no page could be opened directly). "Primary" means the body that owns the rule or the data; "secondary" means news or a third-party summary, used to point at a primary source.

**BNM and credit reporting**

* T1. BNM, *FAQ on CCRIS* and *CCRIS Report* pages (undated; current). Primary. <https://www.bnm.gov.my/faq/ccris>; <https://www.bnm.gov.my/faqs/ccris/questions>; <https://www.bnm.gov.my/en/ccris> (see also S64)
* T2. BNM, *Central Credit Reference Information System* explanatory document (about 2018; copy on a third-party site). Primary text, third-party host. <https://www.smeloan.com.my/Uploads/Pdf/1325-pdf2018-11-24%2009:02:10.pdf> (= C16)
* T3. CTOS, *MyCTOS Score Report* sample (Dec 2023), with the CCRIS facility legend. Credit bureau's own document. <https://ctoscredit.com.my/wp-content/uploads/2023/12/Blanked-New-Sample-Score-Report.pdf>
* T4. Secondary CCRIS reading guides: pinjamanperibadibank.com, *Cara Membaca Laporan CTOS dan Laporan CCRIS*; 1stophomefinance (WordPress), *CCRIS*; RinggitPlus, *How to read your CCRIS report*; StashAway, *CCRIS report Malaysia* (2023–2026). Secondary. <https://pinjamanperibadibank.com/cara-membaca-laporan-ctos-dan-laporan-ccris/>; <https://1stophomefinance.wordpress.com/home-loan-interest-rate-application-property-financing-packages-islamic-conventional-blr/successful-loan-application/central-credit-reference-information-system-ccris/>; <https://ringgitplus.com/en/guides/how-to-read-your-ccris-report/>; <https://www.stashaway.my/r/ccris-report-malaysia>
* T5. BNM Credit Bureau, *FAQs* and *Credit information held by the credit bureau*. Primary. <http://creditbureau.bnm.gov.my/faqs.html>; <https://www.bnm.gov.my/web/credit-bureau/credit-information-held-by-the-credit-bureau>
* T6. CTOS, *How To Read CTOS Report* and *CTOS vs CCRIS: What's the Difference* (2024–2025). Credit bureau's own pages. <https://ctoscredit.com.my/how-to-read-ctos-report-company/>; <https://ctoscredit.com.my/learn/ctos-vs-ccris-whats-the-difference-and-why-it-matters-in-malaysia/>
* T7. Experian Malaysia, *Consumer product* (i-SCORE personal report contents) and *Statutory notification* (data sources). Credit bureau's own pages. <https://experian.com.my/consumer-product>; <https://www.experian.com.my/statutory-notification/>; <https://www.experian.com.my/business/credit-and-information-services/credit-reports/malaysia>
* T8. The Star, *MyEG and Credit Bureau Malaysia team up for self-check credit reports* (3 Jul 2024). Secondary. <https://thestar.com.my/business/business-news/2024/07/03/myeg-and-credit-bureau-malaysia-team-up-for-self-check-credit-reports>

**AKPK, PIDM, EPF, DOSM**

* T9. AKPK, *Tools* (budget calculator, English) and Malay calculator; AKPK guidance on fixed, variable and discretionary expenses and the 40/50/10 split. Primary. <https://www.akpk.org.my/tools>; <https://ask.akpk.org.my/?lg=bm&pg=hp&q=akpk_calculator>
* T10. AKPK, *Debt Trap* (40% of gross income), *FAQ: borrowing basics* (40% of net income) and *Planning to buy a car? This is how much you should be spending* (15% of take-home). Primary (guidance). <https://www.akpk.org.my/my/node/571>; <https://akpk.org.my/akpk_faq/?category=corporate&lang=en&loc=faq_list&sub_topic=borrowing_basics&topic=fe>; <https://www.akpk.org.my/planning-buy-car-how-much-you-should-be-spending>
* T11. PIDM, *Financial literacy* hub ("Manage your financial commitments"), *Millennials guide to healthy financial habits*, and *PIDM Emergency Savings Calculator*. Primary (statutory body). <https://www.pidm.gov.my/finlit>; <https://www.pidm.gov.my/finlit/sort-your-money/millennials-guide-to-healthy-financial-habits>; <https://www.pidm.gov.my/finlit/pidm-emergency-savings-calculator> (see also C10)
* T12. EPF and UM SWRC, *Belanjawanku 2024/2025: Key Findings and Technical Notes* (Dec 2024; hosted copy); Malay Mail, *Belanjawanku guide…* (17 Dec 2024, secondary). <https://cdnc.heyzine.com/files/uploaded/20e08fb30fa335bd5ff1a42a323140c9795fa0cf.pdf>; <https://www.malaymail.com/news/malaysia/2024/12/17/belanjawanku-guide-from-alor-setar-to-klang-valley-how-much-do-malaysians-need-monthly-to-manage-expenses/159799> (see also C23)
* T13. DOSM, *Household Expenditure Survey Report 2024* (released 8 Oct 2025); Malay Mail (8 Oct 2025) and The Star (9 Oct 2025) on the shares. Primary; shares via secondary. <https://storage.dosm.gov.my/hies/household_expenditure_2024.pdf>; <https://www.malaymail.com/news/malaysia/2025/10/08/dosm-malaysians-spent-rm5566-a-month-on-average-in-2024-with-dining-out-on-the-rise/193909>; <https://www.thestar.com.my/news/nation/2025/10/09/locals-spending-and-dining-out-more-in-2024-based-on-survey> (see also C24)

**Salary deductions**

* T14. Employment Act 1955 (Act 265), s.24, AGC reprint; Donovan & Ho, *When can your employer deduct your salary?* and *Case spotlight: salary deductions* (secondary). <https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20265%20-%20Employment%20Act%201955.pdf>; <https://dnh.com.my/when-can-your-employer-deduct-your-salary/>; <https://dnh.com.my/case-spotlight-salary-deductions/> (see also S59)
* T15. JTKSM, *Borang C(1): Permohonan kebenaran Ketua Pengarah untuk pemotongan upah (Seksyen 24)* and Lampiran C(i), C(iii), C(vi), C(vii), C(viii), C(ix), C(x) (2023–2024). Primary. <https://jtksm.mohr.gov.my/sites/default/files/2024-03/SEKSYEN%2024%20PERMOHONAN%20POTONGAN%20%20UPAH.pdf>; <https://jtksm.mohr.gov.my/sites/default/files/2023-03/lampiran_C_vii-bayar-balik-pinjaman.pdf>; <https://jtksm.mohr.gov.my/sites/default/files/2024-01/Lampiran%20C(viii)%20Skim%20Kebajikan%20Pekerja_0.pdf>; <https://jtksm.mohr.gov.my/sites/default/files/2023-01/lampiran_C_x-lain-lain-potongan_1_0.pdf>
* T16. JANM, *FAQ Kemudahan Potongan Gaji* (8 Sep 2021); ANGKASA, *Pelarasan gaji penjawat awam tingkatkan kutipan bayaran balik pinjaman ANGKASA* (press clipping, May 2026); Utusan, *800,000 penjawat awam pinjam wang* (Apr 2024, secondary). <https://www.anm.gov.my/images/dokumen/soalan-lazim/FAQ_KEMUDAHAN_POTONGAN_GAJI_UPS.pdf>; <https://angkasa.coop/wp-content/uploads/2026/05/Pelarasan-gaji-penjawat-awam-tingkatkan-kutipan-bayaran-balik-pinjaman-ANGKASA.pdf>; <https://www.utusan.com.my/nasional/2024/04/800000-penjawat-awam-pinjam-wang/> (see also S57, S58)

**Prevalence**

* T17. MOF, *Economic Outlook 2026*, ch. 4 (Oct 2025), as reported by The Edge, *Household debt normalises to pre-pandemic levels at 84.8% of GDP*. Primary via secondary. <https://belanjawan.mof.gov.my/pdf/belanjawan2026/economy/Chapter-4.pdf>; <https://theedgemalaysia.com/node/773530>
* T18. CAP, *CAP gesa kawalan hutang di Malaysia* (Aliran, citing MOF figures, 2024). Secondary. <https://aliran.com/civil-society-voices/cap-gesa-kawalan-hutang-di-malaysia-malay-english>
* T19. MOF, statistical table 5.2 (2017/18) and *Economic Outlook 2020* (household debt by purpose, June 2019). Primary. <https://www.mof.gov.my/portal/arkib/economy/2018/st5_2.pdf>
* T20. BNM, *Financial Stability Review 1H 2025*, ch. 1b (Oct 2025); The Star, *Highlights of Bank Negara's 1H25 financial stability review* (16 Oct 2025, secondary). <https://www.bnm.gov.my/documents/20124/19635466/fsr25h1_en_ch1b.pdf>; <https://www.thestar.com.my/business/business-news/2025/10/16/highlights-of-bank-negara039s-1h25-financial-stability-review>
* T21. MOF / Consumer Credit Commission figures on BNPL users, as reported by Malay Mail (3 Mar 2026) and The Sun (2026). Secondary. <https://www.malaymail.com/amp/news/malaysia/2026/03/03/buy-now-pay-later-loan-risk-under-control-at-03pc-of-national-household-debt-says-mof/211108>; <https://thesun.my/news/malaysia-news/people-issues/7-5mil-active-users-recorded-at-end-of-2025-says-survey/>
* T22. Utusan, *PARLIMEN: Tunggakan bayaran balik pinjaman PTPTN melebihi RM11 bilion* (Dec 2025); RTM, *Lebih 900 ribu peminjam STR selesai bayar pinjaman PTPTN* (Dec 2025). Secondary, reporting parliamentary answers. <https://www.utusan.com.my/nasional/2025/12/parlimen-tunggakan-bayaran-balik-pinjaman-ptptn-melebihi-rm11-bilion/>; <https://berita.rtm.gov.my/nasional/senarai-berita-nasional/senarai-artikel/lebih-900-ribu-peminjam-str-selesai-bayar-pinjaman-ptptn/>
* T23. Malay Mail, *Record car loans in December 2025…* (24 Apr 2026). Secondary. <https://www.malaymail.com/amp/news/malaysia/2026/04/24/record-car-loans-in-december-2025-signal-malaysians-still-hooked-on-private-vehicles-despite-rail-push/217468>
* T24. Malay Mail, *Malaysians repaid a record RM23b in credit card debt in 2025…* (23 Apr 2026, reporting the Deputy Finance Minister). Secondary. <https://www.malaymail.com/news/malaysia/2026/04/23/malaysians-repaid-a-record-rm23b-in-credit-card-debt-in-2025-as-household-debt-rises/217341>
* T25. BNM and DOSM, *Household Debt* dashboard (CCRIS-based; not opened). Primary. <https://data.gov.my/dashboard/household-debt>
* T26. BNM, *Monthly Highlights and Statistics* (loans by purpose and their definitions). Primary. <https://www.bnm.gov.my/publications/mhs>

**Internal**

* `CONTEXT.md` ("Commitment"), `docs/brand.md` (section names), ADR-0001, ADR-0002, `src/breakdown/data.ts` (`rateBp`), and the two companion notes.

---

## 12. Research status

| Area | Status |
|---|---|
| CCRIS facility kinds | BNM's list of reported kinds confirmed (FAQ). Seven printed codes seen, from a bureau sample and secondary guides; BNM's full code table not found. |
| CCRIS status fields | Special Attention Account defined by BNM; guarantor liability per BNM; legal-status values not found. |
| Bureau report sections | CTOS (eTR, eTR Plus) and Experian (SPGA, PTPTN, trade references) from their own pages, through extracts; CBM from news; no BNPL section seen. |
| AKPK categories | Calculator lines from extracts of both language versions; not opened. |
| Belanjawanku, DOSM HES | Category names from reports of the documents; DOSM's full 13-group table not seen. |
| EA s.24 tiers and JTKSM forms | Structure confirmed through extracts; 75% housing cap now seen on JTKSM forms (Medium); Lampiran C(iv), C(v) unknown; s.24(9) text unseen. |
| Prevalence | Housing + car 75% and PF + card 15.2% (MOF, Medium); separate shares from secondary sources (Low); card share derived; BNPL users and PTPTN arrears from news of official answers. No AKPK DMP mix, no cardholder count. |
| Investment financing mechanics | Not researched; only its BNM classification. |
| Education loans other than PTPTN | Not researched. |
| Data model | Proposal only; nothing built. |
