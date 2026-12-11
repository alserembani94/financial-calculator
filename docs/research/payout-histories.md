# Published payout histories for projections

Researched 2026-12-12 for issue #277 (part of #275). Question: which dated, yearly records published by a named public body could drive a projection? Five series: ASNB fixed-price fund distributions, Tabung Haji profit distributions, SSPN dividends, BNM average deposit rates (Monthly Highlights and Statistics Tables 2.1 and 2.2), and DOSM median monthly wages.

Confidence key, per figure or row:

- **P**: primary page or file seen and read in this session.
- **PS**: primary page, read only through a search engine's snippet or summary of the body's own URL.
- **S**: reputable secondary source (Bernama, The Star, NST, Malay Mail, The Edge, FMT, Berita Harian), as summarised by search.

All dates checked: 2026-12-12.

## Answer

| Series | Years found | Confidence | Clean enough for a data file? |
|---|---|---|---|
| ASNB fixed-price funds (6 funds) | Last 10 declared per fund (ASB FY2016 to FY2025; the other five FY2017 to FY2026), and FY2015 for all six | P | Yes: [data/asnb-distributions.json](data/asnb-distributions.json) |
| Tabung Haji profit distribution | 2016 to 2025 | PS and S | Not yet. The figures agree across sources, but no TH page could be opened, and 2016 to 2018 are a different kind of payout |
| SSPN (PTPTN) dividend | 2016 to 2025 | S | Not yet. PTPTN's site returned 403, so every figure is from press reports |
| BNM Table 2.1 and 2.2 deposit rates | Yearly averages 1980 to 2025 (2.1) and 2002 to 2025 (2.2); monthly to September 2026 | P | Yes: [data/bnm-deposit-rates.json](data/bnm-deposit-rates.json) (2016 to 2025) |
| DOSM median monthly wage | 2016 to 2025 | PS and S | Not yet. There's a revision, and the scope before 2020 is unconfirmed |

## 1. ASNB fixed-price funds

### Where the figures come from

