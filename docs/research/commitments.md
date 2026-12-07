# Commitments: how Malaysian loans and repayments work (research)

Researched 2026-12-07. Scope: the money a person in Malaysia owes each month, for a future **Commitments** section of Your map. It covers housing loans and home financing, hire purchase, personal loans and financing, credit and charge cards, buy now pay later (BNPL), PTPTN, microcredit, cooperative financing and salary deductions, and the cross-cutting rules: debt service ratio (DSR), CCRIS and credit reports, AKPK and the financial ombudsman. **Research only. Nothing here is built, and no other file was changed.**

How this was researched, and its main limit: the session could not open `bnm.gov.my`, `lom.agc.gov.my`, `nst.com.my` or `bernama.com` directly (the network proxy refused them). Every BNM, AGC, KPKT, PTPTN, AIM, TEKUN, SKM, JPA, JANM, MOF and lender fact below was read from search-engine extracts of the primary document, which quote its text, not from a full download. Where two or more extracts of the same primary document agreed word for word, the confidence is **High**. Where only one extract was seen, or the fact came from a secondary source, it's **Medium** or **Low**. Before any figure goes into code, someone should open the primary PDF by hand (see [Open questions](#13-open-questions-for-the-owner), Q1).

Status labels used throughout:

| Label | Meaning |
|---|---|
| **Law** | An Act of Parliament, or regulations or orders made under one, in force today. |
| **BNM policy** | A Bank Negara Malaysia policy document or guideline. It binds the banks, Islamic banks and development financial institutions (DFIs) it regulates. It isn't an Act, but breaking it is enforceable against them. |
| **Admin rule** | A government circular or agency rule (JPA, JANM, ANGKASA, PTPTN). It binds the agency and its staff. |
| **Lender practice** | What lenders do, taken from their own Product Disclosure Sheets (PDS) or statements. It varies by lender. |
| **Proposal** | Announced but not law, for example in Budget 2027. It's shown as information only (CLAUDE.md). |

---

## 1. Summary for a non-expert

* **A commitment is a regular repayment.** Most Malaysian commitments are repaid in equal monthly instalments. What changes between them is how the interest or profit is worked out, which caps apply, and who regulates the lender.
* **Two ways of charging interest matter most.**
  * **Flat rate:** interest is worked out once, on the original amount, for the whole term. It doesn't fall as you repay. A flat rate looks about half the size of the true cost: BNM's own example is that 3% flat over 9 years costs the same as about 5.5% a year on the reducing balance [S1].
  * **Reducing balance:** interest is charged each month (or day) only on what you still owe. This is how housing loans work, and it's the method the law now requires for new hire purchase, and BNM will require for new bank personal financing from 1 January 2027.
* **Car loans changed on 1 June 2026.** The Hire-Purchase (Amendment) Act 2026 replaced the flat rate and the "Rule of 78" with an effective interest rate on the reducing balance for new agreements. Lenders have until 31 March 2027 to switch over. Older car loans keep their old terms, but banks have promised a goodwill discount if those are settled early [S1, S2, S6].
* **Housing loans float with the OPR.** New floating-rate loans since 1 August 2022 are priced as the Standardised Base Rate (SBR) plus a fixed spread. The SBR moves only when BNM's Overnight Policy Rate (OPR) moves. The OPR has been 2.75% since July 2025 [S9, S10, S13].
* **Credit cards have hard BNM caps.** You need RM24,000 a year to get one. If you earn RM36,000 or less, you can hold cards from at most two issuers, each with a limit of at most two months' income. Interest is capped at 15%, 17% or 18% a year depending on how promptly you've paid. The minimum payment is at least 5% of the balance (or RM50). The late charge is at most 1% of the balance or RM100, whichever is lower [S36].
* **BNPL is now regulated.** Non-bank BNPL providers came under the Consumer Credit Act 2025 on 1 March 2026 and must be licensed by the new Consumer Credit Commission (SKP). Banks that offer BNPL are under BNM. No BNPL late-fee cap was found for non-bank providers [S39, S40, S31].
* **PTPTN charges a 1% a year "ujrah" on a flat basis.** It's added once for the whole term. Repayment can be by salary deduction [S43, S44].
* **Salary deductions have legal ceilings.** For private-sector employees, the Employment Act 1955 caps total deductions at 50% of the month's wages [S59]. For federal civil servants, total deductions are capped at 60% of basic pay plus fixed allowances, so that at least 40% is left [S56, S57].
* **BNM sets how a bank measures DSR, but not a single maximum.** Banks must use income after tax and statutory deductions, count all debts, and keep a "prudent" DSR. Each bank sets its own limit [S24, S61, S63]. The 60% figure often quoted comes from BNM's financial-stability analysis, not a lending rule.
* **CCRIS isn't a blacklist.** It's BNM's record of your borrowings and the last 12 months of repayments from banks and other participating lenders. BNM says it gives no rating and blacklists no one. You can check it free on eCCRIS [S64].

---

## 2. Who regulates whom

| Lender | Regulator | Main rules | Confidence |
|---|---|---|---|
| Licensed banks and Islamic banks | BNM | Financial Services Act 2013, Islamic Financial Services Act 2013, BNM policy documents | High [S31] |
| Development financial institutions (BSN, Bank Rakyat, Agrobank and others) | BNM, plus their own ministry | Development Financial Institutions Act 2002; prescribed DFIs follow the same personal-financing and reference-rate rules as banks | High [S31, S9] |
| Hire purchase of cars and consumer goods (any lender) | KPDN for the Act; BNM for banks | Hire-Purchase Act 1967 (Act 212), as amended in 2026 | High [S1, S4] |
| Licensed moneylenders | KPKT | Moneylenders Act 1951 (Act 400) and the 2003 Regulations | High [S33] |
| Pawnbrokers | KPKT | Pawnbrokers Act 1972 | Medium [S35] |
| Non-bank BNPL, leasing, factoring; debt collectors, debt counselling | Consumer Credit Commission (Suruhanjaya Kredit Pengguna, SKP), under MOF | Consumer Credit Act 2025 (Act 873), in force 1 March 2026 | High [S39] |
| Credit cooperatives (koperasi) | Suruhanjaya Koperasi Malaysia (SKM) | Cooperative Societies Act 1993; SKM circulars | High [S54] |
| PTPTN | Ministry of Higher Education | PTPTN Act 1997 (Act 566) | High [S43] |
| LPPSA (civil-servant housing) | Ministry of Finance | Government scheme | Medium [S27] |
| TEKUN Nasional, Amanah Ikhtiar Malaysia (AIM) | Their own ministries (not BNM) | Statutory or government agencies | Medium [S49, S50] |
| Credit reporting agencies (CTOS, Experian and others) | Registrar of Credit Reporting Agencies, MOF | Credit Reporting Agencies Act 2010 (Act 710) | High [S65] |

---

## 3. Housing loans and home financing

### 3.1 Who offers them

Banks, Islamic banks and DFIs offer conventional housing loans and Islamic home financing. Federal civil servants can also borrow from LPPSA, the government's own housing-financing body (§3.8).

### 3.2 How the rate is set: BLR, BR, SBR

| Period | Reference rate for new floating-rate retail loans | What it tracks | Status | Source | Confidence |
|---|---|---|---|---|---|
| 1983 to 1 Jan 2015 | Base Lending Rate (BLR) | Each bank's own cost and margin | Older loans still use it | [S12] | High |
| 2 Jan 2015 to 31 Jul 2022 | Base Rate (BR) | Each bank's benchmark cost of funds and statutory reserve cost | Older loans still use it | [S12] | High |
| From 1 Aug 2022 | Standardised Base Rate (SBR) | The OPR only. A bank's SBR changes only when the OPR changes | BNM policy | [S9, S10, S11] | High |

* The rate you pay is **SBR + spread**. The spread is fixed in the loan contract and covers the bank's credit risk, costs and margin [S10, S14].
* **Existing loans don't move to SBR.** Loans priced on BR or BLR stay on them unless refinanced or renewed. When a bank changes its BR, it must change its BLR by the same amount [S9, S12]. Confidence: High.
* **Revised framework from 1 July 2026.** BNM reissued the Reference Rate Framework policy document on 27 March 2026, in force 1 July 2026. Banks must change their SBR by the same amount as an OPR change within 7 working days. They then have 60 calendar days to revise customers' instalments, falling to 30 calendar days from 2 January 2028 [S9]. Confidence: Medium (one extract).
* **Today's OPR:** 2.75%, held at the 5 November 2026 meeting, the eighth hold in a row since the July 2025 cut from 3.00%. The next meeting is 21 January 2027 [S13]. Confidence: Medium (secondary report of the BNM decision). The SBR started at 2.25% in August 2022, equal to the OPR then [S71].

Illustrative spreads from lenders' PDS (lender practice, not BNM figures): Alliance Bank's conventional housing loan PDS (May 2023) shows SBR + 1.36% to SBR + 2.51% [S14]; an RHB PDS illustrates SBR + 1.75% [S15]. These are dated and vary by customer.

