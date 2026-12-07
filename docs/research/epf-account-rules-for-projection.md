# EPF account rules for a projection to 60

Researched 2026-12-07 for issue #60. Builds on `epf.md` (§2 accounts, §4 Basic Savings) and `data/epf-basic-savings-by-age.json`.

Data: [`data/epf-basic-savings-at-60.json`](data/epf-basic-savings-at-60.json) holds Basic Savings at 60 by calendar year (§1) and the Adequate and Enhanced tiers (§5), with the source and the dates the yearly upkeep reads (#70).

> **Access caveat.** In this session `kwsp.gov.my`, `web.archive.org`, `archive.ph` and `malaysia.gov.my` could not be reached at all (DNS or proxy refusal), so **no KWSP page was re-read first-hand today**. The primary reading of KWSP's release is the one recorded in `epf.md` §4 (Wayback captures of 22 Feb 2026 and 8 Jul 2026, read 2026-11-05). Everything new here comes from search-engine extracts of KWSP pages, fund-manager FAQs and press, and is labelled. Confidence: **high** = a KWSP page (first-hand or in an earlier capture) plus independent corroboration; **medium** = KWSP extract or several consistent secondaries; **low** = one secondary or inference.

## Short answers

| Question | Answer | Confidence |
|---|---|---|
| 1. Basic Savings at 60, 2026–2030 | RM270k (2026), RM300k (2027), RM330k (2028), RM360k (2029), RM390k (2030) | High |
| 2. Measured in Akaun Persaraan alone? | Yes, for members aged 55 and under. There is no Akaun Persaraan after 55, so nothing is measured against it from 55 to 60 | High for ≤55; medium for the 55–60 gap |
| 3. Contribution split | Under 55: 75% Persaraan / 15% Sejahtera / 10% Fleksibel. From 55: 100% to Akaun Emas. At 55 all three balances move into Akaun 55 | High (split); medium-high (Akaun 55 mechanics) |
| 4. Persaraan balance shown on its own line? | Very likely yes (app home screen and statement show each account), but not confirmed from a KWSP source | Low-medium |
| Adequate / Enhanced phase-in | No phase-in found: RM650k and RM1.3m at 60 from 1 Jan 2026 | Medium |

## 1. Basic Savings at 60, by year

| Year (from 1 Jan) | Basic Savings at 60 | Source |
|---|---|---|
| 2026 | RM270,000 | KWSP release of 12 Dec 2024, revised (see below) |
| 2027 | RM300,000 | same |
| 2028 | RM330,000 | same |
| 2029 | RM360,000 | same |
| 2030 | RM390,000 | same; KWSP Table 1 gives the full by-age path to 390k |

- **Primary:** KWSP's release "EPF releases Belanjawanku 2024/2025 and Retirement Income Adequacy framework" (`https://www.kwsp.gov.my/en/w/epf-releases-belanjawanku-2024/2025-and-retirement-income-adequacy-framework`) was **edited in place, keeping its 12 Dec 2024 date**. The revised text, present by the 22 Feb 2026 capture and still on 8 Jul 2026, gives the five steps above "following Ministry of Finance approval". Read first-hand on 2026-11-05 and recorded in `epf.md` §4 and the data file's `anchorAtAge60`. Not re-read today (see caveat).
- **Corroboration (Nov 2026, independent of each other):** The Merdeka Times ("RM390,000 at age 60 … implemented in stages until 2030") ([link](https://themerdekatimes.com/news/2026/11/majoriti-pencarum-kwsp-belum-capai-simpanan-asas-gaji-tidak-cukup-untuk-menabung/)); Dagang News ("KWSP did not raise the target to RM390,000 at age 60 immediately") ([link](https://www.dagangnews.com/article/parafrasa-terkini/617-ahli-aktif-belum-capai-simpanan-asas-ada-kwsp-belum-tentu-mampu-bersara-74514)); Keluarga lists all five steps ([link](https://www.keluarga.my/kwsp-simpanan-persaraan-3-tahap-penting-yang-ramai-terlepas-pandang/)). The 2026 age points (30: RM26,300; 40: RM74,000; 50: RM150,000; 55: RM203,000; 60: RM270,000) recur across fund-manager FAQs (HLAM) and calculators.

**Where the other figures come from (conflicts)**
- **RM290,000 for 2026** is the release's *original* schedule: RM290k (2026), RM340k (2027), RM390k (2028), i.e. +RM50k a year over three years. Utusan (Dec 2024) and later copy-forward blogs (e.g. rnggt.com) still quote it. **Superseded.**
- **RM390,000 flat** is the 2030 end point, and the figure KWSP uses in its framework headline ("Basic RM390,000 / Adequate RM650,000 / Enhanced RM1.3 million", e.g. KWSP's "Policy and Product Enhancements in 2026" page and The Star, 12 Dec 2024). KWSP's i-Invest page (search extract) says Basic Savings lets members "achieve a minimum savings of RM390,000 when they reach age 60" while its table is the 2026 one. So the headline is a target, not the 2026 measure. Some guides that quote age-40 = RM107,000 are reading the 2030 Table 1, not 2026 (`data/…json` `target2030TableKwsp`: age 40 = 107,000).
- **Not found:** by-age values for 56–59 in 2027–2029 (as before).
- **Review:** tiers are to be reviewed every three years from 2029 (`health_indicators_and_projections.md` §1, citing The Star). A 2029 review could change 2030+; treat 2030 as announced, not certain.

## 2. Is Basic Savings measured in Akaun Persaraan alone?

- **Yes, up to 55.** KWSP's i-Invest page (search extract, 2026-12-07): "Basic Savings is a pre-determined amount set according to age in **Akaun Persaraan**". i-Invest transfers are "up to a maximum of 30% of the amount above the Basic Savings in Akaun Persaraan (for members aged 55 years and below)" (same page and HLAM FAQ). Akaun Sejahtera and Akaun Fleksibel are not counted. **High.**
- **From 55 to 60 there is no Akaun Persaraan to measure.** At 55 the balances move to Akaun 55 (§3), and for members 55+ i-Invest draws on Akaun 55 / Akaun Emas with no Basic Savings test, only a RM1,000 minimum (HLAM and Principal i-Invest FAQs, search extracts). The by-age tables for 56–60 (including "RM270,000 at 60") are therefore a **reference path / target**, not a balance any account is tested against. **Medium** (consistent fund-manager FAQs; no KWSP sentence saying so directly).
- **What a "Persaraan at 60" figure would mean (inference, low-medium):** the money that would have been in Akaun Persaraan is, from 55, part of Akaun 55 (together with former Sejahtera and Fleksibel money, withdrawable at any time) plus Akaun Emas (all post-55 contributions, locked until 60). No single account at 60 equals "Akaun Persaraan".

## 3. Contribution split and what happens at 55

| Age | Where each month's contribution goes | Source | Confidence |
|---|---|---|---|
| Under 55 | 75% Akaun Persaraan, 15% Akaun Sejahtera, 10% Akaun Fleksibel | KWSP release 25 Apr 2024 (via MAICSA, `epf.md` §4); Sinar Harian and Bernama, Apr 2024; malaysia.gov.my "Jenis akaun simpanan KWSP" | High |
| 55 to 59 | 100% Akaun Emas | KWSP non-Malaysian FAQ Q8 (`epf.md` §2); malaysia.gov.my retirement page; HLAM FAQ: "Any contribution after the age 55 will be credited into this account and can only be withdrawn once the member reaches 60" | High |
| 60 to 74 | Still Akaun Emas (contributions continue at Part E/C rates) | inference from the above; no source contradicts | Medium |

- **The May 2024 restructure did not remove Akaun 55 or Akaun Emas.** It applied to members under 55 on 11 May 2024; Akaun Emas continues from 55 (KWSP non-Malaysian FAQ Q7–Q8). Old Akaun 1 became Persaraan, old Akaun 2 became Sejahtera, Fleksibel started at zero (with an optional one-off transfer from Sejahtera in 2024).
- **At 55:** Persaraan, Sejahtera and Fleksibel balances are combined into **Akaun 55**, which can be withdrawn in full or in part at any time (malaysia.gov.my retirement page, per search extract; Jobstreet, MauKerja). **Medium-high** (government portal via extract; not read first-hand).
- **At 60:** Akaun 55 and Akaun Emas can both be withdrawn in full (Duitmap, KiraSmart; HLAM FAQ treats them together from 60). **Medium.** Budget 2027 adds an i-Emas monthly-payout option at 55 or 60 (`epf.md` §4); it changes withdrawal, not accumulation.
- **Dividends** are credited to every account at the same declared rate, so the split doesn't change growth rates (`epf.md` dividend list; no account-specific rate found). **Medium.**
- The 75/15/10 split is not age-banded below 55 and has not changed since 11 May 2024 (no later instrument found in `epf.md`'s Budget 2027 check). **High.**

## 4. Does i-Akaun or the KWSP app show Akaun Persaraan on its own line?

- Several 2026 how-to guides say the KWSP app home screen shows the balances of **all three accounts** after login, and that the statement (Penyata) lists Persaraan, Sejahtera and Fleksibel separately (blogmalaysia.com "Semak Penyata KWSP 2026", Jobstreet "Cara cek KWSP online", tarikhbayaran.my). KWSP's own Fleksibel withdrawal flow and the Sejahtera→Fleksibel transfer (Utusan, May 2024) only make sense if each balance is visible. **Low-medium**: no KWSP page, screenshot or user guide was read.
- After 55 the same views would show Akaun 55 and Akaun Emas instead (inference). **Low.**
- **What would settle it:** the owner opening the KWSP app or the yearly statement once.

## 5. Adequate and Enhanced tiers

- Adequate **RM650,000** and Enhanced **RM1.3 million** at age 60, effective 1 Jan 2026. Adequate = 240 × Belanjawanku 2024/25 retirement income, rounded down; Enhanced = 2 × Adequate (`health_indicators_and_projections.md` §1; KWSP "Policy and Product Enhancements in 2026"; The Star, 12 Dec 2024). **High.**
- **No phase-in found** for either. The release's revision (as recorded in `epf.md`) phased only Basic Savings; Adequate and Enhanced stayed at their full values. **Medium**: absence of evidence, and one toolbox guide quotes an Adequate by-age path (RM149,000 at 40) that we could not trace to KWSP.
- Unlike Basic Savings, neither tier is tied to Akaun Persaraan or used for any eligibility rule found. Whether they are meant to be compared with all accounts or Persaraan alone is not stated in anything read. **Low.**
- The separate "savings above RM1m" withdrawal threshold *is* phased (RM1.1m 2026, RM1.2m 2027, RM1.3m 2028; `epf.md` §4). Don't confuse it with Enhanced.

## Consequences for the projection (for ADR-0007)

- **RM270,000 for 2026: confirmed.** Only the RM290k figure is wrong (superseded), and RM390k is the 2030 end point.
- **"Measured in Akaun Persaraan": true only up to 55.** A projection of "Akaun Persaraan to 60" has to decide what happens to the 55–60 years, because the account ceases at 55. Options, none settled by any source:
  1. Project Persaraan to 55 and compare with the **age-55** Basic Savings (RM203,000 in 2026, HLAM table; medium). This is the last age at which KWSP measures the benchmark against a real account.
  2. Project to 60 assuming the Persaraan balance at 55 stays untouched and adds all Akaun Emas contributions 55–60 (100% of contributions, not 75%). This approximates what KWSP's "at 60" path seems to assume, but no source states the method.
  3. Project to 60 at 75% of contributions throughout. Simplest, but not what happens to the money.
- **Contributions at 60+ are much lower** (citizen: 0% employee, 4% employer), but that falls after the comparison point.

## Sources

KWSP (primary)
- Belanjawanku / RIA release, 12 Dec 2024, revised: https://www.kwsp.gov.my/en/w/epf-releases-belanjawanku-2024/2025-and-retirement-income-adequacy-framework (read via Wayback 2026-02-22 and 2026-07-08 on 2026-11-05; see `epf.md`)
- i-Invest: https://www.kwsp.gov.my/en/member/savings/i-invest (search extract only, 2026-12-07)
- Policy and Product Enhancements in 2026: https://www.kwsp.gov.my/en/w/news/epf-policy-product-enhancements-2026 (search extract only)
- Non-Malaysian FAQ Q7–Q8 and 25 Apr 2024 release via MAICSA: as cited in `epf.md`

Government and fund managers (search extracts)
- malaysia.gov.my: https://www.malaysia.gov.my/my/categories/persaraan/persaraan-pencarum-kwsp , https://www.malaysia.gov.my/my/personas/tenaga-kerja-muda/pengurusan-kewangan-bagi-individu-mula-bekerja/jenis-akaun-simpanan-kwsp
- HLAM i-Invest FAQ: https://hlam.com.my/faq/?faq=epf-i-invest-users ; Principal: https://www.principal.com.my/en/others/faq-generalinfo

Press and guides (secondary)
- https://themerdekatimes.com/news/2026/11/majoriti-pencarum-kwsp-belum-capai-simpanan-asas-gaji-tidak-cukup-untuk-menabung/
- https://www.dagangnews.com/article/parafrasa-terkini/617-ahli-aktif-belum-capai-simpanan-asas-ada-kwsp-belum-tentu-mampu-bersara-74514
- https://www.keluarga.my/kwsp-simpanan-persaraan-3-tahap-penting-yang-ramai-terlepas-pandang/
- https://rnggt.com/202651208/ (quotes the superseded RM290k schedule)
- https://www.sinarharian.com.my/article/661300/berita/nasional/kwsp-distruktur-kepada-tiga-akaun-bermula-11-mei-2024
- https://www.utusan.com.my/nasional/2024/05/pindah-duit-akaun-sejahtera-ke-akaun-fleksibel-mulai-esok/
- https://my.jobstreet.com/career-advice/article/kwsp-jenis-akaun-syarat-dan-cara , https://my.jobstreet.com/career-advice/article/cara-cek-kwsp , https://blogmalaysia.com/semak-penyata-kwsp/
- https://duitmap.my/artikel/panduan-gaji/patutkah-keluarkan-semua-duit-kwsp-umur-55 , https://www.kirasmart.my/ms/epf-retirement-calculator-malaysia
- https://toolboxmy.com/guides/malaysia-epf-retirement-income-adequacy-basic-savings/ (Adequate by-age path, untraced)

## Open

- Re-read KWSP's release and i-Invest page first-hand once `kwsp.gov.my` or `web.archive.org` is reachable (this session could reach neither).
- Confirm the app's per-account display (owner, one look).
- Ask KWSP how the "at 60" Basic Savings path is meant to be read for members aged 55–60.
