# KWSP savings: accounts, voluntary routes and what a person owns

Researched 2026-12-11 for the future "What you own" section. Education only, never advice (ADR-0001).

This file does not repeat what is already in the repo. Read these first:
- [`epf.md`](epf.md): contribution rates, i-Topup maths, voluntary cap list (§7), 2026 and Budget 2027 changes (§4).
- [`epf-account-rules-for-projection.md`](epf-account-rules-for-projection.md): Basic Savings by year, the 75/15/10 split, Akaun 55 mechanics, RIA tiers (§5).
- [`epf-dividend-record.md`](epf-dividend-record.md) and [`data/epf-dividends.json`](data/epf-dividends.json): dividend rates 2016 to 2025.
- [`data/epf-basic-savings-at-60.json`](data/epf-basic-savings-at-60.json), [ADR-0007](../adr/0007-retirement-projection-follows-epf-retirement-savings.md), [`CONTEXT.md`](../../CONTEXT.md) (Akaun Persaraan, Akaun 55, Akaun Emas, EPF retirement savings).
- [`pcb.md`](pcb.md) and [`data/tax-ya2026.json`](data/tax-ya2026.json): EPF tax relief inside PCB.

> **Access caveat.** `kwsp.gov.my` and `hasil.gov.my` could not be fetched from this session. Every KWSP fact below comes from search-engine extracts of KWSP's own pages, from press, or from earlier repo research. No KWSP page was read first-hand today.

> **Round 2, checked 2026-12-12.** `kwsp.gov.my` still returns 403 and was not tried again. Malay Mail, Bernama and RinggitPlus could not be opened from this session either, so round 2 relied on search extracts of news, MOF and government portal pages. Items 1 to 20 of the owner's hand-check list are answered one by one in [`savings-round2-kwsp.md`](savings-round2-kwsp.md). Facts upgraded or corrected below say "checked 2026-12-12".

**Confidence labels**
- **P**: primary page read first-hand.
- **PS**: primary page, seen only through a search snippet of a `kwsp.gov.my` URL.
- **G**: another government body's page (MOF Manfaat portal, MyGOV portal, MOF press citation, RTM), seen through search extracts. Stronger than press, weaker than KWSP's own page.
- **R**: already in the repo's earlier research (which read some KWSP pages through Wayback).
- **S**: secondary (press, banks, blogs).
- **NC**: not confirmed.

## 1. Short answers

| Question | Answer | Conf. |
|---|---|---|
| Accounts before 55 | Akaun Persaraan 75%, Akaun Sejahtera 15%, Akaun Fleksibel 10% of each contribution, since 11 May 2024 | R, PS |
| Accounts from 55 | Persaraan, Sejahtera and Fleksibel merge into Akaun 55. New contributions go 100% to Akaun Emas | R, PS |
| Fleksibel withdrawal | Any time, any purpose, minimum RM50.00, no maximum, under 55 | PS, S, G (minimum confirmed by MOF written reply, Jul 2026; checked 2026-12-12) |
| Same dividend rate on every account? | Yes. Same rate and same method (daily balance) on all accounts | PS |
| Rule changes in 2025-2026 | Haji withdrawal cap RM3,000.00 to RM10,000.00 (Jan 2026); i-Suri age 55 to 60; i-Simpan and i-Topup renamed; i-Saraan Plus; Shariah switch now monthly (from 1 Apr 2025); Basic Savings and RIA tiers from 1 Jan 2026; Fleksibel and Sejahtera can move money to Persaraan (one-off or recurring) | PS, S (2026 package confirmed by Bernama 31 Dec 2025 and The Star 1 Jan 2026; checked 2026-12-12) |
| Emergency withdrawal open now? | No. None active or announced for 2026-2027 found. The Prime Minister has said special withdrawals will no longer be allowed (date of statement NC) | S |
| Voluntary cap | RM100,000.00 a year, shared across i-Simpan, i-Saraan, i-Saraan Plus, i-Suri, Akaun Persaraan Top-Up. Whether i-Topup counts: still NC | PS, R, G (cap itself confirmed by MOF, from 1 Jun 2023; checked 2026-12-12) |

## 2. Account structure

### 2.1 Accounts and what each can be used for

| Account (KWSP BM name) | Who has it | Share of contributions | Withdrawable for | Conf. |
|---|---|---|---|---|
| Akaun Persaraan (was Akaun 1) | Under 55 | 75% | Not before 55, except full withdrawals: incapacity, death, leaving the country, pensionable employee. Up to 30% of the amount above Basic Savings can move to approved unit trusts (i-Invest, §5.1) | PS, R |
| Akaun Sejahtera (was Akaun 2) | Under 55 | 15% | Housing (buy, build, reduce or redeem loan, monthly instalment), education, health (critical illness, also for family), i-Lindung insurance/takaful premiums, Haji, age 50 (once, at 50 to 54) | PS |
| Akaun Fleksibel (new, "Akaun 3") | Under 55 | 10% | Anything, any time. Minimum RM50.00, no maximum. Once approved it can't be cancelled | PS, S, G (checked 2026-12-12: minimum RM50.00 in MOF's July 2026 written reply via Berita Harian; "no maximum" from a KWSP officer quoted by Utusan, May 2024, who called a RM250.00-a-day limit untrue) |
| Akaun 55 | 55 and over | Receives the three balances at 55 | Any time from 55: full, partial (no minimum stated) or monthly (i-Emas) | PS |
| Akaun Emas | 55 and over | 100% of contributions from 55 | From 60: full, partial or monthly (minimum RM100.00 a month for at least 12 months) | PS |