### 3.3 How the instalment is calculated (conventional, monthly rest)

The standard reducing-balance (annuity) formula:

```
i = annual rate / 12
instalment = P × i / (1 − (1 + i)^(−n))
```

where P is the amount borrowed and n the number of months. Each month, interest = balance × i, and the rest of the instalment repays principal.

**Worked example** (illustrative; rounding to the sen at each step):

* Loan RM400,000.00, 35 years (420 months), rate 4.20% a year (an SBR of 2.75% plus an assumed spread of 1.45%).
* i = 0.0035. Instalment = 1,819.4019 → **RM1,819.40** a month.
* Month 1 interest = 400,000.00 × 0.0035 = **RM1,400.00**. Principal repaid = 1,819.40 − 1,400.00 = **RM419.40**.
* Total of 420 instalments = **RM764,148.00** if the rate never changed. It will change whenever the OPR moves.
* Rounding: lenders round the instalment to the sen (some round up) and adjust the last instalment. Petawang can't know which.

**Daily rest.** Many housing loans charge interest on the balance each day, not each month: interest for a month = balance × annual rate × days ÷ 365. In the example, month 1 interest is RM1,426.85 for a 31-day month and RM1,380.82 for a 30-day month, against RM1,400.00 on monthly rest [S15 states daily rest; arithmetic ours]. Daily rest matters most for **flexi** loans, where extra payments reduce the balance (and so the interest) from the day they're paid. Confidence: Medium (lender practice; the PDS is the authority for each loan).

**Flexi and semi-flexi** are lender product features, not BNM categories. In general, a full flexi loan has a linked current account, and money in it reduces the interest-bearing balance; a semi-flexi lets you prepay and later redraw, sometimes with a fee. Terms vary by lender; no BNM definition was found. Confidence: Low (lender practice only, not verified against a PDS in this pass).

### 3.4 Islamic home financing

| Contract | How it works | Pricing | Source | Confidence |
|---|---|---|---|---|
| Musharakah Mutanaqisah (diminishing partnership) | The bank and customer co-own the home. The customer rents the bank's share (ijarah) and buys it out bit by bit. | Rental is set to behave like a reducing-balance instalment; can be fixed or variable. | [S20, secondary descriptions] | Medium |
| Bai' Bithaman Ajil (BBA) | The bank buys the home and sells it to the customer at a marked-up price paid in instalments. | A sale price fixed at the start. | [S19, S20] | Medium |
| Tawarruq (commodity murabahah) | The bank and customer trade a commodity so the customer receives cash and owes a deferred sale price. | Same as BBA. Now the most common contract in lenders' PDS. | [S16, S17, S18] | High |

**Ceiling profit rate.** In a variable-rate sale-based contract (BBA, Tawarruq), the **sale price** is fixed at the start using a **ceiling profit rate** (CPR), for example 10.50%. The customer actually pays at the lower **effective profit rate** (for example SBR + 1.70%), and the bank gives up the difference each month. Bank Islam's PDS: "the Bank's Sale Price is derived based on the Ceiling Profit Rate (CPR), which is fixed throughout the tenure"; Bank Muamalat illustrates SBR + 1.70% with a 10.50% ceiling [S16, S17]. Confidence: High (lender PDS; lender practice). The effective rate can never go above the ceiling.

**Ibra' (rebate) on early settlement.** BNM requires Islamic banks to give a rebate of unearned profit when sale-based financing (BBA, murabahah, Tawarruq) is settled early, and the ibra' clause must be in the contract. This comes from BNM's Shariah Advisory Council (101st meeting, May 2010) and BNM's Guidelines on Ibra' (Rebate) for Sale-Based Financing (2011) [S19, S20]. Confidence: High for the requirement; Medium on whether the 2011 guideline has since been replaced (not confirmed).

### 3.5 Fees and charges

| Item | Rule | Status | Source | Confidence |
|---|---|---|---|---|
| Stamp duty on the loan agreement | 0.5% of the loan amount (Stamp Act 1949, First Schedule) | Law | Not re-checked against the Act in this pass; widely stated by lenders | Low |
| Exemption for a first home | Full stamp-duty exemption on the loan agreement for a first residential property worth up to RM500,000, for Malaysian citizens, for agreements signed up to 31 Dec 2027 (extended from 31 Dec 2025) | Law (exemption orders) | [S25] | Medium |
| Budget 2027 stamp-duty proposal | Full exemption up to RM500,000 and 50% on the part between RM500,000 and RM750,000, for agreements signed 1 Jan 2027 to 31 Dec 2030 | **Proposal, not law** | [S26] | Medium |
| Late payment charge, conventional | Commonly 1% a year on the instalment in arrears | Lender practice; the BNM fees policy that sets it wasn't reached | [S14] | Low |
| Late payment charge, Islamic | Ta'widh (compensation) of up to 1% a year on overdue instalments before maturity; after maturity, up to the Islamic interbank money market rate. Gharamah (penalty) can't be kept as income and goes to charity. | BNM policy | [S20, S21, bank terms] | Medium |
| MRTA / MRTT (mortgage reducing term assurance / takaful) | Optional insurance that pays off the loan on death or total disability. Its premium is often financed into the loan. BNM's 2025 exposure draft on personal financing excluded MRTA/MRTT financed under a home loan from the 10-year personal-financing treatment; the final wording wasn't seen | Lender practice; BNM draft for the exclusion | [S31, secondary] | Low |

### 3.6 Tenure and size limits

| Limit | Rule | Status | Source | Confidence |
|---|---|---|---|---|
| Maximum tenure for property financing | 35 years (from 5 Jul 2013) | BNM measure | [S22] | High |
| Margin of financing, 3rd and later housing loan | 70% (from Nov 2010) | BNM measure | [S23] | High |
| Housing loans to non-individuals | 60% (from Dec 2011) | BNM measure | [S23] | Medium |
| Age at end of tenure | Usually 65 to 70 | Lender practice; no BNM rule found | none | Low |

### 3.7 Early settlement and default

* **Conventional:** a lender can charge an early-settlement fee during a lock-in period (lender practice; the PDS must disclose it) [S32]. Confidence: Medium.
* **Islamic sale-based:** ibra' is mandatory (§3.4).
* **Default:** after missed instalments the lender can recall the loan and sell the property through a court order (land under the National Land Code) or under the loan agreement for property without a separate title. The details were not researched in this pass. Arrears appear in CCRIS (§11.2).

### 3.8 LPPSA (federal civil servants)

| Fact | Value | Source | Confidence |
|---|---|---|---|
| Rate | 4% a year, fixed, on the monthly reducing balance | [S27] (malaysia.gov.my) | High |
| Tenure | Up to 35 years, or to age 90, whichever comes first | [S27] | Medium (the age-90 figure looks unusual; recheck) |
| Maximum amount | RM750,000; announced rise to RM1,000,000 (Nov 2025) | [S27, S28] | Medium |
| Skim Muda (under 30) | Up to 40 years | [S28] | Medium |
| Affordability | Up to 80% of net salary | [S28] | Low |

Repayment is by salary deduction (generally understood; not confirmed in a primary source here).

---

## 4. Hire purchase (car loans)

### 4.1 The law and what changed in 2026

| Fact | Detail | Status | Source | Confidence |
|---|---|---|---|---|
| Governing Act | Hire-Purchase Act 1967 (Act 212). Covers cars and consumer goods bought on hire purchase, by any lender. | Law | [S1, S8] | High |
| The amendment | Hire-Purchase (Amendment) Bill 2025 tabled 6 Oct 2025, passed by the Dewan Rakyat 8 Oct 2025 and the Dewan Negara 1 Dec 2025; enacted as the Hire-Purchase (Amendment) Act 2026, gazetted around 30 Jan 2026. Its Act A-number wasn't found. | Law | [S2, S6, S8, secondary] | High (dates of passage: Medium) |
| In force | **1 June 2026**, with the Hire-Purchase (Term Charges) Regulations 2026 [P.U.(A) 171/2026] | Law | [S1, S2, S4] | High |
| Transition | Lenders not ready may keep the old method until **31 March 2027**. 11 lenders were ready on 1 June 2026. | Law / BNM | [S1, S5, S6] | High |
| What changed | Flat rate and Rule of 78 replaced by an **effective interest rate (EIR) on the reducing balance**. "Base Lending Rate" replaced by "Reference Rate". Electronic signing allowed. | Law | [S1] | High |
| Caps on term charges (new agreements) | Fixed rate: **17% a year EIR** for 5 years or less, **16% a year EIR** for more than 5 years (the old cap was 10% a year flat). Variable rate: **17% a year EIR**, all tenures. | Law (regulations) | [S1, S3] | High |
| Existing agreements | Not changed. They keep the flat rate and Rule of 78. | Law | [S6, S7] | High |
| Goodwill discount | From 1 June 2026, banks (ABM, AIBIM, ADFIM members) give a discount to individuals and micro or small businesses who settle an **older fixed-rate (Rule of 78)** agreement early, if not more than 90 days in arrears and not under legal action, repossession, restructuring or a debt-management programme. The aim is treatment "broadly comparable" to the new rules. No formula was published. | Lender practice (voluntary) | [S6, S7] | High |

