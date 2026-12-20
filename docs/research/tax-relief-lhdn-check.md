# Tax relief rules checked against LHDN and the Act (#296)

Checked 2026-12-12. This checks the relief, gift and rebate data in [data/tax-ya2025.json](data/tax-ya2025.json) and [data/tax-ya2026.json](data/tax-ya2026.json), and the open list in [tax-relief-page.md](tax-relief-page.md) ("What I couldn't verify"), against primary sources. **Research only.** No data file or code was changed.

## Short answer

- **Every cap, sub-cap and TP1 item in both year files matches the Act and LHDN.** No cap is wrong.
- **Six notes need fixing** (wording and legal references, not numbers): the first-home relief conditions, SSPN, the spouse note's subsection, the life-insurance child definition, the 7-year record rule (s.82A, not s.82), and the departure-levy limit. See "Corrections needed".
- **First-home relief covers Islamic home financing.** ITA s.2(7) applies every "interest" reference to Syariah profit. Co-borrowers share one cap in proportion to the interest each paid (s.46B(3)).
- **SOCSO and EIS RM350 with SKBBK is still open.** No LHDN document mentions SKBBK. PERKESO's site is blocked from this session.
- **Finance Bill 2026 is not on lom.agc.gov.my as an Act** as of today. YA2027 stays a proposal.
- **`annualTax()` gives the documented figures:** RM2,490, RM2,011.50, RM660 and RM200.

## Sources read

All fetched 2026-12-12 with curl and read with `pdftotext -layout`. Page numbers are the printed page numbers.