- **PNB annual and integrated reports**, section "Unit Trust Funds", "Fund Performance". Each report gives every fixed-price fund's income distribution, bonus and special bonus in sen per unit for three financial years. The windows overlap, so most years appear in two or three reports. All nine reports (2017 to 2025) were downloaded from [pnb.com.my/en/reports-en](https://www.pnb.com.my/en/reports-en) and read with pdftotext. **P.**
- **PNB press releases** for each declaration from September 2024, from [pnb.com.my/en/press-releases-en](https://www.pnb.com.my/en/press-releases-en). That page lists releases back to September 2024 only. **P.**
- **ASNB product pages** at asnb.com.my/product/&lt;fund&gt; show the last three years per fund. They match the reports. **P.**

| Report | URL | Published | Years it confirms |
|---|---|---|---|
| PNB Annual Report 2017 | [link](https://www.pnb.com.my/sites/default/files/2024-09/%5BEN%5D%20PNB%20AR17.pdf) | 2018 | 2015 to 2017 |
| PNB Annual Report 2018 | [link](https://www.pnb.com.my/sites/default/files/2024-09/%5BEN%5D%20%20PNB%20AR18.pdf) | 2019 | 2016 to 2018 |
| PNB Annual Report 2019 | [link](https://www.pnb.com.my/sites/default/files/2024-09/%5BEN%5D%20PNB%20AR19.pdf) | 2020 | 2017 to 2019 |
| PNB Annual Report 2020 | [link](https://www.pnb.com.my/sites/default/files/2024-09/%5BEN%5D%20PNB%20AR20.pdf) | 2021 | 2018 to 2020 |
| PNB Annual Report 2021 | [link](https://www.pnb.com.my/sites/default/files/2024-09/PNB%20AR%202021.pdf) | 2022 | 2019 to 2021 |
| PNB Annual Report 2022 | [link](https://www.pnb.com.my/sites/default/files/2024-09/2022.pdf) | 2023 | 2020 to 2022 |
| PNB Integrated Annual Report 2023 | [link](https://www.pnb.com.my/sites/default/files/2024-09/2023%20%281%29.pdf) | 2024 | 2021 to 2023 |
| PNB Integrated Report 2024 | [link](https://www.pnb.com.my/sites/default/files/2025-06/PNB%20IR2024%20%28English%29.pdf) | 19 May 2025 | 2022 to 2024 |
| PNB Integrated Annual Report 2025 | [link](https://www.pnb.com.my/sites/default/files/2026-08/1_PNB%20IAR%2025_EN.pdf) | 19 June 2026 | 2023 to 2025 |

The reports before 2024 print fund names as images, so pdftotext doesn't pick them up. Each table was matched to its fund by its financial year end and by the fixed order the reports use: ASB (31 Dec), ASB 2 (31 Mar), ASB 3 Didik (30 Jun), ASM (31 Mar), ASM 2 Wawasan (31 Aug), ASM 3 (30 Sep). The 2017 report's key highlights table prints the names in text, and the 2024 and 2025 reports name each table. Both confirm the order, and the overlapping years agree in every report.

Fund names changed by 2018: Amanah Saham Didik became ASB 3 Didik, Amanah Saham Wawasan 2020 became ASM 2 Wawasan, and Amanah Saham 1Malaysia became ASM 3.

### ASB (financial year ends 31 December), sen per unit

ASB pays an income distribution plus a bonus. In some years it also paid a special bonus on a limited number of units only. The special bonus is kept apart because it didn't apply to a whole holding.

| FY | Distribution | Bonus | Total | Special bonus (limited units) | Declared | Source |
|---|---|---|---|---|---|---|
| 2015 | 7.25 | 0.50 | 7.75 | none | n/f | AR2017 |
| 2016 | 6.75 | 0.50 | 7.25 | none | n/f | AR2017, AR2018 |
| 2017 | 7.00 | 0.25 | 7.25 | 1.00 on the first 10,000 units | n/f | AR2017, AR2018, AR2019 |
| 2018 | 6.50 | 0.50 | 7.00 | none | n/f | AR2018, AR2019, AR2020 |
| 2019 | 5.00 | 0.50 | 5.50 | none | n/f | AR2019, AR2020, AR2021 |
| 2020 | 3.50 | 0.75 | 4.25 | 0.75 "Ehsan" payment on the first 30,000 units | n/f | AR2020, AR2021, AR2022 |
| 2021 | 4.25 | 0.75 | 5.00 | none | n/f | AR2021, AR2022, AR2023 |
| 2022 | 3.35 | 1.25 | 4.60 | 0.50 on balances up to 30,000 units | n/f | AR2022, AR2023, IR2024 |
| 2023 | 4.25 | 1.00 | 5.25 | none | n/f | IAR2023, IR2024, IAR2025, ASNB page |
| 2024 | 5.50 | 0.25 | 5.75 | none | 24 Dec 2024 | [PNB release](https://www.pnb.com.my/sites/default/files/2024-12/ASB%20Dividend%20Press%20Release%202024.pdf), IR2024, IAR2025 |
| 2025 | 5.20 | 0.55 | 5.75 | none | 19 Dec 2025 | [PNB release](https://www.pnb.com.my/sites/default/files/2025-12/Income%20Distribution%20ASB-website.pdf), IAR2025, [ASNB page](https://www.asnb.com.my/product/amanah-saham-bumiputera) |

n/f: no PNB release for that year is on PNB's site now, so the day wasn't found. ASB has declared in late December (24 Dec 2024, 19 Dec 2025).

- The 2017 special bonus's limit (first 10,000 units) is from AR2019's chart note: "inclusive of special bonus of 1.00 sen/unit for the first 10,000 units". That chart gives the 2017 total as 8.25.
- The 2020 payment is from AR2020's footnote: "A special Ehsan payment of 0.75 sen per unit for up to the first 30,000 units".
- The 2022 payment is from AR2022's footnote: "Special bonus of 0.5 sen for balances up to 30,000 units".
- **FY2026 isn't declared yet.** On 2026-12-12, the newest PNB release (December 2026) is about the living wage. Expect FY2026 around 19 to 24 December 2026.

### The other five funds, total distribution in sen per unit

None of these five paid a bonus in these years, except ASB 3 Didik in FY2019 (4.85 + 0.40 bonus).

| FY | ASB 2 (31 Mar) | ASB 3 Didik (30 Jun) | ASM (31 Mar) | ASM 2 Wawasan (31 Aug) | ASM 3 (30 Sep) |
|---|---|---|---|---|---|
| 2015 | 7.50 + 0.25 bonus | 6.60 | 6.60 | 6.40 | 6.40 |
| 2016 | 7.05 | 6.30 | 6.30 | 6.30 | 6.10 |
| 2017 | 6.50 | 6.00 | 6.00 | 6.00 | 6.00 |
| 2018 | 6.75 | 6.25 | 6.25 | 6.00 | 6.00 |
| 2019 | 6.00 | 5.25 (4.85 + 0.40 bonus) | 5.50 | 5.00 | 5.00 |
| 2020 | 4.75 | 4.25 | 4.25 | 4.00 | 4.00 |
| 2021 | 4.25 | 4.25 | 4.00 | 4.00 | 4.00 |
| 2022 | 4.30 | 4.25 | 4.00 | 3.75 | 3.75 |
| 2023 | 5.00 | 5.00 | 4.50 | 4.50 | 4.50 |
| 2024 | 5.25 | 5.25 | 4.75 | 4.75 | 4.75 (declared 30 Sep 2024) |
| 2025 | 5.50 (27 Mar 2025) | 5.25 (30 Jun 2025) | 5.00 (27 Mar 2025) | 4.75 (28 Aug 2025) | 4.75 (29 Sep 2025) |
| 2026 | 5.50 (27 Mar 2026) | 5.50 (25 Jun 2026) | 5.00 (27 Mar 2026) | 5.00 (28 Aug 2026) | 5.00 (28 Sep 2026) |

Sources: 2015 to 2025 from the reports above (each year in two or three of them). FY2025 and FY2026 also from PNB's releases: [ASB 2 and ASM FY2025](https://www.pnb.com.my/sites/default/files/2025-03/PRESS%20RELEASE_INCOME%20DISTRIBUTION%20ANNOUNCEMENT%20ASB%202%20ASM%20FYE%20310325%20Website.pdf), [ASB 2 and ASM FY2026](https://www.pnb.com.my/sites/default/files/2026-03/Press%20Release%20-%20Income%20Distribition%20ASB%202%20ASM%20FYE%2031032026%20for%20web%20usage%201.pdf), [ASB 3 Didik FY2025](https://www.pnb.com.my/sites/default/files/2025-06/9f46b75b-88d6-475a-8b6b-b7277719aa0a_0_PRESS%20RELEASE_ASB%203%20DIDIK%20DECLARES%20INCOME%20DISTRIBUTIONS%20OF%205.25%20SEN%20PER%20UNIT_Web.pdf), [ASB 3 Didik FY2026](https://www.pnb.com.my/sites/default/files/2026-06/PR-ASB%203%20Didik%20Income%20Distribution%202026%20FYE30JUNE2026%20website.pdf), [ASM 2 Wawasan FY2025](https://www.pnb.com.my/sites/default/files/2025-08/Press%20Release_ASM%202%20Wawasan%20Declares%20RM1.18%20Billion%20Income%20Distribution%20Payout.pdf), [ASM 2 Wawasan FY2026](https://www.pnb.com.my/sites/default/files/2026-08/ASM%202%20Wawasan%20Press%20Release%20%26%20Infographic_ENG.pdf), [ASM 3 FY2024](https://www.pnb.com.my/sites/default/files/2024-09/Press%20Release_ASM%203%20Declares%20RM837.89%20Million%20Income%20Distribution_30%20September%202024.pdf), [ASM 3 FY2025](https://www.pnb.com.my/sites/default/files/2025-09/9ffda5cf-4a9c-41e1-b147-9f70b2e46410_0_Press%20Release%20ASM%203%20Declared%20Income%20Distribution%20of%204.75%20sen%20per%20unit%20FYE%2030%20Sept%202025%20Web%20IC%20usage.pdf), [ASM 3 FY2026](https://www.pnb.com.my/sites/default/files/2026-09/Press%20Release_ASM%203%20Income%20Distribution_30%20Sept%202026_280926%20for%20web%20usage.pdf). FY2024 to FY2026 also match the ASNB product pages. **P** for every figure.

The releases' own claims agree with this history. ASB 3 Didik's 5.50 is "its highest distribution in the past eight years" (the last higher year was 6.25 in FY2018). ASM 2 Wawasan's and ASM 3's 5.00 is the highest "in the past seven years". ASB's FY2024 5.75 was its "strongest in five years".

### Notes for a projection

- Units are fixed at RM1.00, so sen per unit reads directly as a percentage of the amount held.
- Each fund's year ends on a different date, so "FY2025" means a different 12 months for each fund.
- Distributions are worked out on the average minimum monthly balance over the fund's financial year. Each release says the distribution is reinvested automatically as additional units.
- **Zakat classes (new in 2026).** From ASB 3 Didik's FY2026 declaration, Muslim unit holders can choose Class B and receive the distribution net of zakat. The deduction is 2.57%, which turned 5.50 into about 5.36 and 5.00 into about 4.87. Class A (the default) gets the full rate. The figures here are the full (Class A) rates. ([ASNB zakat release, June 2026](https://www.pnb.com.my/sites/default/files/2026-06/PR_ASNB%20Strengthens%20Zakat%20through%20the%20Collective%20al%E2%80%91Mustaghallat%20Method%2C%20Enabling%20Unitholders%20to%20Receive%20Net%20Dividends-media_0.pdf))
- Each release states a benchmark, the Maybank 12-month fixed deposit rate. That is one bank's rate, not a public body's, so by the product rules it can be mentioned but not shown as a signal. BNM's Table 2.1 (section 4) is the public-body alternative.
- Past distributions don't promise future ones (ADR-0003). Every release carries the same warning.

## 2. Tabung Haji

No TH page could be fetched (the host isn't reachable from this session). TH's own URLs were seen only in search results, so the best confidence is PS.

Up to 2017, TH paid a **hibah**: a yearly rate for everyone, plus a "hibah haji" for depositors who hadn't yet performed the haj, on a limited balance. 2018 was a single low hibah. From 2019, TH pays an **agihan keuntungan** (profit distribution) after zakat, which TH pays to the state religious councils for depositors. So 2016 to 2018 aren't the same kind of figure as 2019 onwards.

| Year | Rate for all depositors (%) | Extra for depositors yet to perform haj (%) | Zakat paid for depositors | Announced | Source | Conf. |
|---|---|---|---|---|---|---|
| 2016 | 4.25 | 1.50 (balance up to RM9,980) | RM60.3m or RM68m (sources differ) | 3 Feb 2017 | [TH news](https://tabunghaji.gov.my/en/news/fri-02032017-1200/tabung-haji-announces-annual-depositors-hibah-2016); [NST](https://nst.com.my/amp/news/2017/02/209241/tabung-haji-distribute-rm288b-hibah-depositors) | PS |
| 2017 | 4.50 | 1.75 | RM68m (NST) | early Feb 2018 (NST print, 8 Feb 2018) | [NST via PressReader](https://www.pressreader.com/malaysia/new-straits-times/20180208/281612420854640) | S |
| 2018 | 1.25 | none | RM85.5m (Sinar Harian only) | 5 Apr 2019 | [The Star](https://www.thestar.com.my/news/nation/2019/04/05/tabung-haji-to-give-lowest-ever-hibah-of-1-point-25-percent-for-depositors/); [NST](https://www.nst.com.my/amp/business/home/2019/04/476582/th-announces-hibah-125pct-2018) | S |
| 2019 | 3.05 | none | RM86m | 13 Mar 2020 | [TH release (BM)](https://tabunghaji.gov.my/ms/kenyataan-akhbar/jum-03132020-1200/tabung-haji-isytihar-agihan-keuntungan-selepas-zakat-305-bagi); [Malay Mail](https://www.malaymail.com/news/malaysia/2020/03/13/tabung-haji-announces-3pc-dividend-for-2019/1846089) | PS |
| 2020 | 3.10 | none | RM106.2m | 2 Mar 2021 | [TH release](https://tabunghaji.gov.my/en/press-release/tue-03022021-1200/th-announce-competitive-profit-distribution-2020); [The Star](https://www.thestar.com.my/business/business-news/2021/03/02/th-announces-profit-distribution-of-31) | PS |
| 2021 | 3.10 | none | RM107m | 24 Feb 2022 | [TH news](https://tabunghaji.gov.my/en/news/thu-02242022-1200/th-announces-competitive-profit-distribution-after-zakat-year-2021); [Malay Mail](https://www.malaymail.com/news/money/2022/02/24/tabung-haji-announces-3.10pc-profit-distribution/2043712) | PS |
| 2022 | 3.10 | none | RM97m; NST also gives 2.57% | 28 Apr 2023 | [NST](https://nst.com.my/amp/news/nation/2023/04/903689/tabung-haji-records-31pct-profit-distribution-2022); [FMT](https://fmtv5.freemalaysiatoday.com/category/nation/2023/04/28/tabung-haji-records-3-1-profit-distribution-last-year) | S |
| 2023 | 3.10 | none | 2.57% (RM101m) | 2 Apr 2024 | [TH page "Agihan Keuntungan 2023"](https://www.tabunghaji.gov.my/ms/simpanan/maklumat-am/agihan-keuntungan-2023); [The Star](https://www.thestar.com.my/news/nation/2024/04/02/tabung-haji-announces-31-profit-distribution-for-2023) | PS |
| 2024 | 3.25 | none | 2.5775% (RM99.35m) | 21 Mar 2025 | [TH release (BM)](https://tabunghaji.gov.my/ms/kenyataan-akhbar/jum-03212025-1200/th-umum-agihan-keuntungan-rm292-bilion-325-setelah-zakat); [The Star](https://thestar.com.my/news/nation/2025/03/21/tabung-haji-declares-325-profit-distribution-for-2024-highest-in-seven-years) | PS |
| 2025 | 3.50 | none | 2.577% (RM95.3m) | 18 Mar 2026 | [Malay Mail](https://www.malaymail.com/news/malaysia/2026/03/18/tabung-haji-posts-highest-profit-in-eight-years-35pc-payout-to-benefit-97-million-depositors/213055); [FMT](https://www.freemalaysiatoday.com/category/nation/2026/03/18/tabung-haji-announces-highest-profit-distribution-in-8-years) | S |

- **Zakat rate.** From 2022, the press gives the zakat TH paid as a percentage, about 2.57%: 2.57 (2022, NST only, and the same NST piece gives RM97m), 2.57 (2023), 2.5775 (2024), 2.577 (2025). This is the haul-based zakat rate on savings, which TH settles before declaring. It's not part of the rate. For earlier years, only ringgit amounts were found. The 2016 amount conflicts between sources.
- The 2016 hibah haji applied to balances up to the haj payment (RM9,980 in 2016), as TH's 2016 news page was summarised.
- 2026 is expected around March 2027. TH declares after the National Audit Department audits its accounts (Tabung Haji Act 1995).
- TH's [Data and Statistics page](https://tabunghaji.gov.my/en/data-statistics-0) appeared in search with a year-by-year rate table, but its content couldn't be read. Opening it once would turn most rows here into P.

## 3. SSPN (PTPTN)

www.ptptn.gov.my returned 403 from this session, and that wasn't worked around. Every figure below is from press reports (**S**). They agree with each other.

| Year | Dividend (%) | Announced | Source |
|---|---|---|---|
| 2016 | 4.00 | 13 Feb 2017 | [The Star](https://www.thestar.com.my/business/business-news/2017/02/13/ptptn-announces-4-per-cent-dividend-for-sspn-i-and-sspn-i-plus) |
| 2017 | 4.00 | about 29 Jan 2018 (Borneo Post, 30 Jan 2018) | [Borneo Post via PressReader](https://pressreader.com/malaysia/the-borneo-post/20180130/282183651486181) |
| 2018 | 4.00 | 29 Jan 2019 | [Malay Mail](https://www.malaymail.com/news/malaysia/2019/01/29/ptptn-announces-4pc-dividend-for-sspn-i-sspn-i-plus/1717714); [Berita Harian](https://www.bharian.com.my/amp/berita/nasional/2019/01/525342/ptptn-umum-dividen-empat-peratus-sspn) |
| 2019 | 4.00 | 6 Feb 2020 | [Malay Mail](https://www.malaymail.com/news/malaysia/2020/02/06/ptptn-announces-4pc-dividend-for-depositors/1834938); [NST](https://www.nst.com.my/amp/news/nation/2020/02/562909/ptptn-announces-4-cent-dividend) |
| 2020 | 4.00 | 24 Feb 2021 | [Malay Mail](https://www.malaymail.com/news/malaysia/2021/02/24/ptptn-targets-rm1.8b-in-national-education-savings-scheme-deposits-this-yea/1952521); [The Star](https://www.thestar.com.my/news/nation/2021/02/26/ptptn-rewards-depositors-for-their-loyalty) |
| 2021 | 3.00 | 22 Feb 2022 | [The Star](https://thestar.com.my/news/nation/2022/02/22/ptptn-declares-3-dividend-for-2021); [Malay Mail](https://www.malaymail.com/news/malaysia/2022/02/22/ptptn-declares-three-per-cent-dividend-for-2021/2043244) |
| 2022 | 3.05 | 5 Apr 2023 | [The Star](https://thestar.com.my/news/nation/2023/04/05/ptptn-declares-305-sspn-dividend-for-2022); [NST](https://www.nst.com.my/amp/news/nation/2023/04/896548/ptptn-announces-305-cent-dividend-simpan-sspn-2022) |
| 2023 | 3.60 | April 2024 | [NST](https://api.nst.com.my/news/nation/2024/04/1034646/ptptn-announces-360-cent-dividend-national-education-savings-scheme); [The Edge](https://theedgemalaysia.com/node/707113) |
| 2024 | 4.05 | May 2025 | [The Edge](https://theedgemalaysia.com/node/753547); [NST, May 2025](https://www.nst.com.my/amp/news/nation/2025/05/1210443/ptptn-dividend-reflects-strong-governance) |
| 2025 | 4.10 | 6 May 2026 | [The Star](https://www.thestar.com.my/news/nation/2026/05/06/ptptn-announces-410-dividend-highest-in-11-years); [NST](https://www.nst.com.my/amp/news/nation/2026/05/1434715/simpan-sspn-2025-dividend-set-410pc); [Bernama](https://bernama.com/en/news.php?id=2553599) |

- The product was SSPN-i and SSPN-i Plus until about 2021. It's now Simpan SSPN (Prime and Plus). Each year's one rate covered both products.
- **Loyalty rewards are left out.** Some years PTPTN paid an extra 0.5% or 1% to depositors who met a campaign's conditions (account opened before a date, a minimum deposit in a window). They're conditional, not the dividend.
- Announcement has moved later: late January to February up to 2022, April in 2023 and 2024, May in 2025 and 2026. The 2026 dividend is likely around April to May 2027.
- The Edge (a PTPTN advertorial, as summarised by search) says 2.5% (2009) was the lowest and 4.25% (2012 to 2014) the highest since the scheme began.

## 4. BNM Monthly Highlights and Statistics, Tables 2.1 and 2.2

- **What's published.** Each MHS issue page on bnm.gov.my links an Excel file per table. Table 2.1 is "Interest Rates: Banking Institutions" (conventional). Table 2.2 is "Islamic Banking System: Financing Rate, Profit Rate to Depositors and Rate of Return to Investment Account Holders". Each file has a **yearly row**, headed "Average rates during the period", then monthly rows. **P.**
- **How far back.** Table 2.1 has yearly averages from **1980** for fixed deposit rates (1, 3, 6, 9 and 12 months) and the savings deposit rate. Table 2.2 starts in **2002**. Weighted-average fixed deposit and savings rates start in 2022 in both tables. The last complete year is 2025. Monthly rows run to September 2026.
- **File read:** the September 2026 issue (published 30 Oct 2026), from [its issue page](https://www.bnm.gov.my/publications/monthly-highlights-statistics/monthly-highlights-statistics-in-september-2026/): [Table 2.1](https://www.bnm.gov.my/media/a01njiqv/21.xlsx) and [Table 2.2](https://www.bnm.gov.my/media/nrniqdul/22.xlsx). The file path changes with each issue.
- **Access caveat.** From the October 2026 issue on, the bnm.gov.my issue page redirects to data.bnm.gov.my/mhs, which isn't reachable from this session. Issues to September 2026 still have their files on bnm.gov.my. The [MHS index](https://www.bnm.gov.my/publications/mhs) lists issues across 14 pages.

So **yes, a yearly series can be built**: BNM publishes it directly, so nothing needs averaging in code.

### Yearly averages, percent a year (rounded to 2 decimals from the file)

| Year | 2.1 Conventional FD 12-month | 2.1 Conventional savings | 2.2 Islamic FD 12-month | 2.2 Islamic savings | 2.1 Weighted FD 12-month | 2.1 Weighted savings |
|---|---|---|---|---|---|---|
| 2016 | 3.18 | 1.00 | 3.48 | 0.66 | n/a | n/a |
| 2017 | 3.09 | 0.96 | 3.34 | 0.66 | n/a | n/a |
| 2018 | 3.31 | 1.04 | 3.63 | 0.75 | n/a | n/a |
| 2019 | 3.17 | 1.01 | 3.65 | 0.74 | n/a | n/a |
| 2020 | 2.13 | 0.61 | 3.07 | 0.44 | n/a | n/a |
| 2021 | 1.72 | 0.54 | 2.36 | 0.33 | n/a | n/a |
| 2022 | 2.11 | 0.68 | 2.32 | 0.35 | 2.48 | 0.40 |
| 2023 | 2.81 | 0.91 | 3.08 | 0.41 | 2.75 | 0.43 |
| 2024 | 2.80 | 0.90 | 3.22 | 0.45 | 2.59 | 0.43 |
| 2025 | 2.53 | 0.82 | 3.22 | 0.42 | 2.33 | 0.39 |

The 1-, 3-, 6- and 9-month tenures, and the Islamic weighted rates, are in [data/bnm-deposit-rates.json](data/bnm-deposit-rates.json).

- The 2026 yearly row should appear in the December 2026 issue, about the end of January 2027. Monthly so far in 2026: 12-month conventional FD 2.27 (January) easing to 2.19 (September); savings 0.71 to 0.64.
- **Revisions happen.** The April 2025 issue's file gave 2021's 9-month FD as 1.68. The September 2026 file gives 1.67. Store the issue a figure came from.
- The files have no footnote text, though the headers carry footnote numbers. So the basis of the unweighted rate isn't stated in the file. It's most likely the simple average of banks' rates, as against the weighted average by deposit amounts from 2022. Read the published PDF notes once before labelling it in the UI.
- Islamic 12-month FD is above the conventional one in every year shown, and Islamic savings is lower.

## 5. DOSM Salaries and Wages Survey

dosm.gov.my isn't reachable from this session. DOSM's release pages were seen only through search snippets.

Median monthly salaries and wages, RM. The survey counts basic pay, allowances and overtime, but not bonuses. It covers employees aged 15 to 64.

| Year | Median (RM) | Change (%) | Published in | Released | Source | Conf. |
|---|---|---|---|---|---|---|
| 2016 | 2,000 | n/a | 2017 report | about 8 May 2018 | [DOSM 2017 report](https://dosm.gov.my/portal-main/release-content/salaries-&-wages-survey-report-malaysia-2017) | PS |
| 2017 | 2,160 | 7.7 | 2017 report | about 8 May 2018 | same; [The Star](https://www.thestar.com.my/business/business-news/2018/05/08/median-salary-for-employees-in-malaysia-increased-by-7-7pc-in-2017/) | PS |
| 2018 | 2,308 | 6.6 | 2018 report | 2019 (day not found) | [DOSM 2018 report](https://www.dosm.gov.my/portal-main/release-content/salaries-&-wages-survey-report-malaysia-2018) | PS |
| 2019 | 2,442 | 5.8 (worked out here, not stated by DOSM) | 2019 report; restated in 2020 report | 2020 (day not found) | [DOSM 2019 report](https://dosm.gov.my/portal-main/release-content/salaries-&-wages-survey-report-malaysia-2019); [Malay Mail](https://www.malaymail.com/news/malaysia/2021/07/14/malaysians-average-median-salaries-in-2020-fall-for-first-time-since-2010-t/1989755) | S |
| 2020 | 2,062 | -15.6 | 2020 report | 14 Jul 2021 | [The Edge](https://theedgemarkets.com/article/mean-monthly-salaries-and-wages-fell-9-2020-declined-first-time-2010-%E2%80%94-dosm); Malay Mail | S |
| 2021 | 2,250 | 9.1 | 2021 report | about 4 Oct 2022 | [DOSM 2021 report](https://www.dosm.gov.my/portal-main/release-content/salaries-&-wages-survey-report-malaysia-2021) | PS |
| 2022 | 2,424 (revised to 2,429 in the 2023 report) | 7.7 | 2022 report | 27 Sep 2023 | [DOSM PDF](https://www.dosm.gov.my/uploads/release-content/file_20230927122032.pdf); [NST](https://www.nst.com.my/amp/news/nation/2023/09/960314/dosm-statistics-show-wages-salaries-increased-2022-signalling-steady) | PS |
| 2023 | 2,602 | 7.1 (against 2,429) | 2023 report | 2024 (day not found) | [DOSM 2023 report](https://www.dosm.gov.my/portal-main/release-content/salaries-and-wages-survey-report-2023) | PS |
| 2024 | 2,793 | 7.3 | 2024 report | about 29 Sep 2025 | [DOSM 2024 report](https://www.dosm.gov.my/portal-main/release-content/salaries-and-wages-survey-report-2024); [Business Today](https://www.businesstoday.com.my/2025/09/29/median-salary-in-malaysia-rose-7-3-to-rm2793-in-2024/) | PS |
| 2025 | 2,940 | 5.3 | 2025 report | 21 Sep 2026 | [DOSM 2025 report](https://www.dosm.gov.my/portal-main/release-content/salaries-and-wages-survey-report-); [The Star](https://www.thestar.com.my/news/nation/2026/09/22/positive-growth-in-average-monthly-salaries-wages) | PS |

- **Scope is open.** From the 2020 report on, DOSM states its medians for **Malaysian citizens**. Whether the 2016 to 2018 figures were for citizens only wasn't confirmed. If they included non-citizens, the series has a break.
- **Revisions.** The 2022 median was revised from 2,424 to 2,429. Each later report restates the prior year. A data file should hold each year as last published and say which report it came from.
- **What it measures.** This is the median across all employees in a year. It's not how much one person's pay rises. Year-on-year change in the median mixes pay rises with changes in who is employed (2020 shows this clearly). It could sit beside the salary-increase control as a dated reference, labelled for what it is.
- The 2026 figure should come with the 2026 report, around late September 2027.
- open.dosm.gov.my lists wages datasets (wages_sector, wages_state, wages_occupation). They weren't checked here, and may be a machine-readable route.

## Gaps

1. **Tabung Haji:** no TH page could be read. Open TH's [Data and Statistics page](https://tabunghaji.gov.my/en/data-statistics-0) once to confirm the table, and the 2016 zakat amount (RM60.3m against RM68m).
2. **SSPN:** every figure is secondary, because PTPTN's site returned 403. One look at PTPTN's own dividend page or annual report would raise it to primary. Announcement days for 2023 and 2024 weren't found.
3. **DOSM:** release pages were seen through snippets only. Release days for the 2018, 2019 and 2023 reports weren't found. Whether 2016 to 2018 cover citizens only is open.
4. **ASNB:** the announcement day for years before the September 2024 releases wasn't found. PNB's release list starts there, and the ASNB prospectuses and fund reports on cms.myasnb.com.my were blocked from this session. The figures themselves are all primary.
5. **BNM:** issues from October 2026 are served only through data.bnm.gov.my, which isn't reachable from this session. The table's footnote text wasn't found.
6. **Pending declarations:** ASB FY2026 is due around 19 to 24 December 2026. Tabung Haji 2026 around March 2027. SSPN 2026 around April to May 2027. BNM's 2026 yearly row around end of January 2027. DOSM 2026 around September 2027.

## Data

- [data/asnb-distributions.json](data/asnb-distributions.json): the six fixed-price funds, FY2015 to the latest declared, in sen per unit, with distribution, bonus and special bonus apart.
- [data/bnm-deposit-rates.json](data/bnm-deposit-rates.json): BNM Tables 2.1 and 2.2 yearly averages, 2016 to 2025, all tenures.

Tabung Haji, SSPN and DOSM have no data file yet, because their figures aren't confirmed from a primary page. They should get one after the gaps above are closed.