Note on the "18-month grace period": the December 2025 bank announcement and some news refer to an 18-month grace period. BNM and the March 2026 ABM release give 31 March 2027 as the end of the transition. This report uses BNM's date.

### 4.2 Tenure and margin

* **Maximum tenure: 9 years** for vehicle financing applications received from 18 November 2011 (BNM measure) [S24]. Confidence: Medium (one extract of the BNM page).
* **Margin of finance:** lenders commonly finance up to 90% (lender practice; for example the Maybank Islamic AITAB page) [S29]. No current BNM cap was found.

### 4.3 Calculation: the old method (agreements before 1 June 2026, or with lenders not yet switched)

```
term charges = P × flat rate × years
instalment   = (P + term charges) / months
```

**Worked example:** RM80,000.00 financed at 2.50% flat for 9 years (108 months).

* Term charges = 80,000 × 0.025 × 9 = **RM18,000.00**.
* Instalment = 98,000.00 ÷ 108 = 907.4074 → **RM907.41** (107 × RM907.41, then a last instalment of RM907.13 so the total is exactly RM98,000.00).
* The equivalent effective rate on the reducing balance is about **4.64% a year** (our calculation). BNM's own example: 3% flat over 9 years ≈ **5.5% EIR**; RM100,000.00 at 3% flat gives RM27,000.00 of charges and RM1,175.93 a month [S1; arithmetic checked: 127,000 ÷ 108 = 1,175.925…].

**Rule of 78 rebate on early settlement** (the statutory formula for old agreements):

```
rebate = total term charges × n(n + 1) / (N(N + 1))
```

where N is the total number of instalments and n the number still unpaid.

* Settling after 36 instalments: n = 72. Rebate = 18,000.00 × (72 × 73) / (108 × 109) = 8,036.697 → **RM8,036.70**.
* Unpaid = 98,000.00 − 36 × 907.41 = RM65,333.24. Net amount to settle = 65,333.24 − 8,036.70 = **RM57,296.54**.
* On a true reducing balance at the same 4.64% EIR, the balance after 36 instalments would be about **RM56,938**, so the Rule of 78 costs about RM358 more to settle early in this example (our calculation; the goodwill discount in §4.1 is meant to narrow this gap).
* Confidence: High on the formula (it's the standard Rule of 78 and is what BNM's guide describes); Medium on the statute's exact section, which wasn't seen.

### 4.4 Calculation: the new method (agreements under the 2026 Act)

The same annuity formula as a housing loan (§3.3), using the EIR. For RM100,000.00 at 5% EIR over 9 years, the instalment is **RM1,151.73** and total interest about RM24,386.84 (our calculation). Secondary reports of BNM's guide give RM1,151.76 and RM24,390; the 3-sen difference is probably rounding in the guide's tool. Early settlement then simply means paying the outstanding principal plus interest to date, so there's no rebate: BNM says lenders "will no longer offer rebates at the point of early settlement" under the new provisions [S1, S2]. Variable-rate hire purchase moves with the OPR, as housing loans do [S1].

### 4.5 Default and repossession

* Before repossessing, the owner must give the hirer a **Fourth Schedule notice** at least **21 days** in advance [S30]. Confidence: Medium (academic bulletin quoting the Act).
* If the hirer has paid enough that less than a third of the total price remains, the owner needs a **court order** to repossess (s.16(1A)) [S30]. Confidence: Medium.

### 4.6 Islamic: AITAB

Al-Ijarah Thumma Al-Bai' (AITAB) is a lease followed by a sale at the end. It's offered "in the spirit of" the Hire-Purchase Act 1967 and falls under it; BNM's Ijarah policy document governs the Shariah side. Tenure up to 9 years and margin up to 90% (lender practice) [S29]. How the 2026 EIR rules and caps apply to AITAB wasn't confirmed. Since AITAB sits under the Hire-Purchase Act, the same rules probably apply, but this is an inference. Confidence: Low.

---

## 5. Personal loans and personal financing

### 5.1 Banks and DFIs (BNM)

BNM's **Policy Document on Personal Financing** (BNM/RH/PD 028-130), issued **30 September 2025**, replaced the December 2023 version. It applies to banks, Islamic banks and prescribed DFIs, and covers salary-deduction financing, but not property, vehicle or credit-card financing [S31]. Confidence: High.

| Rule | In force | Source | Confidence |
|---|---|---|---|
| Maximum tenure **10 years**, for all new, restructured or topped-up personal financing, including personal-use financing secured on a home | Since 2013 (BNM measure [S22]); restated 30 Sep 2025 | [S31] | High |
| **No flat rate or Rule of 78** for new personal financing; reducing balance only; the effective rate must be disclosed | **1 January 2027** (paras 10.3 to 10.13) | [S31] | High |
| DSR and affordability rules: income must be verified; overall debt established; borrower must be left enough income for essential living expenses | 1 January 2027 for the paragraphs in 10.3 to 10.13 | [S31] | Medium |
| **Financial education module** (about 15 minutes, by the lender or AKPK) before personal financing above **RM100,000** | **1 January 2027** (paras 10.17 to 10.18) | [S31, secondary] | High |
| No pre-approved personal financing | Since 5 Jul 2013 | [S22] | High |

So, as of 7 December 2026, a bank may still sell new personal loans on a flat rate for about three more weeks.

**Worked example (flat rate, still allowed until 31 Dec 2026):** RM20,000.00 at 6.00% flat for 5 years.

* Interest = 20,000 × 0.06 × 5 = **RM6,000.00**. Instalment = 26,000.00 ÷ 60 = 433.333… → **RM433.33** (last instalment adjusted).
* The effective rate is about **10.85% a year** (our calculation).
* The same loan at 6.00% EIR on the reducing balance would cost **RM386.66** a month and about RM3,199.60 in total interest.

### 5.2 Product disclosure

BNM's **Product Transparency and Disclosure** policy document (final, 3 December 2024; exposure draft February 2024) requires a Product Disclosure Sheet showing the rate, whether it's fixed or variable, the effective rate, total charges and any prepayment penalty. It includes a sample home-financing PDS [S32]. Confidence: Medium (the detail comes from the draft; the final may differ).

### 5.3 Licensed moneylenders (KPKT)

| Rule | Detail | Status | Source | Confidence |
|---|---|---|---|---|
| Interest cap, secured | 12% a year | Law (Moneylenders Act 1951 and 2003 Regulations) | [S33, S34] | High |
| Interest cap, unsecured | 18% a year (1.5% a month) | Law | [S33, S34] | High |
| Total interest can't exceed the principal | Reported by KPKT | Law | [S34] | Medium |
| Other charges | Only stamp duty and attestation fees (s.23) | Law | [S34] | Medium |
| Late payment | Up to 8% a year on the overdue amount, calculated daily | Law (regulations) | [S33] | Medium |
| Forms | Schedule J (unsecured) and Schedule K (secured) agreements | Law | [S33] | High |
| Unlicensed lenders | Their agreements can't be enforced (s.15) | Law | [S33] | High |
| Penalty for overcharging | s.17A: up to RM20,000 fine, 18 months' jail, or both | Law | [S34] | Medium |

How the moneylender's 12% or 18% is applied (flat on principal or on the reducing balance) wasn't confirmed, so no worked example is given.

### 5.4 Pawnbroking and Ar-Rahnu (brief)

* Conventional pawnbroking is regulated by KPKT under the **Pawnbrokers Act 1972**. The maximum charge is reported as **2% a month** (24% a year) and the usual redemption period as 6 months [S35]. Confidence: Low (secondary).
* **Ar-Rahnu** is the Islamic version, offered by Islamic banks, DFIs and cooperatives. It charges a safekeeping fee (ujrah) rather than interest. Rates weren't verified. Confidence: Low.

---

## 6. Credit cards and charge cards

BNM's **Credit Card and Credit Card-i** policy document was reissued on **19 December 2025** and took effect on issue, except paragraphs 27 and 28, which took effect on **1 April 2026** [S36]. What paragraphs 27 and 28 cover wasn't seen. Confidence: High on the dates.

| Rule | Value | Source | Confidence |
|---|---|---|---|
| Principal cardholder | At least 21 years old, income at least **RM24,000 a year** (not applied to retirees) | [S36, S38] | High |
| Income RM36,000 a year or less | Cards from at most **2 issuers**; limit at most **2 × monthly income per issuer**; applies to new and existing cardholders | [S36] | High |
| Finance charge, Tier I (minimum paid on time for 12 consecutive months) | Up to **1.25% a month (15% a year)** | [S36] | High |
| Tier II (on time for 10 or more of the last 12 months) | Up to **1.42% a month (17% a year)** | [S36] | High |
| Tier III (everyone else) | Up to **1.5% a month (18% a year)** | [S36] | High |
| Cash advance finance charge | Up to 1.5% a month (18% a year), all tiers; no interest-free period | [S36, secondary] | High |
| Minimum payment | At least **5% of the outstanding balance**, plus any instalments of easy-payment, balance-transfer or automatic-balance-conversion plans. The PD's warning text says 5% or RM50, whichever is higher | [S36] | High (5%); Medium (RM50) |
| Late payment charge | The lower of **1% of the outstanding balance or RM100**; any minimum charge at most **RM10**. Not added to the balance for computing interest | [S36] | High |
| Interest-free period | At least 20 days from the statement date for purchases, lost if the full statement balance isn't paid | Secondary bank pages | Medium |
| Payoff illustration | The PD requires a standard illustration of how long it takes to clear a balance paying only the minimum | [S32, S36] | Medium |

