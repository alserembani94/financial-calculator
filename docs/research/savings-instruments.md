# Savings and fund-type instruments for "What you own"

Researched 2026-12-11 for the future **What you own** section. Research only: nothing in the app has changed.

Scope: bank deposits, BSN, ASNB, Tabung Haji, unit trusts, PRS, SSPN, retail government sukuk, insurance cash value, and cooperative shares. EPF is in [epf.md](epf.md). Stocks, gold, crypto and property are in a separate note. Borrowing to invest (ASB financing) is a commitment: see [commitment-types.md §7a](commitment-types.md#7a-how-commitments-fit-with-the-other-sections-structure-agreed-in-discussion-2026-12-07).

Rules this note follows: types and classes only, no product names or rankings beyond the public scheme names needed to say what a thing is (ADR-0001). Every value is entered by the person and stays on the device (ADR-0002). Budget 2027 items are proposals, not law.

**Confidence marks:** **P** = primary page or Act seen. **PS** = primary source, seen only as a search snippet. **S** = secondary (news, bank or comparison site). **A** = our analysis.

**Limit of this session:** `bnm.gov.my` timed out all day and `ptptn.gov.my` returned HTTP 403, so nothing from BNM or PTPTN was opened directly. `asnb`, `lth`, `sc`, `ppa` and `hasil` were reachable only through search snippets. The Acts on `lom.agc.gov.my` were downloaded as PDFs, but the reprints there are old (see Open questions).

---

## 1. Bank accounts and fixed deposits

**What it is.** Money kept at a bank: a savings or current account you can take out any time, or a fixed (term) deposit locked for a set period at a rate agreed upfront.

| Point | Finding | Conf. |
|---|---|---|
| Regulator | BNM. Commercial banks are licensed under the FSA 2013, Islamic banks under the IFSA 2013, and all are PIDM members | P (PIDM FAQ) |
| Protection limit | "Your eligible deposits are protected up to RM250,000 per depositor per member bank." The limit "includes both the principal amount of a deposit and the interest/return." | P |
| Separate limits | Islamic and conventional deposits each get RM250,000 at the same bank. Joint accounts and trust accounts (if the beneficiaries are disclosed) are protected separately. Ringgit and foreign currency at the same bank are **not** separate | P |
| Protected | Savings, current, fixed deposits, foreign currency deposits, Islamic deposits, bank drafts and cheques drawn on a deposit account | P |
| Not protected | Unit trusts, stocks and shares, gold-related investment products or accounts, repurchase agreements, negotiable instruments of deposit, deposits not payable in Malaysia | P |
| Not members | "Development financial institutions and cooperative banks" are not PIDM members | P (PIDM "How we protect you") |
| Islamic investment accounts | Not capital-protected, so not a deposit (Mudharabah, Wakalah investment accounts). PIDM's FAQ doesn't name them | S (2017 BNM-related slides) |
| Islamic FD | Term deposit-i under Tawarruq (Commodity Murabahah) has a fixed profit rate and is PIDM-protected, per banks' disclosure sheets | S |
| Growth | FD: fixed rate known upfront, paid at maturity or periodically. Savings: variable rate set by the bank | A |
| Liquidity | Savings and current: any time. FD: locked to maturity; early uplift usually loses some or all interest (bank terms vary) | S |
| Tax | Interest on deposits with approved institutions (licensed banks, Islamic banks, DFIs, Tabung Haji) is exempt for resident individuals since 2008. Sources disagree on the paragraph of ITA Schedule 6 (likely para 33 as amended) | S (PwC tax summaries) |

**Values to read off a statement.** Savings or current: **balance** and statement date. FD: **amount placed**, **rate % a year**, **placement date**, **maturity date** (or tenure in months). Optional: conventional or Islamic, and which bank (only so the app can explain the per-bank PIDM limit; ADR-0002 keeps it on the device).

**Possible educational point (A).** If one person's deposits at one bank pass RM250,000 in total, the app could state PIDM's limit as a fact. It must not suggest moving money.

## 2. BSN, as a class (including Sijil Simpanan Premium)

**What it is.** Bank Simpanan Nasional is a government savings bank under its own Act. Sijil Simpanan Premium (SSP) is a prize-linked savings account: no interest, entry into prize draws instead.

| Point | Finding | Conf. |
|---|---|---|
| Law | Bank Simpanan Nasional Act 1974 (Act 146) | P |
| Protection | s.20: "The repayment of all moneys deposited in the Bank together with interest thereon is guaranteed by the Government". So a government guarantee, not PIDM. BSN is not on PIDM's member list | P (Act 146, reprint as at 1 Dec 2011; PIDM member list) |
| SSP definition | Act s.2: a "premium savings certificate" is a "numbered savings certificate ... on which no interest will be payable but which may or may not participate in periodical draws" | P |
| SSP terms | BSN's product sheet says SSP is "dijamin oleh Kerajaan Malaysia" and lets holders enter draws | PS |
| Conflict | One comparison site labels SSP "PIDM protected". That contradicts PIDM's member list. Treat it as wrong unless BSN says otherwise | S, A |
| Growth | SSP: nothing, unless a prize is won. Other BSN savings and term deposits: interest like a bank | A |

**Values.** **Balance** (SSP: total certificates held). For a BSN term deposit, the same as an FD.

## 3. ASNB unit trusts (fixed-price and variable-price)

**What it is.** Unit trust funds run by Amanah Saham Nasional Berhad (ASNB), part of PNB. Fixed-price funds keep each unit at RM1.00 and pay a yearly distribution. Variable-price funds move with the market.

| Point | Finding | Conf. |
|---|---|---|
| Regulator | Securities Commission (as unit trusts) | S |
| Fixed-price funds | Six: ASB, ASB 2, ASB 3 Didik, ASM, ASM 2 Wawasan, ASM 3, each at RM1.00 a unit | S (several) |
| Eligibility | ASB, ASB 2, ASB 3 Didik: Bumiputera, plus some named groups. ASM, ASM 2 Wawasan, ASM 3: all Malaysian citizens, with a non-Bumiputera quota often used up | S |
| Unit limits | Sources say RM300,000 (or 300,000 units) for ASB and ASB 2; others depend on units released. Not confirmed with ASNB | S, conflicting |
| Protection | **Not capital-guaranteed and not PIDM-protected.** Disclosure text quoted by a bank: "unit trust scheme is not protected by PIDM". The RM1.00 is a management objective, not a legal guarantee | S (prospectus text via a bank page) |
| How returns work | A yearly income distribution in sen per unit, split into dividend and bonus, declared once a year per fund, and credited as new units. It's worked out on the **average minimum monthly balance** over the financial year | PS (PNB press release via search), S |
| Year-ends | ASB: 31 December (announced around 19 December). ASB 2 and ASM: 31 March. Transactions pause a few days before the year-end | S |
| Variable-price funds | ASN-branded funds priced at daily NAV, so value = units × NAV | S |
| Liquidity | Fixed-price units can usually be sold any working day (subject to ASNB rules); ASB 3 Didik is meant for education | S, check |
| Shariah | Not checked fund by fund. Do not label any fund Islamic without ASNB's word | Open |
| Tax | Distributions treated as tax-exempt for individuals by common sources; no primary text found | S, open |

**Recent official figures (public body: ASNB/PNB, named, dated).**

| Fund | Financial year | Distribution | Conf. |
|---|---|---|---|
| ASB | to 31 Dec 2025 | 5.75 sen a unit (5.20 dividend + 0.55 bonus), announced 19 Dec 2025 | S (The Star, Malay Mail) |
| ASB 2 | to 31 Mar 2026 | 5.50 sen a unit | S |
| ASM | to 31 Mar 2026 | 5.00 sen a unit | S |

ASB's FY2026 figure is due about a week after today (likely around 19 December 2026).

**Values.** Fixed-price: **units held** (equals ringgit balance at RM1.00) and statement date. Optional **monthly amount** if the person adds each month. Variable-price: **units held** and **NAV per unit** with its date. If the units were bought with ASB financing, the instalment belongs in Commitments; the units are still an asset here.

## 4. Tabung Haji

**What it is.** Lembaga Tabung Haji takes savings from Muslims, mainly towards the hajj, invests them, and pays a yearly hibah.

| Point | Finding | Conf. |
|---|---|---|
| Law | Tabung Haji Act 1995 (Act 535) | P (reprint incorporating amendments up to 1 Jan 2006) |
| Protection | s.24 "Government's guarantee of payments": if withdrawals "cannot be met out of the Fund or the Reserve Fund it shall be charged on and payable out of the Consolidated Fund". Not a PIDM member | P |
| Hibah for 2025 | 3.50%, announced 18 March 2026, after zakat of 2.577% (RM95.3 million paid to state religious councils). 2024 was 3.25% | S (FMT, Sinar Daily, others) |
| How value grows | Declared yearly after the audit, credited to the account. Zakat on savings is paid by TH on the depositor's behalf before the rate | S |
| Liquidity | Withdrawals allowed, with rules for those registered for hajj. From September 2026 TH's "Seruan Istito'ah" plan uses a RM15,000 savings level for the hajj queue; existing registrants have until 31 Dec 2028 | S (news, Sept to Oct 2026) |
| Shariah | Shariah-based by design | A |
| Tax | Interest-type returns from TH are in the same exempt group as bank deposits for resident individuals | S |

**Values.** **Balance** and statement date. Optional **monthly amount**. Note for the build (A): zakat on TH savings is already paid by TH, so [zakat.md](zakat.md) should not count a TH balance twice if zakat on savings is ever shown.

## 5. Unit trust funds (SC and FIMM)

**What it is.** A pooled fund that buys shares, bonds, sukuk or money-market items; you own units whose price (NAV) moves daily.

| Point | Finding | Conf. |
|---|---|---|
| Regulator | Securities Commission; distributors are FIMM members | S |
| Protection | None. Not PIDM-protected (PIDM's own list) | P |
| Value | **Units held × NAV per unit**. Malaysia has used single pricing (buy and sell at NAV) since 1 July 2007 | S (FIMM-based study guide) |
| Statements | FIMM's standard requires confirmations to show NAV per unit, charges in % and ringgit, and the amount invested or redeemed | PS (FIMM IMS 6) |
| Sales charge | Up-front % on purchases, with a maximum per channel in the prospectus. Already spent, so not part of the value | PS, A |
| Distributions | Paid as cash or extra units; NAV drops by the amount paid out | A |
| Money market funds | A unit trust type holding short-term deposits and instruments. Still a unit trust, not a deposit, so no PIDM cover | P (PIDM list), A |
| Shariah | Islamic funds are approved by a Shariah adviser | S |
| Tax | Fund-level income is taxed in the fund (some exemptions); distributions to individuals usually carry no further tax. Not confirmed from a primary text | S, open |

**Values.** **Units held**, **NAV per unit**, **NAV date**. Shortcut: the statement's **market value** in ringgit. Optional **monthly amount** for a regular plan. Optional type (equity, bond or sukuk, mixed, money market) for grouping only.

## 6. Private Retirement Scheme (PRS)

**What it is.** A voluntary retirement fund, sold by approved providers and regulated by the Securities Commission. The Private Pension Administrator (PPA) keeps the central records.

| Point | Finding | Conf. |
|---|---|---|
| Split | Each contribution goes 70% to sub-account A (no withdrawal before the retirement age, 55) and 30% to sub-account B | S (provider FAQs and fund documents) |
| Early withdrawal | From sub-account B, once a calendar year per provider, after at least a year in the scheme. 8% tax penalty deducted by the provider. A PPA fee may apply | S |
| No penalty | Death, permanent departure, permanent total disablement, serious disease, mental disability, and withdrawals for healthcare or housing | S |
| Protection | None (unit trust-type funds) | A |
| Value | Units × NAV per fund, summed across A and B | A |
| Tax relief | Up to **RM3,000** a year, shared with deferred annuity premiums (TP1 C12), to **YA2030**. Budget 2026 didn't change it | P (in [pcb.md §4.4](pcb.md), from the Act and LHDN), S |
| Youth incentive | The old government youth incentive (RM500, later RM1,000) ended in 2018. In February 2026 PPA ran a "#ISaveInPRS Kickstart" campaign with a RM100 match for new members aged 30 and below; end date not found | S (The Star, 9 Feb 2026) |
| Shariah | Islamic PRS funds exist | S |

**Values.** **Total value** (or units and NAV per fund), split into **sub-account A** and **sub-account B** if shown. **Contributions this year** (for the RM3,000 relief, and PCB through TP1). Optional **monthly amount**.

## 7. SSPN (Simpan SSPN, PTPTN)

**What it is.** PTPTN's national education savings scheme (Skim Simpanan Pendidikan Nasional), now marketed as "Simpan SSPN", with a yearly dividend and a tax relief.

| Point | Finding | Conf. |
|---|---|---|
| Plans | **Simpan SSPN Prime**: flexible deposits, from about RM20, free takaful cover once savings reach RM1,000. **Simpan SSPN Plus**: a fixed monthly amount that includes takaful cover | S |
| Dividend | 2025: **4.10%**, announced by PTPTN on 6 May 2026 (RM505.68 million, 6.07 million accounts). 2024: 4.05% | S (RinggitPlus, FMT citing PTPTN) |
| Protection | Described as government-guaranteed by secondary sources. Legal basis not found | S, open |
| Shariah | Shariah-compliant (money market and sukuk investments, per PTPTN's 2026 statement) | S |
| Tax relief | Up to **RM8,000** a year on **net** deposits (deposits minus withdrawals in the year), TP1 C9, extended to **YA2027** | P (in [pcb.md §4.4](pcb.md)), S |
| Relief conditions | From YA2025: only one parent may claim, and withdrawals for further education don't reduce the net amount | S (Budget 2025 coverage) |
| Plus takaful | Part of the Plus monthly amount may count under the life insurance or takaful relief | S, check |
| Liquidity | Withdrawals allowed (net deposit rule above) | S |

**Values.** **Balance**, **deposits this year** and **withdrawals this year** (to work out net deposit for the relief). Optional **monthly amount** and plan (Prime or Plus).

## 8. Government bonds and sukuk for individuals

**What it is.** Lending to the government for a fixed period at a fixed profit rate.

| Point | Finding | Conf. |
|---|---|---|
| Sukuk Prihatin (2020) | MOF retail sukuk, target RM500 million, raised over RM666 million. 2 years from 22 Sep 2020, 2% a year paid quarterly, tax-exempt, minimum RM500. Not tradable. It has **matured** (Sept 2022; one source says 21 Sept, another 22 Sept) | S (MOF press release via search, SMBC terms) |
| MGS and GII | Auctions are for principal dealers only. Individuals can sometimes buy in the secondary market through some banks or platforms | S |
| Exchange-traded bonds and sukuk (Bursa) | Exists, but only one government-guaranteed issue (DanaInfra, RM300 million to retail) is reported, and guides call the segment largely dormant | S (The Edge) |
| Tax | ITA Sch 6 para 35: interest or discount to an individual on securities "issued or guaranteed by the Government" is exempt | P (Act 53, 2006 reprint) |
| 2025 to 2026 retail sukuk | None found. Budget 2027 (9 Oct 2026) **proposes** a tokenised retail savings sukuk. **Not law and not issued**: may be shown only as labelled information | S |

**Values.** **Face amount**, **profit rate %**, **maturity date**. No market price is needed for a hold-to-maturity entry.

## 9. Insurance with cash value, investment-linked, takaful

**What it is.** Some life policies and family takaful plans build a cash value. Investment-linked plans (ILP) put part of each premium into units.

| Point | Finding | Conf. |
|---|---|---|
| Asset? | Only the amount you'd get back today counts: the **surrender value** (whole life, endowment) or the **fund value less any surrender charge** (ILP). Pure protection plans have no asset value | A |
| Premiums | Already a monthly payment in Commitments (other payments, not DSR). Don't count them again | A ([commitment-types.md §7a](commitment-types.md)) |
| Protection | PIDM's Takaful and Insurance Benefits Protection System lists "Surrender and related benefits" up to **RM500,000**, and the "value of that family takaful certificate or ... life policy" up to RM500,000. The page doesn't mention ILP investment funds | P |
| Tax relief | Life insurance or takaful relief, RM3,000 (TP1 C11(b)) | P (pcb.md) |

**Values.** **Surrender value** (or fund value for ILP) and its **date**, from the yearly policy statement. Nothing else.

## 10. Cooperative shares and fees

**What it is.** Members of a cooperative (koperasi) hold shares (syer) and pay fees (yuran), which earn a yearly dividend from the cooperative's profit.

| Point | Finding | Conf. |
|---|---|---|
| Regulator | Suruhanjaya Koperasi Malaysia (SKM), Cooperatives Act 1993 | P (skm.gov.my) |
| Dividend | Paid on share and fee capital. SKM guideline: up to 10% of audited net surplus without approval; above that needs SKM approval | PS (SKM guideline via search) |
| Protection | None: shares are capital, not deposits. PIDM excludes cooperative banks | P (PIDM), A |
| Warning | SKM posted a public warning on 3 Dec 2026 about financial and investment schemes run in the name of cooperatives | P (headline only) |
| Liquidity | Shares usually can't be withdrawn, only transferred or repaid on leaving, per the bylaws | S, check |

**Values.** **Shares held (RM)**, **fees paid (RM)**, and optional **last dividend %** with its year.

---

## Values per instrument (summary)

| Instrument | Minimal input | Optional | How value changes | Protection |
|---|---|---|---|---|
| Savings or current account | Balance, date | Bank (on device), Islamic or not | Variable rate | PIDM, RM250,000 per bank |
| Fixed deposit (incl. FD-i) | Amount, rate %, maturity date | Placement date | Fixed rate upfront | PIDM, RM250,000 per bank |
| BSN savings, SSP | Balance | | Interest, or prize draws (SSP) | Government guarantee (Act 146 s.20) |
| ASNB fixed-price | Units (= RM) | Monthly amount | Declared yearly | None |
| ASNB variable-price | Units, NAV | Monthly amount | Market | None |
| Tabung Haji | Balance | Monthly amount | Declared yearly (after zakat) | Government (Act 535 s.24) |
| Unit trust | Units, NAV, NAV date (or market value) | Monthly amount, type | Market | None |
| PRS | Total value | A and B split, contributions this year, monthly amount | Market | None |
| SSPN | Balance | Deposits and withdrawals this year, monthly amount | Declared yearly | Said to be government-backed (unconfirmed) |
| Government sukuk or bond | Face amount, rate %, maturity | | Fixed | Government issuer |
| Cash-value policy or ILP | Surrender or fund value, date | | Insurer's statement | PIDM TIPS, RM500,000 |
| Cooperative | Shares RM, fees RM | Last dividend % | Declared yearly | None |

All amounts in sen as integers, shown with `formatRinggit` (e.g. RM1,000.00). Rates as given by the source, to two decimals.

## Dated public reference figures (show, never rank)

| Figure | Public body | Where published | Status |
|---|---|---|---|
| ASB, ASB 2, ASM distributions | ASNB / PNB | Yearly press releases on pnb.com.my and asnb.com.my | Seen via news only |
| TH hibah | Lembaga Tabung Haji | Yearly statement, about March | Seen via news only |
| SSPN dividend | PTPTN | Yearly statement, about April or May | Seen via news only |
| Average FD rates by tenure | BNM | Monthly Highlights & Statistics (data tables), latest listed issue October 2026 | **Not opened** (site timed out). The exact table name and series must be confirmed |
| Overnight Policy Rate | BNM | Monetary policy statements: 2.75%, unchanged at 5 Nov 2026 | S |

Each would be shown as "the rate X declared for year Y", with source and date, next to the person's own figure. These are not benchmarks for a signal: they describe a scheme, not how the person is doing (A). Comparing one scheme's rate with another's would drift towards ranking and should be avoided.

## Official Malay names (to confirm on each body's Malay page)

| English | Malay | Conf. |
|---|---|---|
| Savings account, current account | akaun simpanan, akaun semasa | A |
| Fixed deposit, term deposit-i | deposit tetap, deposit berjangka-i | S (bank pages) |
| PIDM deposit insurance | Perbadanan Insurans Deposit Malaysia, Sistem Insurans Deposit | S |
| Premium savings certificate | Sijil Simpanan Premium | P (BSN, via search) |
| Fixed-price / variable-price fund | dana harga tetap / dana harga berubah | S, check ASNB's own wording |
| Income distribution | pengagihan pendapatan (dividen, bonus) | S (Malay news) |
| TH profit | hibah (TH also says "pengagihan keuntungan") | S |
| Unit trust, NAV per unit, sales charge | unit amanah, nilai aset bersih (NAB) seunit, caj jualan | S |
| PRS | Skim Persaraan Swasta (SPS) | S, check |
| SSPN | Skim Simpanan Pendidikan Nasional (Simpan SSPN) | S |
| Surrender value | nilai serahan | S, check |
| Cooperative shares, fees | syer, yuran | P (SKM FAQ) |

## Open questions

1. **BNM FD-rate series.** Which MHS table gives the average FD rate of commercial banks by tenure, and how current is it? Needs someone to open bnm.gov.my.
2. **Laws newer than the reprints.** The Act 535 PDF is the 2006 reprint, Act 146 is as at 2011, and Act 53 is 2006. Check for later amendments to TH's s.24 guarantee and the Schedule 6 paragraph for deposit interest.
3. **SSPN guarantee.** Is it written in the PTPTN Act 1997 or only stated by PTPTN? ptptn.gov.my refused this session.
4. **ASNB.** Unit limits per fund, the exact eligibility list, which funds are Shariah-compliant, and whether ASB 3 Didik has withdrawal limits. Needs asnb.com.my.
5. **Tax of unit trust and ASNB distributions** for individuals: primary text not found.
6. **PRS Kickstart RM100** campaign: terms and end date (ppa.my).
7. **Cooperative share withdrawal**: confirm the Act and model bylaws.
8. **Product question for the owner:** should What you own show any declared rate at all, or only the person's own figures with a link to the body's announcement? Showing one scheme's rate next to a bank average invites comparison (ADR-0001).
9. **Budget 2027 retail sukuk:** watch for the Finance Act or MOF launch; until then, information only.

## Sources (all checked 2026-12-11)

Primary, opened:
- PIDM, Deposit Insurance System FAQ: https://www.pidm.gov.my/general/faqs/deposit-insurance-system
- PIDM, How we protect you (members and non-members): https://www.pidm.gov.my/general/how-we-protect-you
- PIDM, Takaful and Insurance Benefits Protection System: https://www.pidm.gov.my/general/how-we-protect-you/takaful-and-insurance-benefits-protection-system
- Bank Simpanan Nasional Act 1974 (Act 146), reprint as at 1 Dec 2011: https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20146.pdf
- Tabung Haji Act 1995 (Act 535), reprint to 1 Jan 2006: https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20535.pdf
- Income Tax Act 1967 (Act 53), 2006 reprint, Schedule 6: https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%2053.pdf
- SKM home, FAQ and 3 Dec 2026 warning: https://www.skm.gov.my/ms/soalan-lazim ; https://www.skm.gov.my/ms/component/content/article/peringatan-kepada-orang-ramai-berwaspada-dengan-skim-kewangan-dan-pelaburan-atas-nama-koperasi?catid=116&Itemid=101
- This repo: [pcb.md §3.12 and §4.4](pcb.md) (PRS and SSPN reliefs), [commitment-types.md §7a](commitment-types.md), [zakat.md](zakat.md)

Primary, via search snippets only:
- BSN SSP product disclosure sheet: https://www.bsn.com.my/cms/upload/pdf/islamic/deposits/bsn-ssp/pds.pdf
- PNB press release, ASB 2 and ASM, FY to 31 Mar 2025 (pnb.com.my, 2025-03)
- MOF, Sukuk Prihatin oversubscribed: https://mof.gov.my/portal/en/news/press-release/sukuk-prihatin-from-rm500-million-to-more-than-rm666-million-proof-of-malaysians-solidarity-in-supporting-economic-recovery-efforts
- FIMM IMS 6 (single pricing statements): https://www.fimm.com.my/wp-content/uploads/2022/05/ims_6.pdf
- SKM dividend guideline GP03: https://skm.gov.my/images/01-utama/perundangan/garis-panduan/gp03-garis-panduan-01-09-2024.pdf
- SC, FAQ on retail bonds and sukuk: https://www.sc.com.my/regulation/regulatory-faqs/frequently-asked-questions-on-retail-bonds-and-sukuk
- BNM, Monthly Highlights & Statistics (not opened): https://www.bnm.gov.my/publications/mhs

Secondary:
- The Star, ASB 5.75 sen (19 Dec 2025): https://www.thestar.com.my/business/business-news/2025/12/19/amanah-saham-nasional-declares-575-senunit-dividend-for-asb-fund
- Sinar Daily / FMT, TH 3.50% for 2025 (18 Mar 2026): https://www.freemalaysiatoday.com/category/nation/2026/03/18/tabung-haji-announces-highest-profit-distribution-in-8-years
- RinggitPlus, SSPN 4.10% for 2025: https://ringgitplus.com/en/blog/personal-finance-news/simpan-sspn-dividend-hits-11-year-high-at-4-1-for-2025.html
- RHB, PRS FAQ: https://www.rhbgroup.com/-/media/Assets/Corporate-Website/Document/Merge/article/private_retirement_scheme_faq.pdf
- The Star, PPA #ISaveInPRS Kickstart (9 Feb 2026): https://www.thestar.com.my/business/business-news/2026/02/09/ppa-launches-isaveinprs-kickstart-campaign
- PwC tax summaries, Malaysia individual income: https://taxsummaries.pwc.com/malaysia/individual/income-determination
- The Edge, retail bond market: https://theedgemalaysia.com/article/what%E2%80%99s-happened-retail-bond-market-part-1
- The Star and NST, TH RM15,000 savings rule (Sept to Oct 2026): https://www.thestar.com.my/news/nation/2026/10/27/rm15000-savings-rule-prepares-haj-pilgrims