| Short name | Source |
|---|---|
| ITA | Income Tax Act 1967, LHDN online version as at 1 Jan 2026. [hasil.gov.my](https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf) |
| Act 874 | Finance Act 2025. [lom.agc.gov.my](https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3276537_BI/Act%20874%20-%20FINANCE%20ACT%202025.pdf) |
| TP1 2026 | Nota Penerangan Borang TP1 (2026). [hasil.gov.my](https://www.hasil.gov.my/wp-content/uploads/nota-penerangan-tp1-2026.pdf) |
| PR 7/2025 | Public Ruling 7/2025, Taxation of a Resident Individual Part I (5 Dec 2025). [hasil.gov.my](https://www.hasil.gov.my/wp-content/uploads/pr-7-2025.pdf) |
| PR 3/2023 | Ketetapan Umum 3/2023, Bahagian III (Malay). [hasil.gov.my](https://www.hasil.gov.my/wp-content/uploads/ku-3-2023-pencukaian-individu-bermastatutin-bahagian-iii-pengiraan-cukai-pendapatan-dan-cukai-kena-dibayar.pdf) |
| PCB 2026 | 2026 PCB computerised calculation specification. [hasil.gov.my](https://www.hasil.gov.my/wp-content/uploads/spesifikasi-kaedah-pengiraan-berkomputer-pcb-2026.pdf) |
| LHDN reliefs | Tax reliefs page, YA2025 table (English and Malay). [EN](https://www.hasil.gov.my/en/individu/pelepasan-cukai/), [MS](https://www.hasil.gov.my/individu/pelepasan-cukai/) |
| LHDN gifts | Derma / Hadiah page (Malay). [hasil.gov.my](https://www.hasil.gov.my/individu/derma-hadiah/) |
| LOM home | lom.agc.gov.my home page, latest Acts list. [lom.agc.gov.my](https://lom.agc.gov.my/) |

Refused by the proxy (not worked around): `ef.hasil.gov.my` (BE form and BE explanatory notes), `www.perkeso.gov.my` (SKBBK FAQ), `www.parlimen.gov.my` (bill status). Not found (404) on www.hasil.gov.my: the ITA as at 1 Jan 2025 and the 2025 TP1 notes at their guessed URLs.

## Relief by relief

Verdicts: **confirmed** (source says the same), **corrected** (source differs; fix listed below), **not found** (no primary source reached says it).

| Item | Repo says | Primary source says | Verdict |
|---|---|---|---|
| `self` | 9,000; s.46(1)(a); automatic | 9,000 (ITA s.46(1)(a), p.151) | confirmed |
| `disabledSelf` | 7,000; s.46(1)(e) | 7,000 further (ITA s.46(1)(e), p.153) | confirmed |
| `spouse` cap and refs | 4,000; s.45A(1)-(2), s.47(1)(a), (2)-(6); TP1 C10 | 4,000 (s.45A(1), p.150-151; s.47(1)(a), p.168). Spouse + alimony capped 4,000 (s.47(3)). Separate assessment: none (s.47(4)). TP1 C10 (TP1 2026 p.6) | confirmed |
| `spouse` note: foreign income rule | "s.45A(2), s.47(5)" | The wife's foreign-income bar is **s.47(6)**. s.47(5) is the "no total income" rule it limits (ITA p.169) | corrected |
| `disabledSpouse` | 6,000; s.45A(1), s.47(1)(b) | 6,000 further (s.45A(1); s.47(1)(b)) | confirmed |
| `children` | 2,000 / 8,000 / 8,000 / +8,000; 50% where two claim | s.48(2)(a) 2,000; (2)(b) 8,000; (3)(a)(i) four times; (3)(a)(ii) further 8,000; (4) 50% each; (5) child's own income bar (ITA p.169-172) | confirmed |
| `epf` | 4,000; s.49(1)(b); TP1 C11(a) | s.49(1)(b) 4,000, "voluntary or obligatory contribution to approved scheme" (p.173). TP1 C11(a) "Terhad RM4,000 termasuk KWSP wajib" (TP1 2026 p.7) | confirmed |
| `epf.section49Rule` | one RM4,000 for mandatory + voluntary; voluntary above it can use the RM3,000; total 7,000 | s.49(1)(a) 3,000 "premium ... for any insurance or any voluntary contribution ... to the Employees Provident Fund or for both"; (1)(b) 4,000; (1A)(a) total 7,000; (1A)(aa) voluntary EPF counted under (b) can't be counted again under (a) (p.172-173). TP1 2026 examples (Loga, Reza, Charlene, Sabrina) match the formula (p.7-8) | confirmed |
| `lifeInsurance` | 3,000; s.49(1)(a); C11(b); YA2026 adds child | s.49(1)(a); child's life from YA2026 by s.49(3A), inserted by Act 874 s.7 with effect from YA2026 (Act 874 s.3(1), p.6, 10) | confirmed |
| `lifeInsurance` note (YA2026): child criteria | "18+ unmarried in tertiary education" | s.49(5)(b): 18+, unmarried, in **full-time instruction at any university, college, school or similar establishment**; also (c) unmarried and serving articles or indentures (ITA p.176) | corrected |
| `prsDeferredAnnuity` | 3,000; s.49(1D)/(1E); C12; `validUntilYa` 2030 | 3,000 (s.49(1D), (1E), p.174; TP1 C12). The Act's text as at 1 Jan 2026 has **no end year**. LHDN's older tables say "until YA2025" | cap confirmed; 2030 not found |
| `educationMedicalInsurance` | 4,000; s.49(1B); C13 | 4,000 (s.49(1B)(a), (b), p.174; TP1 C13 heading). TP1 C13's last paragraph still says RM3,000 (TP1 2026 p.10), an old line the Act overrides | confirmed |
| `socsoEis` | 350; s.46(1)(n); C14 | 350, "contribution made or suffered ... to the Social Security Organization pursuant to [Act 4] or [Act 800]" (ITA p.158-159; PR 7/2025 para 6.10, p.31; TP1 C14, p.10) | confirmed |
| `socsoEis.skbbkInclusion` | open | No LHDN source mentions SKBBK | not found |
| `parentsMedical` | 8,000; check-up and vaccination sub-cap 1,000; C1 | s.46(1)(c), proviso (ca) NPRA vaccines, (e) 1,000 (ITA p.151-152); TP1 C1 (p.1-2) | confirmed |
| `supportingEquipment` | 6,000; s.46(1)(d); C2 | 6,000 (ITA p.152-153); TP1 C2 | confirmed |
| `educationSelf` | 7,000; upskilling 2,000 until YA2026; C3 | s.46(1)(f), upskilling "for years of assessment 2023, 2024, 2025 and 2026", 2,000 (ITA p.153) | confirmed |
| `medical` | 10,000; vaccination 1,000; dental 1,000; check-up etc 1,000; learning disability 6,000 (YA2025) / 10,000 (YA2026) | s.46(1)(g) 10,000; (g)(iii), (iv) 1,000 each; (h) 1,000 within the 10,000; (ha) 10,000 within the 10,000 (ITA p.154-157). (ha) raised from 6,000 by Act 874 s.6(a)(iii) from YA2026 (Act 874 s.3(1)). LHDN reliefs YA2025: learning disability "Restricted to RM6,000" | confirmed |
| `lifestyle` | 2,500; s.46(1)(p); C5 | s.46(1)(p), 2,500; internet "under that individual's name" (ITA p.160); warranty excluded (TP1 C5, p.4; PR 7/2025 para 6.11.1, p.32) | confirmed |
| `sports` | 1,000; s.46(1)(u); C6 | 1,000, self, spouse, child, parents (ITA p.163-164) | confirmed |
| `breastfeeding` | 1,000; not in the YA right after a claim | s.46(1)(q), proviso (b) (ITA p.160-161) | confirmed |
| `childcare` YA2026 | 3,000; TASKA/TADIKA to age 6; Act 506 centre to age 12 | s.46(1)(r) as substituted by Act 874 s.6(a)(iv), from YA2026 (ITA p.161-162; Act 874 p.7-8). TP1 C8 says age 12 for all (TP1 2026 p.5); the Act wins | confirmed |
| `childcare` YA2025 | 3,000; age 6 and below; note "2,000 permanent + 1,000 time-bound (YA2020-2027)" | LHDN reliefs YA2025: 3,000, age 6 and below. The pre-Act-874 text of s.46(1)(r) wasn't reachable | cap confirmed; split not found |
| `sspn` | 8,000 net; until YA2027; "either parent" | s.46(1)(k), YA2025-2027 (ITA p.158). (k)(ii): withdrawals for the child's higher education **don't** reduce the net. (k)(iii): a husband and wife assessed separately, only one may claim. (k)(iv): 8,000 however many children | corrected (note) |
| `evChargingCompost` | 2,500; EV YA2022-2027; compost YA2025-2027 once per 3 YAs; grinder/CCTV YA2026-2027 once per 2 YAs | s.46(1)(v), (1A) (ITA p.164-165; Act 874 s.6(a)(vi), (b), for YA2026-2027 only). (1A)(b): compost claimed once in YA2025, 2026 or 2027; (1A)(c): grinder/CCTV once in YA2026 or 2027. EV text covers YA2023-2027 | confirmed (see note on wording) |
| `firstHomeLoanInterest` caps | 7,000 up to RM500,000; 5,000 for RM500,001-750,000; s.46B; C16 | s.46B(2)(a) (ITA p.166-167); PR 7/2025 para 6.16.1 (p.42); TP1 C16 (p.10) | confirmed |
| `firstHomeLoanInterest` note | "SPA completed 1 Jan 2025 - 31 Dec 2027; 3 consecutive YAs from first interest payment; house not income-producing" | s.46B(1): **citizen** and resident; first residential property, **to be occupied as his place of residence, one unit**; SPA **executed** 1 Jan 2025 to 31 Dec 2027; no income from it. (2)(b) three consecutive basis years from the first interest. (3) co-borrowers apportion. (5) house, condo, apartment or flat (ITA p.166-168; PR 7/2025 para 6.16.2) | corrected (note) |
| `firstHomeLoanInterest.legalRefNote` | TP1 2026 says "Seksyen 46C"; Act wins | TP1 2026 C16 ends "Seksyen 46C [Baharu]" (p.12). The Act has s.46B only | confirmed |
| `tourismAdmission` (YA2026) | 1,000; s.46(1)(sa); YA2026 only; C17 | s.46(1)(sa) (ITA p.162); Act 874 s.6(a)(v) has effect for YA2026 only (Act 874 s.3(2), p.6); TP1 C17 (p.12) | confirmed |
| All `mtd.tp1Item` codes C1-C17 | as listed | Same item numbers and headings in TP1 2026 | confirmed |
| `giftDeductions.sharedCap` | 10% of aggregate income shared by s.44(6) approved bodies, (11B), (11C), (11D) | s.44(6) proviso: 10% for approved institutions, organisations, funds. (11B), (11C), (11D) each capped at 10% less what the others used (ITA p.131, 137-138). PR 7/2025 para 5.2 (p.3). LHDN gifts page lists (6), (11B), (11C) at 10% | confirmed |
| `giftDeductions.uncapped` | s.44(6) Government; (6A); (9); (11) | (6) no cap for Government, State, local authority; (6A) value set by Museums or Archives; (9) facilities for disabled persons; (11) paintings to galleries (ITA p.131-136) | confirmed |
| `giftDeductions.fixedCapsRm` | (8) library 20,000; (10) healthcare 20,000 | (8) "not exceeding twenty thousand ringgit"; (10) "shall not exceed twenty thousand ringgit" (ITA p.135-136) | confirmed |
| `giftDeductions.sharedCap.effectiveFromYa` 2020, Act 823 s.8 | as stated | Act 823 not read | not found |
| `rebates.individual` | 400 at chargeable ≤ 35,000; needs s.46(1)(a) | s.6A(2)(a) (ITA p.47) | confirmed |
| `rebates.spouse` | 400; s.47(1) or (2), or s.45A for a wife | s.6A(2)(b), (c) (ITA p.47) | confirmed |
| `rebates.zakatFitrah` | actual paid; s.6A(3) | zakat, fitrah or other obligatory Islamic dues paid in the basis year to a religious authority, with a receipt (ITA p.48) | confirmed |
| `rebates.departureLevyUmrah` | levy paid, own travel, by air, max 2 times, not hajj; rates 8/20/50/150 | s.6A(2A), (2B) (ITA p.47-48). PR 3/2023 para 5.5.3 rates match; para 5.5.4: for himself only, **two trips in a lifetime** (p.13) | corrected (wording) |
| `rebates.totalCap` | pooled under s.6A(4); excess lost | s.6A(4): if the rebates under (2), (2A) and (3) exceed tax charged, the excess is not paid or carried (ITA p.48). Rebates come before s.110 set-off and s.132/133 credit (s.6A(1)) | confirmed |

## The extra questions

**a. Islamic home financing.** Covered. s.46B speaks of "interest expended". ITA s.2(7) (p.35) says any reference to interest applies, mutatis mutandis, to "expenses incurred, in lieu of interest, in transactions conducted in accordance with the Syariah". So profit paid on Islamic home financing counts the same way. No LHDN example says so in words. Conditions for YA2025 and YA2026 are the same: citizen and resident; first residential property, one unit, lived in; SPA executed 1 Jan 2025 to 31 Dec 2027; no income from it; RM7,000 up to RM500,000, RM5,000 above that up to RM750,000, nothing above; three consecutive YAs from the year interest is first paid, with no choosing of years (PR 7/2025 para 6.16.2(d)).

**b. Co-borrowers.** Where two or more people can each claim for the same home and their interest together is more than the cap, each gets cap × (own interest ÷ everyone's interest) (s.46B(3); PR 7/2025 para 6.16.2(e) and Example 40: RM6,000 and RM6,500 of interest at a RM5,000 cap give RM2,400 and RM2,600). Below the cap, each claims their own interest. Under joint assessment, the electing spouse's interest is treated as the other's (s.46B(4); Example 41). PR 7/2025's own Example 40 is about siblings buying a house for their parents, which sits oddly with the "occupied as his place of residence" condition; the split rule is clear either way.

**c. SKBBK and the RM350.** Not settled. s.46(1)(n), PR 7/2025 para 6.10 and TP1 C14 all say "contribution ... to [SOCSO] pursuant to [Act 4] or [Act 800]", with no mention of SKBBK or LINDUNG 24 Jam. None of the LHDN documents read mention it. So the repo's reading (SKBBK is an Act 4 contribution, so it counts) still rests on the Act's wording alone. PERKESO's FAQ was blocked.

**d. s.49 wording.** Confirmed, as quoted in the table. One RM4,000 under s.49(1)(b) covers "any voluntary or obligatory contribution", so mandatory and voluntary EPF share it. s.49(1)(a) gives RM3,000 for insurance "or any voluntary contribution ... to the Employees Provident Fund or for both". s.49(1A)(a) caps the total at RM7,000; (1A)(aa) stops the same voluntary EPF being counted twice.

**e. The smaller points.**
- *Medical rider.* Confirmed in TP1 2026 C13 (p.9-10): a medical policy can be stand-alone or a rider; for a rider, only the rider's premium counts. Critical-illness cover packaged with the base policy: the whole rider premium counts. Packaged with life or personal-accident cover: 60% counts. Waiver-of-premium riders and travel medical insurance don't count.
- *Internet in own name.* Confirmed by the Act: s.46(1)(p)(iv), "monthly bill for internet subscription under that individual's name" (p.160).
- *Instalment or BNPL.* Not found. s.46(1)(p) allows "an amount expended ... in that basis year ... for the purchase", with receipts. No LHDN text says whether a phone on instalment counts in full in the purchase year or as paid. The EV item names hire-purchase on purpose (s.46(1)(v)(i)); the lifestyle item doesn't.
- *SSPN, both parents.* From YA2025, a husband and wife assessed separately can't both claim: only one, up to RM8,000 (s.46(1)(k)(iii); PR 7/2025 para 6.9.3-6.9.4 and Example 21, p.27-29). Divorced parents can each claim up to RM8,000 (Example 22). Under joint assessment the couple's deposits count as one person's, capped at RM8,000.
- *Records for 7 years.* The rule for anyone who must file is **s.82A(1)** (p.300): keep documents for seven years from the end of the YA. s.82(1) is the business-records rule. TP1 2026 p.1 tells employees to keep receipts for 7 years.

**f. Malay terms.** The BE form itself is on ef.hasil.gov.my, which the proxy refused. LHDN's own Malay pages and rulings use:
- *Pelepasan Cukai* for reliefs (reliefs page title). TP1 2026 calls each item a *potongan*.
- *Rebat* (individual menu) and *Rebat cukai* (PR 3/2023 para 5).
- *Derma / Hadiah* for gifts; "Derma/Hadiah wang kepada institusi/organisasi yang diluluskan"; "terhad kepada 10% daripada pendapatan agregat" (gifts page).
- *Jumlah Pendapatan* (PR 3/2023 para 3.2: aggregate income less losses, Schedule 4 and 4B spending and s.44 gifts) and *pendapatan bercukai* (PR 3/2023 para 4.3).
- *Pendapatan agregat* for aggregate income (gifts page heading).

So *hadiah/derma yang diluluskan*, *jumlah pendapatan*, *pendapatan bercukai*, *pelepasan* and *rebat* all match LHDN usage. LHDN writes "derma/hadiah" (derma first).

**g. Finance Bill 2026.** No record of it as an Act. lom.agc.gov.my's home page today lists the newest principal Acts as Act 887 (Statistics Act 2026), Act 888 (Social Work Profession Act 2026) and Act 889 (Cybercrimes Act 2026). No Finance Act 2026 is among them. The full Acts list loads through an encrypted request that I didn't decode, so this proves only that it isn't among the newest three. The Parliament site was blocked. YA2027 items stay proposals, not law.

## `annualTax()` run on the worked examples

Run through `src/breakdown/rules.ts` with a throwaway vitest file (deleted, not committed). Year 2026, single.

| Case | Input | Expected | Actual |
|---|---|---|---|
| Base | salary RM6,000/month, employeeEpf RM660 | RM2,490 | **RM2,490.00** (249000 sen) |
| With extras | same, extraRelief RM350 + 3,000 + 1,000 | RM2,011.50 | **RM2,011.50** (201150 sen) |
| Rebate line, chargeable RM36,000 | salary RM3,750, no EPF | RM660 | **RM660.00** |
| Rebate line, chargeable RM35,000 | same, extraRelief RM1,000 | RM200 | **RM200.00** |

The RM1,000 donation went in as `extraRelief`. A gift comes off before reliefs in law, but it lowers chargeable income by the same amount, so the tax is the same. One edge: at chargeable income RM35,000.01 the code still returns RM200, because it picks the bracket on the whole-ringgit part (as its comment says). In law RM35,000.01 "exceeds" RM35,000, so no rebate. It matters only for sen-level inputs; whether LHDN's BE rounds chargeable income to whole ringgit wasn't checked.

## Corrections needed

For a later build. Notes only; no cap or number changes.

1. `tax-ya2025.json` and `tax-ya2026.json`, `reliefs[id=spouse].note`: change "(s.45A(2), s.47(5))" to "(s.45A(2), s.47(6))".
2. Both files, `reliefs[id=firstHomeLoanInterest].note`: "Malaysian citizen and resident. First residential property, one unit, occupied as own home, no income from it. SPA executed 1 Jan 2025 - 31 Dec 2027. 3 consecutive YAs from the YA interest is first paid. Covers Islamic financing profit (s.2(7)). Co-borrowers split the cap by share of interest paid (s.46B(3))."
3. Both files, `reliefs[id=sspn].note`: "Net = deposits minus withdrawals in the year, but withdrawals for the child's higher education don't count (s.46(1)(k)(ii)). Husband and wife assessed separately: only one may claim (k)(iii); divorced parents each may. 8,000 however many children."
4. `tax-ya2026.json`, `reliefs[id=lifeInsurance].note`: replace the child criteria with "under 18 and unmarried; 18 or over, unmarried, in full-time instruction at a university, college, school or similar; unmarried and serving articles or indentures; or unmarried and disabled (s.49(5))".
5. Both files, `rebates.departureLevyUmrah.cap`: "not more than 2 times" becomes "not more than 2 times in a lifetime (PR 3/2023 para 5.5.4); not hajj; own travel by air; pooled under totalCap".
6. [tax-relief-page.md](tax-relief-page.md) §4 point 12 and its Sources list: "ITA s.82" becomes "ITA s.82A(1)".
7. Optional wording, both files, `reliefs[id=evChargingCompost].note`: "once per 3 YAs" and "once per 2 YAs" become "claimed once in YA2025-2027" and "claimed once in YA2026-2027", the Act's words (s.46(1A)(b), (c)).
8. Optional: [tax-relief-page.md](tax-relief-page.md) §4 point 5 says "SPA completed"; use "SPA signed" and add "Malaysian citizen".

## Still unverified

- **`prsDeferredAnnuity.validUntilYa` 2030.** The Act as at 1 Jan 2026 sets no end year in s.49(1D). LHDN's older tables said "until YA2025". The source for 2030 (likely Budget 2026) wasn't reopened, and no Finance Act text with 2030 was found. Either cite that source or drop the field.
- **SKBBK in the RM350.** No LHDN statement; PERKESO's site is blocked. Recheck the YA2026 BE notes and TP1 2027 notes when they come out.
- **YA2025 childcare split** ("2,000 permanent + 1,000 time-bound"). The pre-Act-874 text of s.46(1)(r) wasn't reachable (no ITA as at 1 Jan 2025 on hasil.gov.my). The RM3,000 cap is confirmed by LHDN's YA2025 table.
- **YA2025 `evChargingCompost.legalRef` "(1A)".** s.46(1A) was inserted by Act 874 for YA2026-2027, so YA2025 ran on the older text of s.46(1)(v), which I couldn't read.
- **Instalment and BNPL purchases** for lifestyle relief. No LHDN text.
- **The BE form's own Malay wording.** ef.hasil.gov.my was refused; the terms above come from LHDN's Malay web pages and PR 3/2023.
- **Finance Bill 2026.** Only lom's newest-Acts list was readable; the Parliament site was refused.
- **Act 823 s.8** as the start of the shared 10% gift cap. Not read.