**Worked example:** balance RM5,000.00.

* Minimum payment = max(5% × 5,000.00, RM50.00) = **RM250.00**.
* If only the minimum is paid, a Tier I cardholder pays finance charges of about 5,000.00 × 15% × 30 ÷ 365 = **RM61.64** for a 30-day cycle (1.25% a month would give RM62.50). Issuers compute finance charges daily from the transaction or statement date as set in their terms, so this is an approximation.
* Late payment charge if the minimum is missed: lower of 1% × 5,000.00 = RM50.00, or RM100.00 → **RM50.00**.

**Charge cards** have their own BNM policy document (Charge Card and Charge Card-i). The full balance is due each month [S37]. Details weren't checked.

---

## 7. Buy now pay later (BNPL)

| Fact | Detail | Status | Source | Confidence |
|---|---|---|---|---|
| Before 2026 | BNM said non-bank BNPL fell outside BNM's or any regulator's remit. MOF, BNM and SC worked together on a law. **No SC BNPL guideline was found**, so the brief's "SC guidelines for non-bank BNPL" seems not to exist. | History | [S42] | Medium |
| Consumer Credit Act 2025 (Act 873) | Passed by the Dewan Rakyat 21 Jul 2025; gazetted 31 Dec 2025; **in force 1 March 2026**. Created the **Consumer Credit Commission (SKP)** under MOF. | **Law** | [S39] | High |
| Who it covers | Licence needed: BNPL, leasing, factoring (including Shariah-compliant). Registration needed: debt collectors, buyers of impaired loans, debt counselling and management agencies. Banks stay with BNM; moneylenders stay with KPKT. | Law | [S39, S40] | High |
| Licensing | Required from **1 June 2026**, with a 6-month transition (to about 30 Nov 2026) for existing firms to apply. | Law | [S39, S41] | Medium (sources give 30 Nov or end of Nov; the brief's 31 Dec wasn't found) |
| SKP standards | Authorisation Standards and Conduct Standards issued in June 2026 | SKP rule | [S40] | Medium |
| Late-fee or interest cap (non-bank BNPL) | **None found.** In July 2026 the government said SKP is still studying rate caps | Not set | [S41] | Medium |
| Bank BNPL | Under BNM's Personal Financing PD: if the person's total BNPL limits are **RM1,500 or more**, the bank must verify income, establish overall debt and check affordability using a prudent DSR. Late charges follow BNM's fees rules; Islamic BNPL isn't bound by the general 1% a year cap | BNM policy | [S31] | Medium |
| Existing BNPL plans | The Act doesn't cancel or change existing instalment plans | Law | [S39, secondary] | Medium |

BNPL usually shows as a fixed number of instalments (often 3 to 6) with no interest if paid on time. Whether a given provider reports to CCRIS or to a private credit bureau wasn't established.

---

## 8. PTPTN (education loan)

| Fact | Detail | Status | Source | Confidence |
|---|---|---|---|---|
| Charge | **Ujrah of 1% a year, flat**, on the loan, for managing it. Monthly charge is the same every month. | Admin rule (PTPTN) | [S43, S44] | High |
| When charging starts | Repayment starts 12 months after the loan ends, without waiting for a notice. Ujrah starts in month 13; paying earlier avoids it for those 12 months. Older documents say 6 months. | Admin rule | [S44] | Medium |
| Repayment period by principal | ≤ RM10,000: 5 years; RM10,001 to RM22,000: 10 years; RM22,001 to RM50,000: 15 years; > RM50,000: 20 years | Admin rule | [S44, S45] | Medium (from an ujrah-conversion document) |
| Formula | Total ujrah = balance × 1% × years; instalment = (balance + total ujrah) ÷ months | Admin rule | [S45] | High |
| Deferment | No ujrah during an approved deferment | Admin rule | [S44] | Medium |
| Salary deduction | By employer or JANM, or by direct debit. s.29 of the PTPTN Act 1997 requires an employer to deduct once notified in writing by PTPTN or LHDN (fine up to RM20,000 or 1 year). In 2018 the government said deductions wouldn't be enforced until the Act was amended; today's position wasn't confirmed. | Law (s.29), practice unclear | [S43, S48] | Medium |

**Worked example (PTPTN's own):** balance RM19,432.00 over 10 years. Total ujrah = 19,432 × 1% × 10 = **RM1,943.20**. Total = **RM21,375.20**. Instalment = 21,375.20 ÷ 120 = 178.1267 → **RM178.13** [S45]. With 119 instalments of RM178.13, the last would be RM177.73 (our calculation; PTPTN's rounding of the last instalment wasn't seen).

**Discounts and incentives.** These are time-limited campaigns, announced in budgets. Past examples: Budget 2022 (1 Nov 2021 to 30 Apr 2022) gave 15% for full settlement and 10% for salary deduction or direct debit; Budget 2024 (14 Oct 2023 to 31 Mar 2024) gave 10% for full settlement and 15% for scheduled salary deduction or direct debit [S46]. **Budget 2027 (9 Oct 2026, proposal):** 10% discount from 2027 for borrowers with no arrears who pay regularly; deferment in 2027 for borrowers earning up to RM2,500 a month; a RM50 minimum for those earning RM2,500 to RM3,000; tax deductions for employers who repay for staff from 1 Jan 2027 to 31 Dec 2028 [S46]. Confidence: Medium (secondary reports; not yet on ptptn.gov.my in our search).

**Travel ban history.** PTPTN put about 600,000 defaulters on the Immigration travel blacklist from 2015; about 430,000 names were cleared in June 2018 and the ban dropped [S47]. Budget 2026 (October 2025) announced its return for defaulters who can pay, reportedly those earning over RM6,000 a month with arrears over 5 years, and borrowers working abroad. In February 2026 the deputy minister said B40, M40 and borrowers without income are excluded [S47]. Whether it's in force on 7 December 2026 **wasn't confirmed**. Confidence: Medium for history; Low for current status.

**Credit reports.** In 2018 PTPTN said clearing the travel blacklist didn't remove defaulters' records from CCRIS [S47]. Whether PTPTN reports to CCRIS today wasn't confirmed (it appears in BNM's credit bureau pages, but ambiguously) [S64]. Confidence: Low.

---

## 9. Microcredit and microfinancing

These are mainly **business** financing for micro-entrepreneurs, not personal loans, but the person repays them personally, so they're commitments.

| Provider | Model | Rate and repayment | Source | Confidence |
|---|---|---|---|---|
| TEKUN Nasional (government agency) | Individual financing; some schemes group-guaranteed | Commonly **4% a year** profit; up to RM100,000 and 10 years (as reported); Mobilepreneur 4.0: 4% a year, 1 to 3 years, RM1,000 to RM10,000. Some schemes add a 2% management charge for 6 months. Monthly collection (2018 Hansard), weekly in group schemes such as TEKUN PLUS | [S49, secondary] | Medium |
| Amanah Ikhtiar Malaysia (AIM) | **Group lending:** groups of 5 of the same sex, not close relatives; 2 to 12 groups form a centre that meets weekly for about an hour; members guarantee each other's repayment. For low-income households (under RM3,855 a month, as published) | **Weekly** repayment over 12 to 100 weeks depending on scheme (for example i-Mesra RM1,000 to RM10,000). The charge rate wasn't found on AIM's site; the 2026 PADURI Madani scheme is reported at **10% a year**, up to 3 years, RM3,000 to RM30,000 | [S50, S51] | Medium (structure); Low (rate) |
| BSN micro financing | Unsecured Tawarruq | Micro-i: **flat rate**, profit on the original amount; PDS illustration RM100,000 over 7 years at 4.00% flat = **7.30% effective**. Microplus-i: reducing balance, rebate on early settlement | [S52] | High (PDS) |
| BNM Skim Pembiayaan Mikro (through participating banks) | Business financing without collateral | Up to **RM100,000** since Nov 2024 (was RM50,000); lenders set their own rates | [S53] | High |
| Agrobank | Agricultural micro financing | Not researched | none | n/a |

The brief's "BSN MyKredit" wasn't found as a current product name.

---

## 10. Cooperatives and salary deductions

### 10.1 Cooperative personal financing