Notes:
- Full withdrawals that empty every account: incapacity (Pengeluaran Hilang Upaya), death (Pengeluaran Kematian), leaving the country (Pengeluaran Meninggalkan Negara) and pensionable employee (Pengeluaran Pekerja Berpencen). KWSP's BM terms page lists these as "Kesemua Akaun". **PS**
- Monthly housing instalment withdrawals must end before 55, so the last application age is 54 years 6 months. Buying a house needs at least RM500.00 in Akaun Sejahtera. **PS**
- Age 50 withdrawal: once only, ages 50 to 54, part or all of Akaun Sejahtera. **PS, G** (MyGOV portal "Persaraan pencarum KWSP": "Permohonan boleh dibuat sekali sahaja. Berumur antara 50-54 tahun", https://www.malaysia.gov.my/my/categories/persaraan/persaraan-pencarum-kwsp, checked 2026-12-12)
- Haji: from 1 January 2026, the lower of RM10,000.00 (was RM3,000.00) or the Akaun Sejahtera balance, for members selected by Tabung Haji. The Tabung Haji balance statement is no longer needed. Budget 2026 measure (10 Oct 2025). **S, G**, upgraded checked 2026-12-12: Berita Harian (Dec 2025), Sinar Harian (https://www.sinarharian.com.my/article/762401/suara-sinar/analisis-sinar/kwsp-naikkan-had-pengeluaran-haji-permudah-persiapan-jemaah), RTM (https://berita.rtm.gov.my/?p=187390), Bernama 31 Dec 2025 (https://www.bernama.com/en/general/news.php?id=2507725).
- Budget 2027 (proposal, not law): under-55s may pay MediAsas premiums from Akaun Sejahtera. Already recorded in `epf.md` §4. **R**
- A KWSP page for non-Malaysian employees says age 50/55/60 withdrawals open to them "from 31 October 2026". **PS**, not checked further.
- A minimum of RM1,000.00 must remain in Akaun 55 or Akaun Emas when a member aged 55 or over invests through i-Invest. Round 2 found this rule only in i-Invest material (Eastspring https://www.eastspring.com/my/funds/i-invest , Kenanga https://kenangainvestors.com.my/epf-members-investment-scheme-investment-eligibility). No source ties it to ordinary age 55 or 60 withdrawals; those only mention the i-Emas minimum of RM100.00 a month. Treat it as an i-Invest rule. **S**, partly resolved, checked 2026-12-12. Whether it also applies to other withdrawals: **NC**.
- Withdrawals of savings above RM1 million: threshold RM1.1 million in 2026, RM1.2 million in 2027, RM1.3 million in 2028. Already in `epf.md` §4. **R**

### 2.2 The one-time opening transfer to Akaun Fleksibel (closed)

Open from 11 or 12 May to 31 August 2024, once, via i-Akaun or kiosks. It can no longer be chosen (closed from 1 September 2024). **PS**

| Akaun Sejahtera balance on 11 May 2024 | Moved to Fleksibel | Moved to Persaraan | Stayed in Sejahtera |
|---|---|---|---|
| RM1,000.00 or less | All of it | Nothing | Nothing |
| Above RM1,000.00, below RM3,000.00 | RM1,000.00 | Nothing | The rest |
| RM3,000.00 or more | 10/30 | 5/30 | 15/30 |

Source: KWSP "A Quick Guide to EPF Account Restructuring" (**PS**). Take-up: 4.1 million members moved RM14.5 billion; RM5.12 billion went to Akaun Persaraan by 24 Jun 2024 (**S**, MOF and Malay Mail).

Why it matters for a calculator: a member's Fleksibel balance today can include a 2024 lump sum, not only 10% of contributions since then. So **don't derive Fleksibel from salary history; ask for the balance.**

### 2.3 Moving money between accounts

- From Fleksibel to Persaraan or Sejahtera, and from Sejahtera to Persaraan: allowed. Nothing can move out of Persaraan. A moved amount can't be moved back. Done in the i-Akaun app, the i-Akaun web portal or a kiosk (SST). Dividend is not affected. **PS, S**, checked 2026-12-12.
- **Both kinds exist** (Corrected 2026-12-12, was NC): a **one-off transfer** of any part of the current balance, and a **recurring transfer** of a chosen percentage of new contributions. Source: KWSP "Pindah Simpanan Antara Akaun KWSP Anda" page, search extract (https://www.kwsp.gov.my/en/member/account-centre/transfer-savings, **PS**); KWSP's official X account, 26 Jan 2026: "Kini anda boleh memindahkan sebahagian simpanan Akaun Fleksibel ke Akaun Persaraan atau Akaun Sejahtera" (https://x.com/KWSPMalaysia/status/2015664620539928972, **PS**); DuitMap guide gives a start date of 19 April 2025 (https://duitmap.my/artikel/panduan-gaji/kwsp-3-akaun, **S**). Start date: 2025 FAQ (30 Apr 2025) and DuitMap suggest April 2025; KWSP's X post suggests January 2026 promotion. Exact launch date **NC**, but it is live in 2026.
- Nothing can move into Fleksibel from the other accounts any more. **PS**
- For a calculator: a member's Persaraan and Sejahtera balances can grow above their 75% and 15% shares through these transfers. Another reason to ask for each balance, not derive it.

### 2.4 How much is in Fleksibel nationally (context only)

RM19.87 billion withdrawn by 5.5 million members, RM14.36 billion left, as of 31 May 2026 (MOF via NST, **S**). About 63% of eligible members had not withdrawn (KWSP research report, April 2026, **S**). About 4.7 million had less than RM50.00 in Fleksibel (The Star, July 2026, **S**).

## 3. Voluntary and non-employee routes

All are in `epf.md` §7 with more detail; this table is the "what you own" view.

| Scheme (KWSP name) | For whom | Govt incentive | Cap | Goes into | Conf. |
|---|---|---|---|---|---|
| i-Simpan (was Self Contribution / Caruman Pilihan Sendiri, effective 1 Jan 2026) | Citizens and PRs under 75 | None | Minimum RM1.00; shared RM100,000.00 a year | Under 55: 75/15/10 split (S, from KWSP's 2024 statement on Self Contribution). From 55: Akaun Emas (PS) | PS, S |
| i-Topup (was Voluntary Excess, effective 1 Jan 2026) | Employees and/or employers, citizens and non-citizens under 75 | None | Rounded up to the next ringgit. Whether it shares the RM100,000.00 cap: KWSP conflicts (R); still NC after round 2 | Same split as mandatory contributions (inferred, NC) | PS, R, S |
| i-Saraan | Self-employed and gig workers, citizens, under 60 | 20% of contributions (15% in 2024, 20% from 1 Jan 2025) | RM500.00 a year, RM5,000.00 lifetime (counted from 2024) or age 60 | Own payment: 75/15/10 under 55. Incentive: Akaun Persaraan under 55, Akaun Emas from 55, credited twice a year (S, 2024 explainer) | PS, S |
| i-Saraan Plus (from 1 Jan 2026) | E-hailing and p-hailing drivers, citizens under 60, via platform | 20% | RM600.00 a year (reached at RM3,000.00 paid in), RM6,000.00 lifetime or age 60 | NC | PS, G |
| i-Suri | Women (housewives) registered in eKasih by 30 Nov of the year before, citizens, up to 60 from 2026 | 50% | RM300.00 a year, RM3,000.00 lifetime | NC | PS, S |
| Akaun Persaraan Top-Up (BM name NC; candidate "Caruman Penambahan Simpanan Akaun Persaraan") | Paid by anyone (member or not, registered with Borang KWSP 3B) for a spouse, parent or child | None | Shared RM100,000.00 | Recipient's Akaun Persaraan. Recipient must be under 55 (S). A different route, "Carum untuk ahli lain" in i-Akaun, is reported to split 75/15/10 (S, NC) | S |

Round 2 sources for this table (checked 2026-12-12):
- Renaming: Bernama, 31 Dec 2025, "EPF is also introducing i-Simpan for self-contribution and i-Topup for voluntary excess" (https://www.bernama.com/en/general/news.php?id=2507725); The Star, 1 Jan 2026 (https://www.thestar.com.my/news/nation/2026/01/01/new-epf-policy-changes-will-take-effect-from-today). **Corrected 2026-12-12**: the announcement found in press is dated 31 December 2025. The "5 Dec 2025" date came only from a KWSP URL snippet in round 1 and no press report of that date was found. Effective date 1 Jan 2026 is confirmed.
- i-Saraan 20%: The Star, 14 Mar 2025 (https://www.thestar.com.my/news/nation/2025/03/14/epfs-i-saraan-sees-significant-growth); Malay Mail, 13 Mar 2025 (https://www.malaymail.com/news/malaysia/2025/03/13/amir-hamzah-i-saraan-contributions-surge-to-rm26b-in-2024-government-incentives-jump-to-rm1148m/169456). Both quote MOF: raised from 15% to 20%, effective 1 Jan 2025, under 60. Caps RM500.00 and RM5,000.00 repeated by Bernama 31 Dec 2025.
- i-Saraan Plus: MOF Manfaat portal (https://manfaat.mof.gov.my/bantuan/KWSP-003): "insentif Kerajaan sebanyak 20% daripada caruman sukarela, sehingga RM600 setahun", lifetime RM6,000.00 or age 60. Bernama 31 Dec 2025 and RTM (https://berita.rtm.gov.my/nasional/senarai-berita-nasional/senarai-artikel/kenaikan-gaji-minimum-tingkatkan-simpanan-kwsp/) give the same caps. **G, S**.
- i-Suri: Berita Harian, Dec 2025 (https://www.bharian.com.my/amp/berita/nasional/2025/12/1491277/bhplus): "50 peratus ... had RM300 setahun dan RM3,000 seumur hidup"; Bernama and The Edge, 31 Dec 2025: age 55 to 60. Conflict: MyGOV's i-Suri page (https://www.malaysia.gov.my/en/personas/women/bantuan-dan-kemudahan-khas-wanita/epf-i-suri), updated 13 Mar 2026, still says "under 55". Treat 60 as current (two news sources quoting KWSP), MyGOV as stale.
- Shared cap: MOF press citation (https://mof.gov.my/portal/ms/berita/akhbar/872-000-ahli-kwsp-buat-caruman-sukarela-setakat-ogos-2024-lim): RM100,000.00 a year from 1 Jun 2023; The Star, 7 Jul 2026 (https://www.thestar.com.my/news/nation/2026/07/07/better-prepared-for-retirement). Scheme list from StashAway (S). i-Topup inclusion: no source either way.
- Top-Up BM name and Borang 3B: search extract only, source page not identified. **NC**.

Other points:
- **Only one of i-Saraan and i-Saraan Plus pays in a year**; lifetime room counts incentives since 2024. **R**
- **Foreign workers** (Part F, 2%/2% from October 2025 wages): can use i-Topup but not i-Simpan or i-Saraan. Account closes after a leaving-the-country withdrawal. **R**
- **Auto Simpan**: a recurring monthly i-Simpan by DuitNow Autodebit, set up in i-Akaun under "Tambah Simpanan". **S**
- **Automatic membership at 18** (Budget 2027, proposal, no date). **R**
- Budget 2027's annex groups i-Saraan and i-Suri with "up to RM600 a year". KWSP's i-Saraan page still said RM500.00. Keep separate caps. **R**

### 3.1 Conventional or Syariah savings

- Two types: Simpanan Konvensional and Simpanan Shariah. The choice covers the whole account, not single sub-accounts (inferred from KWSP wording, NC).
- Switching to Syariah is **one-way**: no return to Konvensional after the effective date. It can be cancelled before that date (online only once). **PS, S** (one-way rule also reported since 2016, with KWSP's reason that Shariah-compliant money can't become conventional again: The Sun 2016, The Edge "Simpanan Shariah: switch or not switch"; checked 2026-12-12)
- Since 1 April 2025 the switch takes effect on the first day of the next month (before: 1 January of the next year). A 7-day grace period applies: an opt-in on 15 April 2025 took effect 1 May 2025; one on 25 April 2025 took effect 1 June 2025. **PS, S**, checked 2026-12-12: The Star, 10 Jan 2025 (https://www.thestar.com.my/news/nation/2025/01/10/greater-flexibility-for-simpanan-shariah-holders-from-april-1-says-epf); Bernama (https://www.bernama.com/lite/news.php?id=2381033).
- Konvensional has a legal minimum dividend of 2.50% a year (EPF Act 1991 s.27). Syariah has no minimum. **PS**
- Budget 2027 (proposal): Syariah members may pay zakat straight from dividends. **R**

## 4. Dividends

| Point | Answer | Conf. |
|---|---|---|
| Rate across accounts | Same rate on Persaraan, Sejahtera and Fleksibel (and by extension Akaun 55 and Emas, NC) | PS |
| Method | Modified Aggregate Daily Balance. A month's contribution earns from the last day of that month to 31 December. Withdrawals stop earning from the withdrawal date | PS |
| When credited | Once a year, after declaration (Feb to early Mar), dated to the year just ended. 2025: 6.15% / 6.15%, declared 28 Feb 2026, credited by 1 Mar 2026 | PS, R |
| Konvensional vs Syariah | Declared separately. Equal in 2024 and 2025, Syariah lower in 2017 to 2023 | R |

One KWSP overview page says dividends are on "savings as at 1 January". That conflicts with the daily-balance method on the dividend page. Treat the daily-balance method as the rule (**PS**, conflict noted). Round 2 (checked 2026-12-12) found no news or KWSP extract repeating the "1 January" wording; secondary explainers describe a daily balance from 1 January to 31 December. Whether the overview page still says it: **NC**, owner to check.

## 5. Other KWSP products and features

### 5.1 i-Invest (Members Investment Scheme, Skim Pelaburan Ahli)

- Under 55: up to **30% of (Akaun Persaraan minus Basic Savings for your age)**, minimum RM1,000.00, into EPF-approved unit trust funds from appointed fund managers. Below Basic Savings, no investment allowed. Based on the 2026 Basic Savings table (RM270,000.00 at 60). **PS, S**, checked 2026-12-12: KWSP's own investment calculator states "(balance in Akaun Persaraan minus Basic Savings) x 30%", minimum RM1,000.00 (https://secure.kwsp.gov.my/member/calculator/withdrawal/investment?lang=en, search extract); Hong Leong Asset Management FAQ (https://hlam.com.my/faq/); Berita Harian Jan 2026 says scheme eligibility is aligned with Basic Savings from 2026.
- 55 and over: can use Akaun 55 or Akaun Emas, keeping at least RM1,000.00 in the account. **PS, S** (Eastspring, Kenanga; checked 2026-12-12)
- Sales charge capped at 3% (agent) or 0.5% (online via i-Invest). **S**
- Not for PRS (Private Retirement Schemes). PPA's PRS FAQ: "Members are not permitted by law to withdraw from EPF to contribute to the PRS." **P** (ppa.my, read 2026-12-12)
- Status: active in 2026. Current approved fund list and number of funds: **NC** (189 funds in April 2024, NST).
- Money stays retirement money: redemptions go back to the EPF account. Confirmed for ASNB funds: for units bought through the scheme, "redemption proceeds will be returned to EPF, not to the unitholder" (asnb.com.my/redemption, read 2026-12-12, **P**). ASNB fixed-price funds open to the scheme: ASB 2, ASB 3 Didik, ASM 2 Wawasan, ASM 3 (not ASB or ASM). Other fund managers: **NC**.
- For "what you own": the units are held by the fund manager and **may not show in the i-Akaun balance** (**NC**). A person could count them twice or miss them. Round 2 (checked 2026-12-12): NST and Borneo Post (Oct 2021) report that the i-Invest platform inside the i-Akaun portal gives a consolidated view of the member's unit trust holdings, with cost and performance (https://www.nst.com.my/amp/business/home/2021/10/739526/epf-members-can-now-purchase-eight-unit-trust-funds-i-invest). So the holdings are visible in the i-Invest section. Whether they are added to the savings balance on the home screen: still **NC**.

### 5.2 i-Lindung (Member Protection Plan)

Buy life or critical illness insurance/takaful in i-Akaun, paid yearly from Akaun Sejahtera (under 55) or Akaun Emas (55+). Can cover spouse and children (Phase 2). Pure protection, no cash value. Premiums qualify for life insurance relief (RM3,000.00 slot), subject to LHDN. Budget 2026 said it would extend to health insurance/MHIT; launch **NC**. **PS**

Not an asset. For a net-worth view it is spending out of Sejahtera.

### 5.3 Nomination (Penamaan)

Form KWSP 4 (or online): names beneficiaries (non-Muslims) or executors/administrators (Muslims) for savings at death. Without one, next of kin apply under "death withdrawal without nomination". Non-citizens can nominate only if registered before 1 Aug 1998. **PS, R**

Not a value. Could be an education note only.

### 5.4 i-Akaun

KWSP's app and web portal. Shows per-account balances and the annual statement (Penyata Ahli); also on kiosks (SST). First use on a new device has a 12-hour cooling-off. **PS, S**

### 5.5 Not found

- "Pelan Pengeluaran Kecil": no such KWSP product found. The closest are i-Emas monthly payments and partial withdrawals at 55 and 60.
- "i-Sejahtera" as an insurance product: not found. i-Lindung is the KWSP insurance feature.

### 5.6 RIA framework (benchmarks, from 1 Jan 2026)

Already in `epf-account-rules-for-projection.md` §1 and §5. BM names:

| English | KWSP BM | At 60 | Conf. |
|---|---|---|---|
| Basic Savings | Simpanan Asas | RM270,000.00 in 2026, rising RM30,000.00 a year to RM390,000.00 in 2030 | R |
| Adequate Savings | Simpanan Mencukupi | RM650,000.00 | R, S |
| Enhanced Savings | Simpanan Dipertingkatkan (some outlets write "Dipertingkat") | RM1,300,000.00 | S, spelling NC. Round 2 (checked 2026-12-12): both spellings still appear in press. Utusan, Jan 2026, quotes "Simpanan Dipertingkatkan (RM1.3 juta)" (https://www.utusan.com.my/nasional/2026/01/rangka-kerja-ria-isyarat-amaran-kepada-system/); Berita Harian Jan 2026 and RTM use "Dipertingkat". No KWSP page seen. |
| Retirement Income Adequacy framework | Rangka Kerja Kecukupan Pendapatan Persaraan (RIA) | | S |

These are from KWSP, a named public body, with a date, so they can be benchmarks.

## 6. Past emergency withdrawals

| Scheme | When | Limit | Taken from | Total |
|---|---|---|---|---|
| i-Lestari | Apr 2020 to Mar 2021 | RM500.00 a month, up to 12 months | Akaun 2 | About RM20 billion (RM19.45 billion approved by Mar 2021) |
| i-Sinar | Dec 2020 to Jun 2021 | Up to RM10,000.00 (category 1) or more (category 2) | Akaun 1 | RM52.48 billion approved by Mar 2021 |
| i-Citra | Jul 2021 onward | RM5,000.00, paid RM1,000.00 a month | Akaun 2 first, then Akaun 1 | RM19.1 billion approved by 4 Aug 2021 |
| Pengeluaran Khas 2022 | Apr 2022 | RM10,000.00, minimum RM50.00 | Akaun 2 first, then Akaun 1 | Total NC |

Confidence **S** for totals. Dates and limits for i-Lestari and i-Sinar are from general press knowledge, not re-checked today (**NC**). The first three together: RM101 billion, 7.34 million members (58% of under-55s), per MOF written reply March 2022. A combined "RM145 billion" for all four is widely quoted but **not confirmed** in this session. MOF also said 6.1 million under-55s (48%) had less than RM10,000.00 at 31 Dec 2021.

What this means: those withdrawals came mostly out of Akaun 1 and 2, so many members' Akaun Persaraan is far below Basic Savings. The 2024 Akaun Fleksibel was the government's replacement for ad hoc withdrawals. **Nothing similar is active or announced for 2026-2027.** Budget 2027 has no special withdrawal (`epf.md` §4 read the speech). **R, S**

## 7. Tax relief and PCB

Full rules in `pcb.md` and `data/tax-ya2026.json` (`epf` and `lifeInsurance` rows). Summary:
- s.49(1)(b): EPF (mandatory plus voluntary) up to RM4,000.00 a year.
- s.49(1)(a): life insurance/takaful or extra voluntary EPF up to RM3,000.00. Combined cap RM7,000.00.
- Voluntary EPF counts (i-Simpan, i-Topup employee share). In PCB it goes through TP1 C11(a) as LP1. **R**
- i-Lindung premiums paid from Akaun Sejahtera count in the RM3,000.00 slot, per KWSP, subject to LHDN. **PS**
- Topping up a spouse, parent or child (Akaun Persaraan Top-Up): no source found giving the payer relief. **NC**
- i-Saraan, i-Suri and the government incentive amounts: relief for the member's own contribution is likely under s.49(1)(b) as EPF, **NC**. The incentive itself is not the member's payment.
- YA2027: Budget 2027 proposes self relief RM9,000.00 to RM12,000.00. **Not law.** No change to the EPF relief proposed; repo keeps it "carried forward, unconfirmed" in `data/tax-ya2027-proposed.json`. **R**

## 8. For the calculator

### 8.1 What a person can read off i-Akaun

| Value | Where | Notes |
|---|---|---|
| Balance per account (Persaraan, Sejahtera, Fleksibel; or Akaun 55, Emas) | i-Akaun home and statement | Each account shown on its own line: likely. Round 2 (checked 2026-12-12): SAYS's i-Akaun guide says the full view with all three account balances is in i-Akaun, and statements from May 2024 show the accounts (https://says.com/my/lifestyle/epf-i-akaun-online, S). No KWSP user guide or screenshot found. Owner to confirm (see `epf-account-rules-for-projection.md` short answer 4) |
| Total savings | i-Akaun | Sum of the above |
| Savings type (Konvensional or Shariah) | i-Akaun profile/statement | NC where exactly |
| Contributions by month (employer and employee shares) | Statement | Mandatory and voluntary may be listed separately, NC |
| Dividend credited per account per year | Annual statement (Penyata Tahunan) | |
| Withdrawals | Statement | |
| Unit trust units (i-Invest) | Fund manager's statement, not i-Akaun (NC) | |

### 8.2 Values per item

| Item | Values it needs | Source of value | Required? |
|---|---|---|---|
| Akaun Persaraan | Balance (RM), as-at date | i-Akaun | Yes, under 55 (already used by the projection) |
| Akaun Sejahtera | Balance, as-at date | i-Akaun | Yes, under 55 |
| Akaun Fleksibel | Balance, as-at date | i-Akaun | Yes, under 55 |
| Akaun 55 | Balance, as-at date | i-Akaun | Yes, 55 and over |
| Akaun Emas | Balance, as-at date | i-Akaun | Yes, 55 and over |
| Savings type | Konvensional or Syariah | i-Akaun | Yes (already an Option in CONTEXT.md) |
| Age | Years (or date of birth) | Details | Yes (already in Details) |
| Mandatory contribution | Derived from salary | Breakdown | No input |
| Voluntary monthly amount | RM per month, which scheme (i-Simpan, i-Topup, i-Saraan, i-Suri) | User | Optional |
| Government incentive | Derived: scheme rate and cap | Calculated | No input |
| i-Invest holdings | Current value (RM), as-at date | Fund statement | Optional, separate line |
| Citizenship | Citizen, PR, non-citizen | Details | Only if voluntary schemes are shown (eligibility) |

### 8.3 Suggested minimal input set

1. Age (have it).
2. One balance per account that exists at that age: three under 55, two from 55.
3. One "as at" date for all balances (default: today).
4. Conventional or Syariah (have it as an Option).
5. Optional: voluntary amount per month.

Ask for per-account balances, not a total. The Fleksibel share can't be derived from salary history (§2.2), and the projection already uses Persaraan alone (ADR-0007).

### 8.4 Locked vs accessible (net-worth view)

| Account | Liquidity label | Why |
|---|---|---|
| Akaun Fleksibel | Accessible now | Any time, minimum RM50.00 |
| Akaun Sejahtera | Accessible for set purposes | Housing, education, health, Haji, age 50 |
| Akaun Persaraan | Locked until 55 | Except incapacity, death, leaving the country |
| Akaun 55 | Accessible now | From 55; RM1,000.00 floor applies to i-Invest (S); other uses NC |
| Akaun Emas | Locked until 60 | |
| i-Invest units | Locked (returns to EPF) | NC |

All of it belongs to the member (and passes on death), so all counts as owned. Only the access differs. Wording must describe access, not suggest using it (ADR-0001).

## 9. Malay names (KWSP's own wording where found)

| English | KWSP BM | Conf. |
|---|---|---|
| EPF | KWSP (Kumpulan Wang Simpanan Pekerja) | PS |
| Retirement / Wellbeing / Flexible account | Akaun Persaraan / Akaun Sejahtera / Akaun Fleksibel | PS |
| Account 55, Emas account | Akaun 55, Akaun Emas | PS |
| Conventional / Shariah savings | Simpanan Konvensional / Simpanan Shariah | PS |
| Account restructuring | Penstrukturan Semula Akaun | PS |
| Initial amount transfer | Pindahan amaun permulaan | S |
| Self contribution (old name) | Caruman Pilihan Sendiri (now i-Simpan). "Caruman Sukarela" is the general term for voluntary contribution, NC as a product name | S |
| Voluntary contribution (general) | Caruman sukarela | S |
| Basic / Adequate / Enhanced Savings | Simpanan Asas / Simpanan Mencukupi / Simpanan Dipertingkatkan | R, S |
| Members Investment Scheme | Skim Pelaburan Ahli | PS (2019 BM leaflet title) |
| Age 50 / 55 / 60 withdrawal | Pengeluaran Umur 50 / 55 / 60 | PS |
| Incapacity / death / leaving country withdrawal | Pengeluaran Hilang Upaya / Kematian / Meninggalkan Negara | PS |
| Health withdrawal | Pengeluaran Kesihatan | PS |
| Housing withdrawal | Pengeluaran Perumahan | S |
| Education withdrawal | Pengeluaran Pendidikan | S |
| Haji withdrawal | Pengeluaran Haji | S |
| Special withdrawal 2022 | Pengeluaran Khas | S |
| Nomination | Penamaan | PS |
| Member statement | Penyata Ahli | S |
| Dividend | Dividen | PS |

Product names (i-Simpan, i-Topup, i-Saraan, i-Saraan Plus, i-Suri, i-Invest, i-Lindung, i-Emas, i-Akaun) are the same in both languages.

## 10. Open questions

1. Does i-Akaun show each account's balance on its own line on the home screen and statement? (Owner can check their own app.)
2. Do i-Invest unit trust holdings appear in i-Akaun, or only in the fund manager's statement?
3. ~~Is the Fleksibel-to-Persaraan/Sejahtera transfer a one-off or repeatable, and is it live?~~ Answered 2026-12-12: both one-off and recurring exist, and it is live (§2.3). Exact launch date still open.
4. How are i-Saraan, i-Suri incentives and i-Topup amounts split across accounts? Round 2: i-Saraan incentive goes to Akaun Persaraan under 55 (S, 2024). i-Suri and i-Topup still open.
5. Does i-Topup share the RM100,000.00 cap? (KWSP conflicts, `epf.md` §7.)
6. Does the RM1,000.00 floor apply to all Akaun 55 and Akaun Emas withdrawals, or only i-Invest? Round 2: found only for i-Invest (§2.1 notes).
7. Exact BM spelling: "Simpanan Dipertingkatkan" or "Dipertingkat"; BM name of Akaun Persaraan Top-Up.
8. Total of all four 2020-2022 special withdrawals (the "RM145 billion" figure).
9. Tax relief for the payer of a family Akaun Persaraan Top-Up.
10. Does the "What you own" view need non-citizen rules (account closes on leaving)?

## Sources (all checked 2026-12-11 via search snippets unless marked)

KWSP (primary, snippet only):
- Account restructuring: https://www.kwsp.gov.my/en/member/account-centre/account-restructuring
- Quick guide to restructuring: https://www.kwsp.gov.my/en/w/article/account-restructuring-guide
- Restructuring FAQ (EN/BM): https://www.kwsp.gov.my/documents/d/guest/account-restructuring-faq-en , https://www.kwsp.gov.my/documents/d/guest/account-restructuring-faq-bm
- Sub-account transfer FAQ (30 Apr 2025): https://www.kwsp.gov.my/documents/d/guest/faqs_pindahan_sub-akaun_external_en-1
- Akaun Fleksibel withdrawal: https://www.kwsp.gov.my/en/member/life-stages/akaun-fleksibel-withdrawal
- Akaun Fleksibel dividend: https://www.kwsp.gov.my/en/w/article/akaun-fleksibel-dividend
- Age 55 and 60 withdrawal: https://www.kwsp.gov.my/en/member/life-stages/age-55-60-withdrawal
- Life-stage withdrawals: https://www.kwsp.gov.my/en/member/life-stages
- Education withdrawal: https://www.kwsp.gov.my/en/member/life-stages/education-withdrawal
- Housing: https://www.kwsp.gov.my/en/member/house-withdrawal/buy-house , https://www.kwsp.gov.my/en/member/house-withdrawal/loan-instalment
- Terms and conditions (EN/BM): https://www.kwsp.gov.my/en/others/terms-and-conditions , https://www.kwsp.gov.my/ms/lain-lain/terma-dan-syarat
- i-Simpan: https://www.kwsp.gov.my/en/member/savings/self-contribution
- i-Topup: https://www.kwsp.gov.my/en/member/savings/voluntary-excess
- Rebranding (5 Dec 2025): https://www.kwsp.gov.my/en/w/corporate/featured/rebranding-of-epf-products
- i-Saraan: https://www.kwsp.gov.my/en/member/savings/i-saraan
- i-Saraan Plus: https://www.kwsp.gov.my/en/member/savings/i-saraan-plus
- i-Suri: https://www.kwsp.gov.my/en/member/savings/i-suri
- 2026 enhancements: https://www.kwsp.gov.my/en/w/featured-news-7

Opened directly in the 2026-12-12 verification pass (not KWSP):
- PPA, PRS FAQs: https://www.ppa.my/about-prs/prs-faqs/
- ASNB, Redemption / Withdrawal: https://www.asnb.com.my/redemption ; fund pages such as https://www.asnb.com.my/product/amanah-saham-bumiputera-2
- Simpanan Shariah: https://www.kwsp.gov.my/en/member/account-centre/simpanan-shariah
- Dividend page: https://www.kwsp.gov.my/en/others/resource-centre/dividend
- Member benefits: https://www.kwsp.gov.my/en/member/overview/benefits
- i-Invest: https://www.kwsp.gov.my/en/member/savings/i-invest
- Skim Pelaburan Ahli leaflet (BM): https://www.kwsp.gov.my/documents/20119/44713/A19_BM_Skim%20Pelaburan%20Ahli_CS6_006.pdf
- i-Lindung: https://www.kwsp.gov.my/en/member/healthcare/i-lindung
- i-Akaun Secure: https://www.kwsp.gov.my/en/member/kwsp-i-akaun/secure
- Non-Malaysian employees: https://www.kwsp.gov.my/en/employer/responsibilities/non-malaysian-citizen-employees

Round 2, checked 2026-12-12 (search extracts unless marked; Malay Mail, Bernama and RinggitPlus could not be opened):
- KWSP transfer-savings page: https://www.kwsp.gov.my/en/member/account-centre/transfer-savings
- KWSP on X, 26 Jan 2026: https://x.com/KWSPMalaysia/status/2015664620539928972
- KWSP i-Invest calculator: https://secure.kwsp.gov.my/member/calculator/withdrawal/investment?lang=en
- MOF Manfaat, i-Saraan Plus: https://manfaat.mof.gov.my/bantuan/KWSP-003
- MOF press citation, voluntary cap: https://mof.gov.my/portal/ms/berita/akhbar/872-000-ahli-kwsp-buat-caruman-sukarela-setakat-ogos-2024-lim
- MyGOV, KWSP retirement and age 50: https://www.malaysia.gov.my/my/categories/persaraan/persaraan-pencarum-kwsp
- MyGOV, i-Suri: https://www.malaysia.gov.my/en/personas/women/bantuan-dan-kemudahan-khas-wanita/epf-i-suri
- Bernama, 2026 enhancements (31 Dec 2025): https://www.bernama.com/en/general/news.php?id=2507725
- The Star, changes from 1 Jan 2026: https://www.thestar.com.my/news/nation/2026/01/01/new-epf-policy-changes-will-take-effect-from-today
- The Star, i-Saraan 20% (Mar 2025): https://www.thestar.com.my/news/nation/2025/03/14/epfs-i-saraan-sees-significant-growth
- The Star, Simpanan Shariah monthly (Jan 2025): https://www.thestar.com.my/news/nation/2025/01/10/greater-flexibility-for-simpanan-shariah-holders-from-april-1-says-epf
- Berita Harian, MOF reply on Fleksibel (Jul 2026): https://www.bharian.com.my/amp/berita/nasional/2026/07/1585627/ahli-kwsp-keluarkan-rm1987-bilion-daripada-akaun-fleksibel-setakat
- Sinar Harian, Haji RM10,000: https://www.sinarharian.com.my/article/762401/suara-sinar/analisis-sinar/kwsp-naikkan-had-pengeluaran-haji-permudah-persiapan-jemaah
- RTM, Haji RM10,000: https://berita.rtm.gov.my/?p=187390
- Utusan, RIA (Jan 2026): https://www.utusan.com.my/nasional/2026/01/rangka-kerja-ria-isyarat-amaran-kepada-system/
- NST, i-Invest consolidated view (Oct 2021): https://www.nst.com.my/amp/business/home/2021/10/739526/epf-members-can-now-purchase-eight-unit-trust-funds-i-invest
- Eastspring, i-Invest: https://www.eastspring.com/my/funds/i-invest ; Kenanga: https://kenangainvestors.com.my/epf-members-investment-scheme-investment-eligibility ; HLAM FAQ: https://hlam.com.my/faq/
- DuitMap, transfers from 19 Apr 2025: https://duitmap.my/artikel/panduan-gaji/kwsp-3-akaun
- SAYS, i-Akaun guide: https://says.com/my/lifestyle/epf-i-akaun-online

Secondary:
- Berita Harian, KWSP 2026 changes (Dec 2025): https://www.bharian.com.my/amp/berita/nasional/2025/12/1491277/bhplus
- SAYS, KWSP enhancements: https://says.com/my/berita/kwsp-umum-penambahbaikan-besar-dasar-produk-berkuat-kuasa-mulai-bulan-ini
- Utusan, no Fleksibel maximum: https://www.utusan.com.my/berita/2024/05/tiada-had-pengeluaran-akaun-3-kwsp/
- Sinar Harian, transfer totals: https://www.sinarharian.com.my/article/674174/berita/nasional/361-juta-ahli-kwsp-lakukan-pindahan-ke-akaun-fleksibel-berjumlah-rm1152-bilion
- NST, Fleksibel to May 2026: https://www.nst.com.my/amp/news/nation/2026/07/1485045/epf-members-withdrew-rm1987-billion-flexible-account-may
- Malay Mail, Fleksibel report (Apr 2026): https://www.malaymail.com/news/malaysia/2026/04/10/epf-nearly-two-thirds-of-members-havent-used-akaun-fleksibel-despite-rm166b-withdrawals/215816
- The Star, 4.7 million under RM50: https://www.thestar.com.my/news/nation/2026/07/10/about-47-million-members-had-less-than-rm50-in-their-akaun-fleksibel-says-finance-ministry
- Malay Mail, RM101 billion special withdrawals (Mar 2022): https://www.malaymail.com/amp/news/malaysia/2022/03/03/finance-ministry-epf-special-withdrawals-totalling-rm101b-benefitted-7.34-m/2045248
- MOF, i-Lestari and i-Sinar totals: https://www.mof.gov.my/portal/en/news/press-citations/rm19-45-bln-rm52-48-bln-withdrawals-from-i-lestari-and-i-sinar-approved-tengku-zafrul
- RinggitPlus, i-Citra RM19.1 billion: https://ringgitplus.com/en/blog/personal-finance-news/epf-rm19-1-billion-worth-of-i-citra-withdrawals-approved-as-of-4-august.html
- Malay Mail, 2022 Special Withdrawal: https://www.malaymail.com/amp/news/malaysia/2022/03/16/epf-application-for-rm10000-special-withdrawal-starts-from-april-1-2022/2047803
- The Sun, no more special withdrawals (date NC): https://thesun.my/?p=376820
- StashAway, voluntary schemes and Top-Up: https://www.stashaway.my/r/epf-voluntary-contribution-malaysia
- AJobThing, i-Simpan and Auto Simpan: https://www.ajobthing.com/resources/blog/i-simpan-epf-kwsp-how-it-works-how-employees-can-contribute
- Utusan, RIA tiers (BM): https://www.utusan.com.my/ekonomi/2024/12/kwsp-perkenal-tiga-tahap-simpanan-persaraan/
- SAYS, Budget 2027 summary: https://says.com/my/gomen/budget-2027-malaysia-cash-aid-tax-relief-wages-housing
