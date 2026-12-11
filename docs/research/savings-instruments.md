# Savings and fund-type instruments for "What you own"

Researched 2026-12-11 for the future **What you own** section. Research only: nothing in the app has changed.

Scope: bank deposits, BSN, ASNB, Tabung Haji, unit trusts, PRS, SSPN, retail government sukuk, insurance cash value, and cooperative shares. EPF is in [epf.md](epf.md). Stocks, gold, crypto and property are in a separate note. Borrowing to invest (ASB financing) is a commitment: see [commitment-types.md §7a](commitment-types.md#7a-how-commitments-fit-with-the-other-sections-structure-agreed-in-discussion-2026-12-07).

Rules this note follows: types and classes only, no product names or rankings beyond the public scheme names needed to say what a thing is (ADR-0001). Every value is entered by the person and stays on the device (ADR-0002). Budget 2027 items are proposals, not law.

**Confidence marks:** **P** = primary page or Act seen. **PS** = primary source, seen only as a search snippet. **S** = secondary (news, bank or comparison site). **A** = our analysis.

**Limit of this session:** `bnm.gov.my` timed out all day and `ptptn.gov.my` returned HTTP 403, so nothing from BNM or PTPTN was opened directly. `asnb`, `lth`, `sc`, `ppa` and `hasil` were reachable only through search snippets. The Acts on `lom.agc.gov.my` were downloaded as PDFs, but the reprints there are old (see Open questions).

**Verification pass, 2026-12-12.** `asnb.com.my`, `pnb.com.my`, `ppa.my` and `sc.com.my` were opened directly. The ASNB (§3) and PRS (§6) facts were checked against those pages and are now marked P where the page said so. Corrections are marked "Corrected 2026-12-12". `lth.gov.my` still timed out and `kwsp.gov.my` still refused, so Tabung Haji facts are unchanged. ASNB's prospectuses sit on a separate file host (`cms.myasnb.com.my`) that this session could not open.

**Second pass, 2026-12-12 (items 21 to 34 of the hand check).** `www.bnm.gov.my` opened this time, so the BNM table name below is now P. Tabung Haji's site has moved to `www.tabunghaji.gov.my`; `www.lth.gov.my` returns HTTP 503 and the new host is not allowed in this session, so TH facts come from search snippets of TH's own pages (PS) plus Bernama and Malay Mail. `cms.myasnb.com.my` is still not allowed. Results are summarised in [savings-round2-others.md](savings-round2-others.md).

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
| Regulator | Securities Commission (as unit trusts). ASNB's variable-price fund pages refer to the SC's Guidelines on Unit Trust Funds for redemption timing | P (ASNB fund pages) |
| Fixed-price funds | Six, confirmed: ASB, ASB 2, ASB 3 Didik, ASM, ASM 2 Wawasan, ASM 3, each at RM1.00 a unit. ASNB's site lists 17 funds in all (6 fixed-price, 11 variable-price); PNB's 19 Dec 2025 release says ASNB manages 18 | P (ASNB fund pages and product list; PNB) |
| Eligibility | **Corrected 2026-12-12.** ASB, ASB 2, ASB 3 Didik: Bumiputera aged 18 and over, and Malaysian citizens aged 18 and over of Siamese/Thai descent, of Portuguese/Eurasian descent, or non-Bumiputera Muslim converts. ASM, ASM 2 Wawasan, ASM 3: any Malaysian aged 18 and over. For all six, a guardian from the same group can hold units for a minor (Akaun Remaja or Akaun Bijak). ASNB's pages say nothing about a non-Bumiputera quota; ASM-family funds are "subject to availability of units" (ASNB released 1.18 billion units across ASM, ASM 2 Wawasan and ASM 3 in July 2025) | P (ASNB fund pages; notice list) |
| Minimums | RM10.00 to open, RM1.00 to add (cash). Through EPF's investment scheme, RM1,000.00 | P |
| Unit limits | **Corrected 2026-12-12.** ASB: 300,000 units in an adult account and 300,000 in a minor's account; can go higher through reinvested distributions or inheritance. ASB 2: 300,000 units each, subject to availability, and the manager may set other limits. ASB 3 Didik, ASM, ASM 2 Wawasan, ASM 3: "Unlimited, subject to availability of units". The ASB page also has an unexplained note that "the additional of 100,000 Units is only applicable for investment via cash"; ask ASNB what it means before using it | P (ASNB fund pages) |
| Protection | **Not capital-guaranteed and not PIDM-protected.** PIDM's own list excludes unit trusts (§1, P). ASB's stated objective is "preservation of capital at minimal risk tolerance level": an aim, not a guarantee. The disclosure line "unit trust scheme is not protected by PIDM" was **not found on ASNB's site pages**; it would be in the prospectus, which was not reachable. Checked again 2026-12-12: ASB's Product Highlights Sheet (dated 25 May 2026, on `cms.myasnb.com.my`, seen only as a search snippet) says the fund "is not a capital guaranteed or capital protected fund under the Guidelines"; no PIDM sentence from ASNB's own documents was seen. Bank Islam's ASNB page (which links the Master Prospectus) and CIMB's FAQ both say ASNB funds are not PIDM-protected | P (PIDM; ASNB ASB page), PS (ASB PHS, https://cms.myasnb.com.my/uploads/PHS_ASB_dd_25052026_b127277df2.pdf, checked 2026-12-12), S (Bank Islam https://www.bankislam.com/personal-banking/services/asnb-via-ib/ ; CIMB FAQ) |
| How returns work | A yearly income distribution in sen per unit (ASB shows it as net distribution plus bonus), declared once a year per fund and reinvested as new units (for ASB FY2025, credited 1 Jan 2026). It is worked out on the **average of the minimum monthly balances** over the financial year: ASNB's worked example adds the 12 monthly minimum balances, divides by 12 and multiplies by the rate | P (ASNB ASB income distribution guide; PNB releases 19 Dec 2025 and 27 Mar 2026) |
| Classes A and B | New since **25 May 2026**. Every existing fixed-price holder is in Class A (distribution paid in full). Muslim holders may opt in to Class B, fund by fund, and then receive the distribution **net of zakat** at 2.57% (al-Mustaghallat method, paid collectively by ASNB to the state zakat centre). Class B cannot be reversed, and one fund cannot be held in both classes. Zakat applies only to the redeemable part (not to EPF-scheme units). Class B holders can claim a tax rebate with the zakat centre's receipt | P (ASNB Zakat Khultah page; notice 28 May 2026) |
| Year-ends | ASB: 31 December. ASB 2 and ASM: 31 March. ASB 3 Didik: 30 June. ASM 2 Wawasan: 31 August. ASM 3: 30 September. Transactions pause for about five days before the year-end (ASB: 27 to 31 Dec 2025; ASB 2 and ASM: 27 to 31 Mar 2026) | P (ASNB fund pages; PNB releases) |
| Variable-price funds | Priced at NAV, so value = units × NAV. All variable-price funds use forward pricing since 1 Feb 2024; redemption is paid within up to 7 business days | P (ASNB redemption page and fund pages) |
| Liquidity | Fixed-price: no sales or repurchase charge; repurchase is paid "on-the-spot" over the counter, or online through myASNB. ASB 3 Didik's page shows no withdrawal limit despite its education aim. A minor's ASB account cannot redeem until the child is 12, and then at most 200 units a week. Units bought through EPF's investment scheme (allowed in ASB 2, ASB 3 Didik, ASM 2 Wawasan, ASM 3) are paid back to EPF, not to the person | P (ASNB fund pages; redemption page) |
| Shariah | **ASNB does not call its funds "Shariah-compliant".** It says the national and state fatwa councils have ruled the unit trusts PNB manages, and their dividends and bonuses, **harus** (permissible). PNB says its investments are screened partly with the SC's Shariah screening method and partly with its own Maqasid al-Shariah method (latest split shown: 75% and 25%). Use ASNB's own word "harus" with its source, or say nothing | P (ASNB "Ruling on ASB/ASN Investments" and Islamic Wealth Solutions pages; PNB Pengurusan Syariah page) |
| Tax | Distributions treated as tax-exempt for individuals by common sources; no primary text found | S, open |

**Recent official figures (public body: ASNB/PNB, named, dated).**

| Fund | Financial year | Distribution | Conf. |
|---|---|---|---|
| ASB | to 31 Dec 2025 | 5.75 sen a unit (5.20 distribution + 0.55 bonus), PNB release 19 Dec 2025. RM10.4 billion to 11.4 million unit holders | P (PNB release; ASNB ASB page) |
| ASB 2 | to 31 Mar 2026 | 5.50 sen a unit, ASNB/PNB release 27 Mar 2026 | P |
| ASM | to 31 Mar 2026 | 5.00 sen a unit, same release | P |
| ASB 3 Didik | to 30 Jun 2026 | Class A 5.50 sen; Class B 5.36 sen after zakat. Release 25 Jun 2026 | P |
| ASM 2 Wawasan | to 31 Aug 2026 | Class A 5.00 sen; Class B 4.87 sen after zakat. Release 28 Aug 2026 | P |
| ASM 3 | to 30 Sep 2026 | Class A 5.00 sen; Class B 4.87 sen after zakat. Release 28 Sep 2026 | P |

**ASB FY2026: not announced as at 12 Dec 2026.** The newest item on PNB's press release list is dated 4 Dec 2026, ASNB's notice list has no ASB 2026 item, and ASNB's ASB page still shows FY2025. Last year the suspension notice came on 9 Dec and the figure on 19 Dec, so it is likely in the next week or two. The FY2026 ASB figure will be the first one with a Class B (after-zakat) rate. Checked again 2026-12-12: still not announced. PNB's newest release is still dated 4 Dec 2026 (https://www.pnb.com.my/), ASNB's ASB page still shows FY2025, and a search of news found no FY2026 figure. ASNB's news list loads by script and its data service returned an error, so an ASNB notice could not be ruled out.

Note for the build (A): PNB's releases compare each fund with one named bank's 12-month fixed deposit rate. Don't reproduce that comparison: it names a product (ADR-0001) and invites ranking. For zakat.md: a Class B holder's zakat on that distribution is already paid by ASNB, so it should not be counted again.

**Values.** Fixed-price: **units held** (equals ringgit balance at RM1.00) and statement date. Optional **monthly amount** if the person adds each month, and optional **class** (A or B) so a declared rate can be shown with or without zakat. Variable-price: **units held** and **NAV per unit** with its date. If the units were bought with ASB financing, the instalment belongs in Commitments; the units are still an asset here.

## 4. Tabung Haji

**What it is.** Lembaga Tabung Haji takes savings from Muslims, mainly towards the hajj, invests them, and pays a yearly profit distribution ("agihan keuntungan"; corrected 2026-12-12, earlier "hibah").

| Point | Finding | Conf. |
|---|---|---|
| Law | Tabung Haji Act 1995 (Act 535) | P (reprint incorporating amendments up to 1 Jan 2006) |
| Protection | s.24 "Government's guarantee of payments": if withdrawals "cannot be met out of the Fund or the Reserve Fund it shall be charged on and payable out of the Consolidated Fund". Not a PIDM member. TH's own site says so too (checked 2026-12-12): a TH FAQ says that under s.24(1) depositors' savings are "fully guaranteed by the Government", and TH's 2024 financial statement notes describe s.24 as a payment guarantee repaid to the Consolidated Fund as a debt | P (Act); PS (TH FAQ and 2024 financial statements on tabunghaji.gov.my, via search, checked 2026-12-12) |
| Profit for 2025 | **Corrected 2026-12-12 (name only).** TH calls it "agihan keuntungan" (profit distribution), not "hibah". 3.50% for the year to 31 Dec 2025, announced 18 March 2026, after zakat of 2.577% (RM95.3 million paid to the state religious councils on depositors' behalf). RM3.22 billion to more than 9.7 million depositors. 2024 was 3.25%, 2023 was 3.10%. Declared under Act 535 after the National Audit Department audited the accounts | PS (TH press release 18 Mar 2026, https://assets.tabunghaji.gov.my/uploads/SIMPANAN_18_MAC_2026_TABUNG_HAJI_CATAT_PRESTASI_TERBAIK_DALAM_LAPAN_TAHUN_UMUM_AGIHAN_KEUNTUNGAN_3_50_PERATUS_KEPADA_9_7_JUTA_PENDEPOSIT_223cb221b3.pdf , via search); S (Bernama https://bernama.com/en/general/news.php?id=2535795 ; Malay Mail 18 Mar 2026). Checked 2026-12-12 |
| How value grows | Declared yearly after the audit, credited to the account. Zakat on savings is paid by TH on the depositor's behalf before the rate | PS (TH 2025 profit FAQ, via search, checked 2026-12-12) |
| Liquidity | Withdrawals allowed. Cash withdrawals are capped at RM10,000.00 a day per depositor at TH counters and the Bank Islam and Bank Rakyat unitellers; above that, payment is by transfer to the depositor's own Malaysian bank account. Closing an account costs RM5.00. No general minimum balance for an ordinary account was found on TH's pages (guides quote RM10.00 or RM25.00; unconfirmed). Money in the separate "Tabung Istito'ah" must first move to the general account and takes 10 days (T+10) | PS (TH "Pengeluaran dan Penutupan Akaun" and "Simpanan" pages; Seruan Istito'ah FAQ; via search, checked 2026-12-12) |
| Hajj queue savings level | "Seruan Istito'ah" (Pelan Persediaan Haji), from September 2026: a depositor needs at least RM15,000.00 in the TH account, and must keep it "at all times" to stay in the hajj queue. People already registered have until 31 Dec 2028 to reach it. From 1 Jan 2029 the queue is reordered by registration date and by when the RM15,000.00 was reached. TH said on 9 Dec 2026 that about one million depositors had reached it | PS (TH Seruan Istito'ah FAQ, 21 Sep 2026, https://assets.tabunghaji.gov.my/uploads/Final_FAQ_Website_BM_21092026_6f697954af.pdf , via search); S (Bernama BM https://www.bernama.com/bm/am/news.php?id=2605911 ; Utusan and Kosmo, 9 Dec 2026). Checked 2026-12-12 |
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
| Law and regulator | Set up under the Capital Markets and Services Act 2007, regulated by the SC. PPA keeps a lifetime central account and sends a yearly consolidated statement | P (PPA Regulatory Framework and Structure of PRS pages) |
| Who | Anyone aged 18 and over, Malaysian or not. No fixed amount or interval | P (PPA Structure of PRS) |
| Split | Each contribution goes 70% to sub-account A (no withdrawal before 55, the age "currently stipulated by" the SC) and 30% to sub-account B. Transfers between providers keep the 70:30 split | P (PPA Structure of PRS; Important Information) |
| Early withdrawal | For general purposes: from sub-account B only, part or all, at least one year after enrolment, once per calendar year (PPA's worked example allows one from each provider in the same year). **8% tax penalty on the full amount withdrawn**, before fees. PPA's own RM25.00 pre-retirement withdrawal fee is "currently waived until further notice" | P (PPA PRS FAQs; Important Information) |
| No penalty | **Corrected 2026-12-12 (more detail).** Retirement at 55 or over: A and B, part or all, no limit on how often. Death: A and B in full (to the nominees by their shares, if a nomination was made). Permanent departure from Malaysia: A and B, in full only. Permanent total disablement, serious disease, mental disability (as defined by the SC). Housing: sub-account B only, once a calendar year per provider, after one year, with at least RM500.00 in B. Healthcare (self and immediate family): sub-account B only, after one year; PPA's FAQ says both "once per calendar year from each PRS Provider" and that it can be made "anytime during the year", so the frequency needs a check | P (PPA PRS FAQs; Important Information) |
| Protection | "PRS investments are not guaranteed and it does not have any statutory minimum dividend policy." Members cannot by law withdraw from EPF to put into PRS | P (PPA PRS FAQs) |
| PPA fees | RM8.00 a year per provider (not charged in the year the account opened or in a year with no contribution); 0.04% a year of NAV, charged to the funds. Opening (RM10.00) and transfer (RM25.00) fees currently waived | P (PPA Important Information) |
| Value | Units × NAV per fund, summed across A and B | A |
| Tax relief | Up to **RM3,000** a year, shared with deferred annuity premiums (TP1 C12), to **YA2030**. PPA: relief applies to contributions "from assessment year 2012 to 2030", on the gross amount including upfront charges. Budget 2026 didn't change it | P (PPA PRS Tax Relief page; [pcb.md §4.4](pcb.md)) |
| Youth incentive | The old government youth incentive (RM500, later RM1,000) ended in 2018 (S). The February 2026 "#ISaveInPRS Kickstart" RM100 match for new members aged 30 and below is **not found on ppa.my** (promotion page and site search, 2026-12-12); news only. PPA's current campaign is the "#ISaveInPRS Year-End Treats Campaign 2026", 11 Aug to 31 Dec 2026: a prize draw for a share of RM138,000.00 in PRS units, for members below 54 who contribute at least RM1,000.00 in the period | S (The Star, 9 Feb 2026); P for the Year-End campaign (PPA flyer) |
| Shariah | Funds are offered as conventional or Shariah-based, by the member's choice | P (PPA Structure of PRS) |
| PPA's own rule of thumb | PPA's "I, Save in PRS" page says studies recommend two-thirds of last-drawn income in retirement, and "PPA suggests saving a minimum of a third (33%)" of monthly salary. This is a scheme promoter's rule of thumb, not a benchmark: it may be mentioned, never shown as a signal | P (PPA), A |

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
| SC retail bonds and sukuk framework | Retail bonds and sukuk may be issued and traded on Bursa or over the counter through appointed banks; the first phase was the Government and government-guaranteed issuers. A bond bought on one platform can only be sold on the same platform | P (SC FAQ on retail bonds and sukuk) |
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
| ASNB fixed-price | Units (= RM) | Monthly amount, class (A or B) | Declared yearly | None |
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
| ASB, ASB 2, ASM distributions (and the other fixed-price funds) | ASNB / PNB | Press releases on pnb.com.my (Kenyataan Akhbar) and each fund's page on asnb.com.my | Opened 2026-12-12. Since 2026 there are two rates per fund (Class A, Class B after zakat) |
| TH profit distribution (agihan keuntungan) | Lembaga Tabung Haji | Yearly press release, about March (2025: 3.50% after zakat, 18 Mar 2026) | TH release seen via search snippet; Bernama and Malay Mail agree (checked 2026-12-12) |
| SSPN dividend | PTPTN | Yearly statement, about April or May | Seen via news only |
| Average FD rates by tenure | BNM | Monthly Highlights & Statistics, **Table 2.1 "Interest Rates: Banking Institutions"** (Malay: "Kadar Faedah: Institusi Perbankan"). Commercial banks' columns: "Fixed deposit rates" (average rates during the period) and "Weighted average fixed deposit rates", each for 1, 3, 6, 9 and 12 months, plus savings deposit rate. Islamic banks are in Table 2.2 ("Profit Rate to Depositors") | P (Table 2.1 XLSX from the February 2025 MHS page, https://www.bnm.gov.my/-/monthly-highlights-statistics-in-february-2025 , checked 2026-12-12). The current issue (October 2026) now lives on `data.bnm.gov.my`, which this session may not open, so the latest figures were not read |
| Overnight Policy Rate | BNM | Monetary policy statements: 2.75%, unchanged at 5 Nov 2026 | S |

Each would be shown as "the rate X declared for year Y", with source and date, next to the person's own figure. These are not benchmarks for a signal: they describe a scheme, not how the person is doing (A). Comparing one scheme's rate with another's would drift towards ranking and should be avoided.

## Official Malay names (to confirm on each body's Malay page)

| English | Malay | Conf. |
|---|---|---|
| Savings account, current account | akaun simpanan, akaun semasa | A |
| Fixed deposit, term deposit-i | deposit tetap, deposit berjangka-i | S (bank pages) |
| PIDM deposit insurance | Perbadanan Insurans Deposit Malaysia, Sistem Insurans Deposit | S |
| Premium savings certificate | Sijil Simpanan Premium | P (BSN, via search) |
| Fixed-price / variable-price fund | dana harga tetap / dana harga berubah (ASNB menu: "Harga Tetap", "Harga Berubah") | P (ASNB Malay pages) |
| Income distribution | pengagihan pendapatan (dividen, bonus) | P (ASNB and PNB Malay titles) |
| Class A, Class B (fixed-price funds) | Kelas A, Kelas B; "Struktur Pelbagai Kelas bagi Dana Harga Tetap" | P (ASNB Malay pages) |
| TH profit | **Corrected 2026-12-12.** "agihan keuntungan" (TH's own word in its 2025 release and FAQ). "Hibah" on TH's site now means the "Hibah Amanah" gift scheme, so avoid it for the yearly payout | PS (tabunghaji.gov.my via search, checked 2026-12-12) |
| Unit trust, NAV per unit, sales charge | unit amanah, nilai aset bersih (NAB) seunit, caj jualan | S |
| PRS | Skim Persaraan Swasta (SPS) | S, check |
| SSPN | Skim Simpanan Pendidikan Nasional (Simpan SSPN) | S |
| Surrender value | nilai serahan | S, check |
| Cooperative shares, fees | syer, yuran | P (SKM FAQ) |

## Open questions

1. **BNM FD-rate series.** Answered 2026-12-12: MHS Table 2.1 "Interest Rates: Banking Institutions" (see the reference table above). Still open: the latest monthly figures, which sit on `data.bnm.gov.my` (not reachable here).
2. **Laws newer than the reprints.** The Act 535 PDF is the 2006 reprint, Act 146 is as at 2011, and Act 53 is 2006. Check for later amendments to TH's s.24 guarantee and the Schedule 6 paragraph for deposit interest.
3. **SSPN guarantee.** Is it written in the PTPTN Act 1997 or only stated by PTPTN? ptptn.gov.my refused this session.
4. **ASNB.** Answered 2026-12-12 from asnb.com.my (see §3): unit limits, eligibility, Shariah wording ("harus", not "Shariah-compliant") and ASB 3 Didik withdrawals. Still open: the PIDM line in the prospectus (prospectus host not reachable; checked again 2026-12-12, still only bank pages say it), the "additional 100,000 units ... via cash" note on the ASB page, and ASB's FY2026 figure (expected late December 2026).
5. **Tax of unit trust and ASNB distributions** for individuals: primary text not found.
6. **PRS Kickstart RM100** campaign: not on ppa.my as at 2026-12-12 (only news). Probably over; don't mention it unless PPA confirms. The healthcare withdrawal frequency in PPA's FAQ is inconsistent (once a year per provider, or any time).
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

Primary, opened in the verification pass (all checked 2026-12-12):
- ASNB fund pages, e.g. ASB: https://www.asnb.com.my/product/amanah-saham-bumiputera ; also `/product/amanah-saham-bumiputera-2`, `/product/amanah-saham-bumiputera-3-didik`, `/product/amanah-saham-malaysia`, `/product/amanah-saham-malaysia-2-wawasan`, `/product/amanah-saham-malaysia-3`
- ASNB fund list (site data behind the product page): https://www.asnb.com.my/api/products (English) and `?locale=ms` (Malay)
- ASNB, ASB Income Distribution Guide: https://www.asnb.com.my/asb-income-distribution-guide
- ASNB, Zakat Khultah (Class A and B): https://www.asnb.com.my/zakat-khultah
- ASNB, Ruling on ASB/ASN Investments: https://www.asnb.com.my/hukum-pelaburan ; Islamic Wealth Solutions: https://www.asnb.com.my/islamic-wealth-solutions
- ASNB, Redemption / Withdrawal: https://www.asnb.com.my/redemption ; FAQ: https://www.asnb.com.my/faq
- ASNB, News and announcements list (titles and dates): https://www.asnb.com.my/news-announcements
- PNB, Kenyataan Akhbar list: https://www.pnb.com.my/ms/kenyataan-akhbar-ms
- PNB, ASB FY2025 release (19 Dec 2025): https://www.pnb.com.my/sites/default/files/2025-12/Agihan%20Pendapatan%20ASB-website.pdf
- PNB, ASB 2 and ASM FY2026 release (27 Mar 2026): https://www.pnb.com.my/sites/default/files/2026-03/Kenyataan%20Akhbar_ASNB%20Mengumumkan%20Pendapatan%20Sebanyak%205.50%20Sen%20Seunit%20Untuk%20ASB%202%20Dan%205.00%20Sen%20Seunit%20Untuk%20ASM%20TKB31032026%20for%20web%20usage%201.pdf
- PNB, Pengurusan Syariah: https://www.pnb.com.my/ms/pengurusan-syariah-ms
- PPA, Structure of PRS: https://www.ppa.my/about-prs/structure-of-prs/
- PPA, Important Information (fees, withdrawal table): https://www.ppa.my/about-prs/important-information/
- PPA, PRS FAQs: https://www.ppa.my/about-prs/prs-faqs/
- PPA, Regulatory Framework: https://www.ppa.my/about-prs/regulatory-framework/
- PPA, PRS Tax Relief: https://www.ppa.my/joining-prs/prs-tax-relief/
- PPA, I, Save in PRS: https://www.ppa.my/joining-prs/i-save-in-prs/
- PPA, PRS Promotion and Year-End Treats 2026 flyer: https://www.ppa.my/prs-resources/prs-promotion/ ; https://www.ppa.my/wp-content/uploads/2026/08/isaveprs4.pdf
- SC, FAQ on retail bonds and sukuk: https://www.sc.com.my/regulation/regulatory-faqs/frequently-asked-questions-on-retail-bonds-and-sukuk

Primary, via search snippets only:
- BSN SSP product disclosure sheet: https://www.bsn.com.my/cms/upload/pdf/islamic/deposits/bsn-ssp/pds.pdf
- PNB press release, ASB 2 and ASM, FY to 31 Mar 2025 (pnb.com.my, 2025-03)
- MOF, Sukuk Prihatin oversubscribed: https://mof.gov.my/portal/en/news/press-release/sukuk-prihatin-from-rm500-million-to-more-than-rm666-million-proof-of-malaysians-solidarity-in-supporting-economic-recovery-efforts
- FIMM IMS 6 (single pricing statements): https://www.fimm.com.my/wp-content/uploads/2022/05/ims_6.pdf
- SKM dividend guideline GP03: https://skm.gov.my/images/01-utama/perundangan/garis-panduan/gp03-garis-panduan-01-09-2024.pdf
- BNM, Monthly Highlights & Statistics: https://www.bnm.gov.my/publications/mhs (opened 2026-12-12; current issue links to data.bnm.gov.my, not reachable). February 2025 issue with Table 2.1 "Interest Rates: Banking Institutions" (XLSX opened 2026-12-12): https://www.bnm.gov.my/-/monthly-highlights-statistics-in-february-2025

Secondary:
- The Star, ASB 5.75 sen (19 Dec 2025): https://www.thestar.com.my/business/business-news/2025/12/19/amanah-saham-nasional-declares-575-senunit-dividend-for-asb-fund
- Sinar Daily / FMT, TH 3.50% for 2025 (18 Mar 2026): https://www.freemalaysiatoday.com/category/nation/2026/03/18/tabung-haji-announces-highest-profit-distribution-in-8-years
- RinggitPlus, SSPN 4.10% for 2025: https://ringgitplus.com/en/blog/personal-finance-news/simpan-sspn-dividend-hits-11-year-high-at-4-1-for-2025.html
- RHB, PRS FAQ: https://www.rhbgroup.com/-/media/Assets/Corporate-Website/Document/Merge/article/private_retirement_scheme_faq.pdf
- The Star, PPA #ISaveInPRS Kickstart (9 Feb 2026): https://www.thestar.com.my/business/business-news/2026/02/09/ppa-launches-isaveinprs-kickstart-campaign
- PwC tax summaries, Malaysia individual income: https://taxsummaries.pwc.com/malaysia/individual/income-determination
- The Edge, retail bond market: https://theedgemalaysia.com/article/what%E2%80%99s-happened-retail-bond-market-part-1
- The Star and NST, TH RM15,000 savings rule (Sept to Oct 2026): https://www.thestar.com.my/news/nation/2026/10/27/rm15000-savings-rule-prepares-haj-pilgrims

Added in the second pass (checked 2026-12-12):
- TH press release, 2025 profit distribution 3.50% (18 Mar 2026), seen via search snippet: https://assets.tabunghaji.gov.my/uploads/SIMPANAN_18_MAC_2026_TABUNG_HAJI_CATAT_PRESTASI_TERBAIK_DALAM_LAPAN_TAHUN_UMUM_AGIHAN_KEUNTUNGAN_3_50_PERATUS_KEPADA_9_7_JUTA_PENDEPOSIT_223cb221b3.pdf ; TH 2025 profit FAQ: https://www.tabunghaji.gov.my/bm/soalan-lazim/2025-keuntungan (PS)
- TH Seruan Istito'ah FAQ (21 Sep 2026), via search snippet: https://assets.tabunghaji.gov.my/uploads/Final_FAQ_Website_BM_21092026_6f697954af.pdf (PS)
- TH withdrawals and account closure: https://www.tabunghaji.gov.my/pengeluaran-dan-penutupan-akaun ; savings: https://www.tabunghaji.gov.my/ms/simpanan/maklumat-am/simpanan (PS)
- Bernama, TH 3.50% (18 Mar 2026): https://bernama.com/en/general/news.php?id=2535795 ; Malay Mail (18 Mar 2026): https://www.malaymail.com/news/malaysia/2026/03/18/tabung-haji-posts-highest-profit-in-eight-years-35pc-payout-to-benefit-97-million-depositors/213055 (S)
- Bernama BM, Seruan Istito'ah launch: https://www.bernama.com/bm/am/news.php?id=2605911 ; Kosmo, one million depositors at RM15,000 (9 Dec 2026): https://www.kosmo.com.my/2026/12/09/1-juta-pendeposit-th-capai-simpanan-minimum-rm15000/ (S)
- ASNB, ASB Product Highlights Sheet (25 May 2026), via search snippet: https://cms.myasnb.com.my/uploads/PHS_ASB_dd_25052026_b127277df2.pdf (PS)
- Bank Islam, ASNB via internet banking (PIDM line): https://www.bankislam.com/personal-banking/services/asnb-via-ib/ ; CIMB FAQ: https://www.cimb.com.my/en/personal/help-support/faq/cimb-clicks-online-banking/amanah-saham-nasional-berhad-asnb-funds/general/is-my-asnb-investment-protected-by-perbadanan-insurans-deposit-malaysia-pidm.html (S)