* Credit cooperatives lend to members (personal, consumer, micro, factoring and hire-purchase financing, conventional or Shariah). SKM regulates them under the Cooperative Societies Act 1993. SKM issued **Surat Pekeliling Bil. 1 Tahun 2026** on regulating cooperative credit activities, effective 1 January 2026, noting high demand from cooperatives serving civil servants [S54]. Its rate, tenure and DSR provisions weren't seen. Confidence: Medium.
* BNM's 2013 measures (10-year personal financing cap, no pre-approved financing) were **extended to credit cooperatives regulated by SKM**, and to MBSB and AEON Credit [S55]. Confidence: High.
* Cooperative loans to civil servants are usually repaid by **salary deduction through ANGKASA's system (Biro Angkasa, e-SPGA)**, which handles deductions for over 800,000 civil servants [S57, S58]. Confidence: Medium.

### 10.2 The civil-servant deduction cap (60%)

| Fact | Detail | Status | Source | Confidence |
|---|---|---|---|---|
| Cap | Total salary deductions, including vehicle-loan instalments, may not exceed **60% of basic salary plus allowances**; net pay should be **at least 40%** of monthly emoluments | Admin rule: JPA Surat Edaran of 25 Dec 2005, based on reg. 12 of the Public Officers (Conduct and Discipline) Regulations 1993 | [S56] | High |
| Also | Monthly instalment for a single loan at most one third of basic salary (same letter) | Admin rule | [S56] | Medium |
| Enforcement | JANM processes only deductions below 60%; heads of department must not approve deductions that leave less than 40% net (JPA letter of 24 Jan 2017). Formula: total deductions ÷ (basic salary + fixed allowances) × 100 | Admin rule | [S57] | High |
| ANGKASA | Pekeliling Bil. 01/2026 on applying the 60% cap in e-SPGA; contents not seen | Admin rule | [S58] | Low |

This is a rule about how much can be **deducted** from pay, not a lending rule, and it includes non-debt deductions. It's also not a "Pekeliling Perbendaharaan" as the brief suggested; the source found is a JPA letter.

### 10.3 Private-sector employees: Employment Act 1955 s.24

* An employer may deduct from wages only as the Act allows (s.24) [S59]. Since 1 January 2023 the deduction rules apply to **all employees**, not just those under a wage threshold [secondary, law firm].
* **s.24(8):** "The total of any amounts deducted under this section from the wages of an employee in respect of any one month shall not exceed **fifty per centum** of the wages earned by the employee during that month" [S59]. Confidence: High (text read in extracts of the JTKSM copy).
* Secondary sources say a housing-loan deduction can take the limit to 75%. The statutory wording of that exception wasn't seen. Confidence: Low.
* s.24 allows deductions "authorised by any other written law", which is how PTPTN's s.29 deduction was argued in 2018 [S48].

---

## 11. Cross-cutting rules

### 11.1 Debt service ratio (DSR)

| Fact | Detail | Status | Source | Confidence |
|---|---|---|---|---|
| Definition | Monthly debt repayments ÷ monthly **net income**, where net income = gross income less tax and statutory deductions. "In Malaysia, DSRs are computed using net income." | BNM analysis | [S61] | High |
| Lender duty | Lenders must assess affordability on a **prudent DSR**, with income after tax and EPF, counting all debt obligations | BNM policy (responsible financing, 2012; reissued 2013; Responsible Financing PD reissued 30 Sep 2025) | [S24, S31] | High (rule); Medium (2025 reissue) |
| A single BNM cap? | **None found.** BNM said in 2018 that banks set their own DSR limits, considering income, existing debts and buffers for essential spending | BNM statement | [S63] | Medium (secondary report of BNM) |
| From 1 Jan 2027 | Personal financing must also leave the borrower enough for essential living expenses after the new loan | BNM policy | [S31] | Medium |
| The "60%" | BNM's analysis treats DSR above 60% as highly leveraged; after 2012 lenders were "observed to adopt a DSR limit of 60% or lower" for borrowers earning under RM3,000 a month | BNM analysis and observation of lender practice, **not a rule** | [S61, S68] | Medium |
| Net disposable income (NDI) | Net income less loan repayments. BNM found borrowers with **NDI of RM1,000 or less** were more likely to fall into distress within 12 months; banks' minimum NDI levels vary | BNM analysis | [S61] | High |
| Medians | Median DSR on outstanding household loans **33%** (FSR 2H 2025); 41% for loans newly approved in 2024 | BNM / parliamentary reply | [S62, S68] | High |
| Rules of thumb | "Keep DSR under 30–40%" isn't a BNM or AKPK rule (advice-line report). PIDM does publish 30% to 40% as "advisable"; the owner decided on 2026-12-07 that it can be a benchmark if the copy keeps "advisable" as PIDM's word ([commitments-calculation.md §9, Q3](commitments-calculation.md#9-open-questions-for-the-owner)) | Public-body guidance | [S68] | Medium |

**Worked example:** net income RM4,000.00 a month; commitments: the housing loan above (RM1,819.40) and PTPTN (RM178.13) = RM1,997.53. DSR = 1,997.53 ÷ 4,000.00 = 0.49938 → **49.94%**. NDI = 4,000.00 − 1,997.53 = **RM2,002.47**.

Note: banks' own definition of "net income" varies (some include fixed allowances, some apply haircuts to variable income, some count credit-card minimums at 5% of the limit). This is lender practice and isn't published.

### 11.2 CCRIS and credit reports

| Fact | Detail | Source | Confidence |
|---|---|---|---|
| What CCRIS is | BNM's database of borrowers' credit facilities and repayment history from participating institutions: licensed banks, Islamic and investment banks, DFIs, certain insurers, payment instrument issuers, building societies, credit leasing companies and government agencies | [S64] | High |
| Window | Shows outstanding accounts, pending and approved applications, and the **last 12 months** of repayment | [S64] | High |
| After settling arrears | The account shows as regularised from the current month, but missed instalments stay visible for the 12-month window | [S64] | High |
| Not a blacklist | "does not provide any opinion/rating and it does not blacklist any borrower" | [S64] | High |
| Free access | eCCRIS (eccris.bnm.gov.my), no limit on requests | [S64] | High |
| Not reported | Current accounts (but an overdraft is) | [S64] | High |
| Private credit bureaus | Registered under the Credit Reporting Agencies Act 2010 (Act 710, in force 15 Jan 2014). 10 registered for 15 Sep 2026 to 14 Sep 2027: CTOS Data Systems, Experian Information Services (Malaysia), Credit Bureau Malaysia, Dun & Bradstreet Malaysia, FIS Data Reference, Omesti BI, CTOS Basis, MARC Data, Mydata Infomatica, One Future Solutions | [S65] | High |
| AKPK status | Joining AKPK's debt management programme is notified to lenders and placed in CCRIS | [S66] | Medium |

Cooperatives' reporting to CCRIS, and whether non-bank BNPL reports to CCRIS or only to private bureaus, weren't confirmed.

### 11.3 AKPK

Agensi Kaunseling dan Pengurusan Kredit (AKPK), set up by BNM, offers free counselling and the **Debt Management Programme (DMP)** [S66]:

* For people who aren't bankrupt or at an advanced stage of legal action, with enough net disposable income after expenses, and total debt up to **RM5 million** (older pages say RM2 million).
* AKPK negotiates with participating lenders to restructure debts into one affordable monthly payment made to AKPK. Housing loans can be included with any lender; PTPTN only alongside other participating loans.
* Free. Credit cards and overdrafts are cancelled. Missing an instalment ends the DMP, and it's normally a one-time chance.
* AKPK also runs the Small Debt Resolution Scheme (SDRS) and, from 2027, the financial education module for large personal loans (§5.1).

Confidence: Medium (AKPK pages via search extracts).

### 11.4 Financial ombudsman

The Ombudsman for Financial Services (OFS) merged with SIDREC into the **Financial Markets Ombudsman Service (FMOS)** on 1 January 2025, overseen by BNM and the SC. It handles disputes free of charge for consumers as an alternative to court [S67]. The OFS limit was RM250,000 (lower for unauthorised-transaction disputes); new FMOS limits were announced as under review in December 2024, but current figures **weren't found**. Confidence: High for the merger; Low for limits.

---

## 12. Implications for Petawang's Commitments section

### 12.1 What a person could enter (per commitment)

All entered data stays on the device (ADR-0002).

| Field | Why | Needed for |
|---|---|---|
| Type (housing, hire purchase, personal, credit card, BNPL, PTPTN, cooperative, microcredit, other) | Picks the rules and the education text | All |
| Monthly instalment (sen) | Core of DSR | DSR, NDI |
| Outstanding balance (sen) | Shows what's owed | Optional |
| Rate and its basis (flat, reducing, EIR; fixed or variable) | Explains cost; converts flat to EIR | Flat→EIR conversion |
| Original amount, tenure and start month | Computes instalment, schedule, months left | Schedules |
| Paid by salary deduction? | Deduction ceilings (§10) | Deduction headroom |
| Credit card: balance and limit | Minimum payment; payoff illustration | Card |

Lender names should not be asked for: they add nothing to the arithmetic and would pull towards product comparison.

### 12.2 What can be computed deterministically

* **DSR** = sum of instalments ÷ take-home from the Salary breakdown, and **NDI** = take-home − instalments. Take-home is already EPF, SOCSO, EIS and PCB off gross, which matches BNM's "net income" method [S61]. Zakat through payroll is a policy choice the owner needs to make (Q4).
* **Instalment from amount, rate and tenure** (annuity formula) for reducing-balance loans, and **flat-rate instalments** for old hire purchase, flat personal loans and PTPTN.
* **Flat rate → EIR** (solving the annuity equation), to show the true cost.
* **Rule of 78 rebate** and net settlement amount for pre-June-2026 hire purchase.
* **Credit card minimum payment** (5% or RM50) and a **payoff illustration** at the tier cap (BNM already requires issuers to show one).
* **Salary-deduction share** against the EA 50% cap (private sector) and the 60% civil-service cap. These are legal or administrative limits, not health benchmarks.
* **PTPTN ujrah and instalment** from PTPTN's formula.

All money in sen, integers, and formatted with `formatRinggit` (CLAUDE.md). Rounding of the last instalment differs by lender, so instalments computed by Petawang should be labelled as estimates.

### 12.3 What can't be computed

* Whether a lender would approve a loan, or the lender's own DSR or NDI limits (not published).
* Future rates on variable loans (depend on the OPR).
* Exact daily-rest interest without payment dates; fees and lock-in charges (in each PDS).
* What CCRIS or a private bureau shows about the person.
* Goodwill-discount amounts (no published formula).

### 12.4 Where the advice line is (ADR-0001)

* **Fine:** "Your instalments are 49.94% of your take-home." "BNM's analysis treats a DSR above 60% as highly leveraged (FSR, date)." "A 3% flat rate over 9 years costs about the same as 5.5% a year on the reducing balance (BNM)." "Under the Employment Act 1955, deductions can't exceed 50% of wages." Explaining what AKPK and FMOS are.
* **Over the line:** which debt to pay first; whether to refinance, consolidate, settle early or join AKPK; "you can afford another loan"; naming or ranking lenders or cards; "you will (or won't) be approved".
* **Benchmarks:** only BNM's published figures can be signals: the 60% DSR high-leverage marker and the RM1,000 NDI finding (both BNM analysis, with source and date). PIDM's 30% to 40% "advisable" range is also a benchmark (owner decision 2026-12-07; copy rule in [commitments-calculation.md §9, Q3](commitments-calculation.md#9-open-questions-for-the-owner)). Other 30–40% "rules", lender DSR limits and the 60% "observed lender practice" can be mentioned as practice but must not drive a signal (CLAUDE.md).
* **Not law yet:** Budget 2027 PTPTN and stamp-duty measures can be shown as information, labelled as proposals. The 1 January 2027 BNM personal-financing rules are issued policy with a fixed date; they can be described with that date.

---

## 13. Open questions for the owner

1. **Primary-source check.** BNM, AGC, NST and Bernama couldn't be fetched in this session. Before any cap or formula is coded, should someone open the key PDFs by hand ([S1], [S9], [S31], [S36], the HP Regulations 2026 and Act 265 s.24)? This is like manual action M7 for the AGC listings.
2. **Scope for v1 of Commitments.** All nine types, or start with the common ones (housing, hire purchase, personal, credit card, PTPTN, BNPL)?
3. **Detail level.** Ask only for monthly instalments (simple; enough for DSR), or also amount, rate and tenure (enables flat→EIR, schedules and early-settlement explanations)?
4. **DSR denominator.** Use take-home from the Salary breakdown? With or without zakat through payroll? BNM's definition is income after tax and statutory deductions; zakat isn't mentioned.
5. **NDI as a measure.** Show net disposable income with BNM's RM1,000 finding as a benchmark? It's BNM analysis of distress risk, not a rule.
6. **Deduction caps.** Show salary-deduction share against the EA 50% and civil-service 60% caps? They're rules, not benchmarks; a "concern side" may not fit.
7. **Civil servants.** Model civil servants (60% cap, LPPSA, ANGKASA) now or later? The Salary breakdown doesn't cover government pay yet.
8. **Credit cards.** Treat the card commitment as the minimum payment (what's due) or the full balance? Lenders' practice for DSR varies.
9. **BNPL prompt.** Ask explicitly about BNPL (the advice-line report recommends it), given it may not appear in CCRIS?
10. **Old vs new hire purchase.** Ask the agreement date to pick Rule of 78 (before 1 June 2026, or later with a lender still in transition to 31 March 2027) vs reducing balance?

---

## 14. Proposed glossary terms (for CONTEXT.md; not added)

**Commitment** (exists): A regular repayment the user owes, such as a loan or an instalment plan. *Suggested addition:* "including PTPTN, card minimum payments and BNPL plans."

**Instalment**:
The fixed amount due each period on a commitment, usually monthly, covering interest or profit and part of what was borrowed.
_Avoid_: payment, bill, EMI

**Tenure**:
The agreed length of a commitment, from first to last instalment.
_Avoid_: term, loan period, duration

**Flat rate**:
A rate charged on the original amount for the whole tenure, so the interest doesn't fall as the balance is repaid.
_Avoid_: simple interest, add-on rate

**Reducing balance**:
A way of charging interest or profit only on what is still owed, so each instalment pays less interest and more principal over time.
_Avoid_: diminishing balance, amortising rate

**Effective rate**:
The yearly rate on the reducing balance that matches a commitment's real cost; for Islamic financing, the effective profit rate. Called EIR in the Hire-Purchase Act.
_Avoid_: APR, true rate, real rate

**Reference rate**:
The published rate a variable commitment moves with: the Standardised Base Rate (SBR) for loans since 1 August 2022, or the older Base Rate (BR) or Base Lending Rate (BLR).
_Avoid_: base rate (alone), benchmark rate

**Ceiling profit rate**:
The highest profit rate an Islamic variable-rate financing can charge, used to fix the sale price at the start.
_Avoid_: cap rate, maximum rate

**Rule of 78**:
The old formula for the rebate of unearned charges when a flat-rate commitment is settled early. It front-loads interest, so early settlement saves less than on a reducing balance.
_Avoid_: sum of digits

**Debt service ratio (DSR)**:
Monthly instalments as a share of take-home, the net-income basis BNM requires lenders to use.
_Avoid_: debt ratio, debt-to-income, DTI

**Net disposable income (NDI)**:
Take-home less monthly instalments: what's left for living costs.
_Avoid_: disposable income, leftover, free cash

**Salary deduction**:
An instalment taken by the employer from pay before it reaches the person (potongan gaji), such as through ANGKASA or for PTPTN.
_Avoid_: auto-debit, payroll deduction (for statutory items)

**Credit report**:
The record of a person's borrowings and repayments kept by BNM (CCRIS) or a registered credit reporting agency. It isn't a blacklist.
_Avoid_: blacklist, credit score (unless a bureau's score is meant)

---

## 15. Sources

All checked 2026-12-07 (through search-engine extracts unless marked). "Primary" means the body that owns the rule; "secondary" means news or a law-firm summary.

**Hire purchase**

* S1. BNM, *Adoption of the effective interest rate (EIR) and the reducing balance method* (Hire-Purchase consumer guide, 2026). Primary. <https://www.bnm.gov.my/documents/20124/40668/HP+Consumer+Guide_EN_2026.pdf> (also <https://www.bnm.gov.my/media/pqxcntct/hp-consumer-guide_en_2026.pdf>)
* S2. BNM, *Consumer Guide: Five Key Highlights of the Hire-Purchase (Amendment) Act 2026* (2026). Primary. <https://www.bnm.gov.my/-/consumerguide-hpa2026>
* S3. Skrine, *Hire-Purchase (Term Charges) Regulations 2026 to take effect from 1 June 2026* (Apr 2026). Secondary (law firm). <https://www.skrine.com/insights/alerts/april-2026/hire-purchase-terms-charges-regulations-2026-to-ta>
* S4. Bernama, KPDN statement on the Act and P.U.(A) 171/2026 (May 2026). Secondary. <https://www.bernama.com/en/news.php?id=2563220>
* S5. The Star, *11 financial firms offer hire purchase financing under amended law* (1 Jun 2026). Secondary. <https://www.thestar.com.my/news/nation/2026/06/01/11-financial-firms-offer-hire-purchase-financing-under-amended-law>
* S6. Association of Banks in Malaysia (ABM), AIBIM and ADFIM, press releases on goodwill discounts (2 Dec 2025 and Mar 2026). Primary (industry). <https://www.abm.org.my/press-releases/banks-announce-goodwill-discounts-for-early-settlement-of-existing-hire-purchase-agreements-to-commence-upon-the-effective-date-of-the-hire-purchase-amendment-act/> and <https://www.abm.org.my/press-releases/banks-in-malaysia-introduce-changes-to-hire-purchase-financing-with-early-settlement-discounts/>
* S7. RHB, *Goodwill Discount for Early Settlement of Existing Fixed Rate HP* FAQ (17 Mar 2026). Lender. <https://www.rhbgroup.com/-/media/Files/others/highlights/announcements/H20260317-2.pdf>
* S8. Hire-Purchase (Amendment) Bill 2025, D.R. 29/2025 (copy on CLJ). Primary text, third-party host. <https://www.cljlaw.com/files/bills/pdf/2025/MY_FS_BIL_2025_29.pdf>

**Reference rates and housing**

* S9. BNM, *Policy Document: Reference Rate Framework* (27 Mar 2026, effective 1 Jul 2026). Primary. <https://www.bnm.gov.my/documents/20124/938039/pd-rrf-mar2026.pdf>
* S10. BNM, *Revised Reference Rate Framework* (2021, effective 1 Aug 2022). Primary. <https://www.bnm.gov.my/-/pd-revised-reference-rate>
* S11. BNM, *Consumer Guide on the Revised Reference Rate Framework*. Primary. <https://www.bnm.gov.my/media/y4yjuzov/consumer-guide_rrf_en.pdf>
* S12. BNM, *New Reference Rate Framework* (2014, effective 2 Jan 2015). Primary. <https://www.bnm.gov.my/-/new-reference-rate-framework>
* S13. RinggitPlus, *OPR holds at 2.75% for the eighth straight meeting* (Nov 2026), reporting BNM's 5 Nov 2026 decision. Secondary. <https://ringgitplus.com/en/blog/personal-finance-news/opr-holds-at-2-75-for-the-eighth-straight-meeting.html>; BNM OPR decisions page (primary, not fetched): <https://www.bnm.gov.my/monetary-stability/opr-decisions>
* S14. Alliance Bank, *Conventional Mortgage Housing Loan PDS* (May 2023). Lender, illustrative only. <https://www.alliancebank.com.my/Alliance/media/Documents/Financing/Conventional-Mortgage-Housing-Loan-PDS.pdf>
* S15. RHB, housing loan PDS (FHM-1). Lender, illustrative only. <https://rhbgroup.com/-/media/Assets/Corporate-Website/Document/Disclosure-Sheet/FHM-1.pdf>
* S16. Bank Islam, *PDS Home Financing (Wahdah), SBR*. Lender, illustrative only. <https://www.bankislam.com/wp-content/uploads/PDS-HFAWahdah-SBR-1.pdf>
* S17. Bank Muamalat, *PDS Property Financing-i Tawarruq* (Dec 2025). Lender, illustrative only. <https://www.muamalat.com.my/wp-content/uploads/2025/12/PDS-Property-Financing-i-Tawarruq-ENG.pdf>
* S18. UOB, *PDS Home Financing-i* (Jul 2025). Lender, illustrative only. <https://www.uob.com.my/web-resources/islamic/pdf/forms/pds-home-financing-i-jul-2025-eng.pdf>
* S19. BNM, *Guidelines on Ibra' (Rebate) for Sale-Based Financing* (2011). Primary. <https://www.bnm.gov.my/-/newly-published-guidelines-on-ibra-rebate-for-sale-based-financing>
* S20. BNM, *Shariah Resolutions in Islamic Finance*, 2nd edition (ta'widh, gharamah, ibra'). Primary. <https://www.bnm.gov.my/documents/20124/9198675/shariah_resolutions_2nd_edition_EN.pdf>
* S21. BNM, *Guidelines on Late Payment Charges for Islamic Banking Institutions* (effective 1 Jan 2012; copy on a third-party site). Primary text, third-party host. <https://islamicbankers.me/wp-content/uploads/2013/12/guidelines-on-late-payment-charges-for-islamic-banking-institutions.pdf>
* S22. BNM, *Measures to Further Promote a Sound and Sustainable Household Sector* (5 Jul 2013). Primary. <https://www.bnm.gov.my/-/measures-to-further-promote-a-sound-and-sustainable-household-sector>
* S23. BNM, *Measures in Promoting a Stable and Sustainable Property Market…* (Nov 2010). Primary. <https://www.bnm.gov.my/-/measures-in-promoting-a-stable-and-sustainable-property-market-and-sound-financial-and-debt-management-of-households>
* S24. BNM, *Measures to Promote Responsible Financing Practices* (Nov 2011). Primary. <https://www.bnm.gov.my/-/measures-to-promote-responsible-financing-practices>
* S25. Skrine, *Five Stamp Duty Exemption Orders Extended* (Jan 2026). Secondary (law firm). <https://www.skrine.com/insights/alerts/january-2026-1/five-stamp-duty-exemption-orders-extended>
* S26. PwC, *2026/2027 Malaysian Tax Booklet: Stamp duty*; Malay Mail, *Budget 2027: stamp duty exemption proposed for first homes up to RM500,000* (9 Oct 2026). Secondary. <https://www.pwc.com/my/en/publications/mtb/stamp-duty.html>; <https://www.malaymail.com/news/malaysia/2026/10/09/budget-2027-stamp-duty-exemption-proposed-for-first-homes-up-to-rm500000/238432>
* S27. MyGOV (malaysia.gov.my), *Pembiayaan Perumahan Sektor Awam* (LPPSA). Primary (government portal). <https://www.malaysia.gov.my/my/topics/pembiayaan-perumahan-sektor-awam>
* S28. Bernama, LPPSA to raise limit to RM1 million (Nov 2025); RTM on Skim Muda. Secondary. <https://www.bernama.com/bm/news.php?id=2491295>; <https://berita.rtm.gov.my/?p=196352>
* S29. Maybank Islamic, *AITAB vehicle financing*. Lender, illustrative only. <https://www.maybank.com/islamic/en/financing/vehicle/aitab.page>
* S30. UiTM, *Before they take it back: what hirers need to know about repossession* (bulletin). Secondary (academic). <https://ir.uitm.edu.my/id/eprint/139799/>

**Personal financing, disclosure, moneylending**

* S31. BNM, *Policy Document on Personal Financing* (BNM/RH/PD 028-130, 30 Sep 2025; paras 10.3–10.13 and 10.17–10.18 effective 1 Jan 2027). Primary. <https://www.bnm.gov.my/documents/20124/938039/pd-pf-sep25.pdf>; news page <https://www.bnm.gov.my/news-publications/all-news/policy-document-on-personal-financing/>
* S32. BNM, *Product Transparency and Disclosure* policy document (3 Dec 2024) and exposure draft (29 Feb 2024). Primary. <https://www.bnm.gov.my/documents/20124/938039/ED-Product-Transparency-Disclosure-Feb24.pdf>
* S33. KPKT, moneylending pages and FAQ (about 2021–2024). Primary. <https://www.kpkt.gov.my/index.php/pages/view/585>
* S34. The Vibes / Bernama, *Licensed moneylenders charging excessive interest face fines and jail, warns ministry* (Nov 2025, reporting a KPKT parliamentary answer). Secondary. <https://www.thevibes.com/articles/news/115088/licensed-moneylenders-charging-excessive-interest-face-fines-and-jail-warns-ministry>
* S35. NCCC, *Be aware of your rights under Pawnbrokers Act 1972*; Borneo Post. Secondary. <https://www.nccc.org.my/v2/index.php/home/1786-be-aware-of-your-rights-under-pawnbrokers-act-1972?format=pdf>

**Cards and BNPL**

* S36. BNM, *Credit Card and Credit Card-i* policy document (19 Dec 2025). Primary. <https://www.bnm.gov.my/media/xubakqwd/credit_card_and_credit_card-i_pd.pdf>
* S37. BNM, *Charge Card and Charge Card-i* policy document. Primary. <https://www.bnm.gov.my/documents/20124/938039/charge_card_and_charge_card-i_PD.pdf>
* S38. BNM, *New Eligibility Criteria for Credit Cards* (Mar 2011). Primary. <https://www.bnm.gov.my/-/new-eligibility-criteria-for-credit-cards>
* S39. MOF, *Penguatkuasaan Akta Kredit Pengguna 2025 dan Penubuhan Suruhanjaya Kredit Pengguna* (media statement, 2026). Primary. <https://mof.gov.my/portal/ms/berita/siaran-media/penguatkuasaan-akta-kredit-pengguna-2025-dan-penubuhan-suruhanjaya-kredit-pengguna>
* S40. The Star, *SKP issues standards to regulate BNPL, five other consumer credit activities* (5 Jun 2026); The Star, *New law a big step…* (2 Mar 2026). Secondary. <https://www.thestar.com.my/business/business-news/2026/06/05/skp-issues-standards-to-regulate-bnpl-five-other-consumer-credit-activities>
* S41. RTM, *Pengguna BNPL cecah 8 juta, SKP perketat kawal selia*; Berita Harian (Jul 2026); RinggitPlus on the transition. Secondary. <https://berita.rtm.gov.my/?p=663098>
* S42. MOF press citation, *Bank Negara teams up with MOF, SC to regulate BNPL schemes*; Chambers, *One law to rule them all* (on the CCB passing 21 Jul 2025). Secondary. <https://www.mof.gov.my/portal/en/news/press-citations/bank-negara-teams-up-with-mof-sc-to-regulate-bnpl-schemes>; <https://chambers.com/articles/one-law-to-rule-them-all-inside-malaysia-s-consumer-credit-shake-up>

**PTPTN**

* S43. PTPTN, *Bayaran Balik*. Primary. <https://www.ptptn.gov.my/bayaran-balik/>
* S44. PTPTN, *Perkara Yang Wajib Anda Tahu Tentang Bayaran Balik Pinjaman PTPTN*. Primary. <https://www.ptptn.gov.my/perkara-yang-wajib-anda-tahu-tentang-bayaran-balik-pinjaman-ptptn/>
* S45. PTPTN, *Borang Permohonan Pertukaran Ujrah* (with worked example; about 2021). Primary. <https://www.ptptn.gov.my/wp-content/uploads/2021/12/BORANG-PERMOHONAN-PERTUKARAN-UJRAH_PIN.-13.pdf>
* S46. Bernama, Malaysiakini, BH, Sinar Harian: PTPTN discounts (2021, 2023) and Budget 2027 measures (9–10 Oct 2026). Secondary. <https://bernama.com/bm/news.php?id=2618563>; <https://www.malaysiakini.com/news/886687-bajet-2027-peminjam-ptptn-bergaji-rm2500-ke-bawah-boleh-tangguh-bayaran>
* S47. The Star (Mar 2025), Malaysiakini (2018, Oct 2025), Sinar Harian (Feb 2026): PTPTN travel ban. Secondary. <https://www.thestar.com.my/news/nation/2025/03/11/travel-ban-for-ptptn-defaulters-may-be-reinstated>; <https://www.malaysiakini.com/news/757864>; <https://www.sinarharian.com.my/article/767413/berita/nasional/video-sekatan-ke-luar-negara-hanya-kepada-peminjam-ptptn-berpendapatan-tinggi-yang-culas---adam-adli>
* S48. Malay Mail and FMT (Dec 2018) on PTPTN Act s.29 salary deductions. Secondary. <https://www.freemalaysiatoday.com/category/nation/2018/12/06/kula-yes-ptptn-can-deduct-your-salaries>

**Microcredit**

* S49. TEKUN Nasional, *FAQ TM 4.0* and *Brochure PLUS* (2021–2025); Hansard DR 28 Nov 2018. Primary. <https://www.tekun.gov.my/wp-content/uploads/2021/05/FAQ-TM-4.0.pdf>; <https://www.tekun.gov.my/wp-content/uploads/2025/04/Brochure-PLUS.pdf>
* S50. AIM, *Skim Pembiayaan Ikhtiar (SPI)*. Primary (page several years old). <https://www.aim.gov.my/skim-pembiayaan-ikhtiar/>
* S51. Malay Mail, *PM launches PADURI Madani scheme…* (16 May 2026). Secondary. <https://www.malaymail.com/news/malaysia/2026/05/16/pm-launches-paduri-madani-scheme-to-empower-b40-women-entrepreneurs-with-loans-up-to-rm30000/220175>
* S52. BSN, *Micro-i (flat) PDS* (Nov 2025) and *Microplus-i PDS*. Lender (DFI), illustrative only. <https://www.bsn.com.my/cms/upload/pdf/business/micro-i_flat_pds_bm.pdf>
* S53. BNM, *Microfinance* page and *BNM's initiatives under Belanjawan 2025*. Primary. <https://www.bnm.gov.my/our-roles/financial-inclusion/sme-financing/microfinance/>; <https://www.bnm.gov.my/-/budget2025>

**Cooperatives and salary deductions**

* S54. SKM, *Surat Pekeliling Bil. 1 Tahun 2026: Pengawalseliaan Aktiviti Kredit Koperasi* (1 Jan 2026). Primary. <https://www.skm.gov.my/images/01-utama/perundangan/pekeliling-skm/SURAT-PEKELILING-PENGAWALSELIAAN-AKTIVITI-KREDIT-KOPERASI.pdf>
* S55. BNM, *Financial Stability and Payment Systems Report 2013*. Primary. <https://www.bnm.gov.my/documents/20124/856380/fs2013_book.pdf>
* S56. JPA, *Surat Edaran JPA(S)TT.7082 Jld 6(35)* (25 Dec 2005). Primary. <https://docs.jpa.gov.my/docs/pelbagai/Surat_Edaran_Prinsip_Perkhidmatan/se28122005.pdf>
* S57. JANM (ANM), *Soalan Lazim: Mengekalkan Pendapatan Bersih Penjawat Awam* (Pindaan 1/17). Primary. <https://www.anm.gov.my/images/dokumen/soalan-lazim/Potongan-Gaji-60-peratus.pdf>
* S58. ANGKASA, *Pekeliling Bil. 01/2026: Pelaksanaan dan Peraturan Had Maksimum Potongan Gaji 60%, e-SPGA*. Primary (contents not seen). <https://angkasa.coop/pekeliling/bil-01-2026-pelaksanaan-dan-peraturan-had-maksimum-potongan-gaji-60-sistem-potongan-gaji-angkasa-e-spga/>
* S59. Employment Act 1955 (Act 265), s.24, copy on the Department of Labour (JTKSM) site (Nov 2023). Primary text, not an authoritative reprint. <https://jtksm.mohr.gov.my/sites/default/files/2023-11/Akta%20Kerja%201955%20(Akta%20265).pdf>

**DSR, credit reporting, AKPK, ombudsman**

* S61. BNM, *Financial Stability Review 1H 2024*, Box: *Looking Beyond DSR to Assess Households' Debt-Servicing Capacity*. Primary. <https://www.bnm.gov.my/documents/20124/15829666/fsr24h1_en_box1.pdf>
* S62. BNM, *Financial Stability Review 2H 2025*, Chapter 1b. Primary. <https://www.bnm.gov.my/media/v1qlldek/fsr2025h2_en_ch1b.pdf>
* S63. NST, *Banks have flexibility to decide on borrower's debt service ratio: Bank Negara* (Jun 2018). Secondary. <https://www.nst.com.my/amp/business/2018/06/381711/banks-have-flexibility-decide-borrowers-debt-service-ratio-bank-negara>
* S64. BNM, *CCRIS Report* and *FAQ on CCRIS*; eCCRIS FAQ. Primary. <https://www.bnm.gov.my/ccris>; <https://www.bnm.gov.my/faq/ccris>; <https://www.bnm.gov.my/documents/20124/6190098/eCCRIS_FAQ_en.pdf>
* S65. MOF, *10 credit reporting agencies renew registration for 2026/2027* (Sep 2026) and Registrar Office page. Primary. <https://mof.gov.my/portal/en/news/press-citations/10-credit-reporting-agencies-renew-registration-for-2026-2027-mof>; <https://mof.gov.my/portal/en/profile/divisions/registrar-office-of-credit-reporting-agencies>
* S66. AKPK, *Debt Management Programme (DMP)*, application process and FAQ. Primary. <https://www.akpk.org.my/my/content/198-debt-management-programme-dmp>; <https://www.akpk.org.my/content/199-dmp-debt-management-programme-application-process>
* S67. SC media release, *Financial Markets Ombudsman Service* (Jan 2025); BNM, *Operationalisation of Financial Ombudsman Scheme*; MOF press citation (Dec 2024). Primary. <https://www.sc.com.my/resources/media/media-release/financial-markets-ombudsman-service-a-centralised-dispute-resolution-centre-for-financial-consumers-and-investors>; <https://www.bnm.gov.my/-/operationalisation-of-financial-ombudsman-scheme>
* S68. This repo, `docs/research/reports/Malaysia personal finance and advice line.md` (DSR benchmarks section; cites BNM FSR, PIDM and a parliamentary reply). Internal.
* S71. HSBC Amanah, *Standardised Base Rate notice* (Aug 2022). Lender. <https://www.hsbcamanah.com.my/content/dam/hsbc/hbms/documents/2022-aug-standardised-base-rate-notice.pdf>

(S60, S69 and S70 were merged into other entries; numbers kept so references stay stable.)

---

## 16. Research status

| Area | Status |
|---|---|
| Hire purchase 2026 amendment | Confirmed from BNM's guide and law-firm and news reports. Act A-number and the regulations' text not seen. |
| Credit card caps | Confirmed from BNM's 19 Dec 2025 PD (extracts). Paragraphs 27–28 content unknown. |
| Personal financing 2027 rules | Confirmed from BNM's PD and news page. DSR paragraphs' exact text not seen. |
| SBR and RRF 2026 | Confirmed (extracts). |
| BNPL / CCA 2025 | In force; SKP licensing in place. No late-fee cap found. |
| PTPTN | Ujrah mechanics confirmed from PTPTN; Budget 2027 measures and travel-ban status from news only. |
| Microcredit | Partial; rates dated or secondary. |
| Civil-service 60% cap | Confirmed from JPA and JANM. |
| EA s.24(8) 50% | Confirmed (text extract); 75% housing exception unconfirmed. |
| Late payment charges for conventional loans, stamp duty rate, Rule of 78 statutory section, moneylender interest method, FMOS limits, flexi definitions, Agrobank | Not verified. |
