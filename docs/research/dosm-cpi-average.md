# DOSM inflation: which figure, and its 10-year average

- **Researched:** 2026-12-07, for issue #59 (map #56, decision #57 Q10).
- **Question:** which DOSM consumer price index (CPI) figure gives the inflation rate for "today's money", what its average is over the same 10 years as the EPF dividend record (2016 to 2025), whether to average arithmetically or compound, and when each year's figure is published.
- **Data file:** [`data/dosm-cpi.json`](data/dosm-cpi.json).

## Answer

| | |
|---|---|
| **Series** | DOSM headline CPI, Malaysia, **annual** inflation: the year's average index against the previous year's average index ("Malaysia's inflation in YYYY"). Base 2010=100. Not core inflation, and not the December year-on-year figure. |
| **10-year compound (geometric) average, 2016-2025** | **1.77% a year** (shown as **1.8%**) |
| **10-year arithmetic average** | 1.78% a year (also 1.8%) |
| **Method to use** | Compound (geometric). See [Method](#method-compound-not-arithmetic). |
| **When published** | The full-year figure first appears in DOSM's December CPI release, about the third week of January. DOSM's "Analysis of Annual Consumer Price Index, Malaysia" follows in late April. |
| **Confidence** | High for the average: every yearly figure has at least one source and none conflict, except a 2016 forecast-era table (below). Medium for four individual years whose figure was seen only through reports of the DOSM release (flagged in the table). |

## Which series

DOSM publishes several CPI measures. The one that matches "prices in general went up X% this year" is the **headline CPI annual inflation rate**:

- **Headline, not core.** Core inflation excludes volatile and administered prices. It's an analytical measure for monetary policy, not the change in what households pay. DOSM reports both. In 2023 they differed: headline 2.5%, core 3.0% ([DOSM, Analysis of Annual CPI 2023](https://www.dosm.gov.my/portal-main/release-content/analysis-of-annual-consumer-price-index-malaysia-2023)).
- **Annual average, not December year-on-year.** The December figure compares one month with one month. For 2025 it was 1.6%, against an annual figure of 1.4% ([DOSM, CPI December 2025](https://www.dosm.gov.my/portal-main/release-content/consumer-price-index-december-2025); [DOSM, Analysis of Annual CPI 2025](https://www.dosm.gov.my/portal-main/release-content/analysis-of-annual-consumer-price-index-malaysia-2025)). EPF declares a dividend per calendar year, so the calendar-year average matches it.
- **Base year 2010=100.** The 2025 annual release still charts "Malaysia's Consumer Price Index (2010=100)" ([DOSM, 29 Apr 2026](https://www.dosm.gov.my/site/downloadrelease?id=analysis-of-annual-consumer-price-index-malaysia-2025&lang=English)). No rebasing announcement was found for 2026. The base year changes the index level, not the published percentage changes, so a future rebase wouldn't change this average unless DOSM revised the history.
- **Malaysia, not a state.** DOSM also publishes state CPIs. The app uses one national rate.

## Yearly figures, 2016-2025

Headline CPI, annual change (%), as DOSM published it, to one decimal place.

| Year | Inflation | Index (2010=100) | Source | Confidence |
|---|---|---|---|---|
| 2016 | 2.1 | n/a | [The Edge, "Malaysia registers inflation of 2.1% for 2016"](https://www.theedgemarkets.com/article/malaysia-registers-inflation-21-2016?type=Corporate), reporting DOSM's December 2016 release; [MOF Economic Report statistical table](https://www.mof.gov.my/portal/arkib/economy/2018/st3_15.pdf) gives 2.1 | Medium (see note 1) |
| 2017 | 3.7 | n/a | [The Sun, "Inflation rises 3.5% in Dec 2017, full year 3.7%"](https://thesun.my/archive/inflation-rises-35-dec-2017-full-year-37-NUARCH521268); [The Edge, "Malaysia 2017 inflation 3.7%"](https://www.theedgemarkets.com/article/malaysia-2017-inflation-37-dec-prices-accelerate), both reporting DOSM's December 2017 release (24 Jan 2018) | Medium (see note 2) |
| 2018 | 1.0 | n/a | [DOSM, CPI December 2018](https://www.dosm.gov.my/portal-main/release-content/consumer-price-index-malaysia-december-2018): "CPI for the period January-December 2018 registered an increase of 1.0 per cent" | High |
| 2019 | 0.7 | n/a | [DOSM, CPI December 2019](https://dosm.gov.my/portal-main/release-content/consumer-price-index-malaysia-december-2019): "CPI for the year 2019 registered an increase of 0.7 per cent" | High |
| 2020 | -1.2 | n/a | [Malay Mail, 22 Jan 2021](https://malaymail.com/news/money/2021/01/22/statistics-dept-malaysia-recorded-1.2pc-drop-in-cpi-over-2020/1942960) and [The Edge](https://theedgemarkets.com/article/malaysia-2020-cpi-down-12-first-fullyear-deflation-1969), reporting DOSM's December 2020 release; confirmed by DOSM's own 2021 release ("as compared to a negative 1.2 per cent ... in 2020") | High |
| 2021 | 2.5 | n/a | [DOSM, CPI December 2021](https://www.dosm.gov.my/portal-main/release-content/consumer-price-index-malaysia-december-2021): "inflation for the period January to December 2021 ... 2.5 per cent" | High |
| 2022 | 3.3 | n/a | [DOSM, Analysis of Annual CPI 2023](https://www.dosm.gov.my/portal-main/release-content/analysis-of-annual-consumer-price-index-malaysia-2023): "2.5 per cent (2022: 3.3%)" | High |
| 2023 | 2.5 | 130.4 | [DOSM, Analysis of Annual CPI 2023](https://www.dosm.gov.my/portal-main/release-content/analysis-of-annual-consumer-price-index-malaysia-2023) | High |
| 2024 | 1.8 | 132.8 | [DOSM, Analysis of Annual CPI 2024](https://www.dosm.gov.my/portal-main/release-content/analysis-of-annual-consumer-price-index-malaysia-2024) | High |
| 2025 | 1.4 | 134.6 | [DOSM, Analysis of Annual CPI 2025](https://www.dosm.gov.my/portal-main/release-content/analysis-of-annual-consumer-price-index-malaysia-2025), 29 Apr 2026: "Malaysia's inflation increased at 1.4 per cent in 2025 with the index points increased to 134.6 from 132.8" | High |

Notes:

1. **2016.** An earlier MOF table (Economic Report 2016/17, written before the year ended) gives 2.3. The later table and the January 2017 reporting of DOSM's December release give 2.1, and independent series (IMF via YCharts, 2.09%) agree. 2.1 is the final figure.
2. **2017.** Third-party calculators that recompute from index levels show 3.80%. DOSM's published rate is 3.7. Use DOSM's published rate.
3. **How these were read.** The session's network blocked dosm.gov.my, open.dosm.gov.my and api.data.gov.my, so no page was fetched directly. Figures marked High come from DOSM's own release text as returned by web search. Figures marked Medium come from news reports of the DOSM release. Before shipping, one person should open the ten DOSM releases (or OpenDOSM's CPI dataset) and tick each figure. This is a 10-minute check.
4. **Sensitivity.** A 0.1-point error in any one year moves the 10-year average by 0.01 points, so the shown 1.8% is safe even if one Medium figure is off by a tenth.

## The average

Over the 10 years 2016-2025 (the same years as EPF's dividend record in #57):

- **Arithmetic:** (2.1 + 3.7 + 1.0 + 0.7 − 1.2 + 2.5 + 3.3 + 2.5 + 1.8 + 1.4) ÷ 10 = **1.78%**.
- **Compound (geometric):** (1.021 × 1.037 × 1.010 × 1.007 × 0.988 × 1.025 × 1.033 × 1.025 × 1.018 × 1.014)^(1/10) − 1 = 1.19192^(1/10) − 1 = **1.771%**.

Prices rose by about 19.2% over the decade. Both methods round to **1.8%** at DOSM's one-decimal precision.

Cross-check: chaining the rates back from the 2025 index (134.6) implies an average 2015 index of about 112.9. The 2015 annual index wasn't retrieved, so this is a consistency check only.

## Method: compound, not arithmetic

Use the **compound (geometric) average**, rounded to one decimal place for display.

- **It's the rate that reproduces the real price change.** The projection deflates by (1 + i)^n. Only the geometric mean, applied for 10 years, returns the actual 10-year rise in the price level. The arithmetic mean overstates it whenever the yearly rates vary. Here the gap is 0.01 points, but in a more volatile decade (Malaysia's 2008-2009, for example) it would be larger.
- **It matches how the rest of the projection works.** Dividends compound yearly in the projection (#57 Q11), so inflation should too.
- **Precedent.** Regulated pension projections apply one inflation rate compounded each year: UK Statutory Money Purchase Illustrations deflate at a prescribed 2.5% a year, and ASIC's superannuation calculator rules do the same with a prescribed rate (see [`reports/Malaysia personal finance and advice line.md`](reports/Malaysia%20personal%20finance%20and%20advice%20line.md), section "Projections should follow regulator practice"). Those regimes prescribe the rate rather than average history, so they settle "compounded", not "which average". Annualised returns and growth rates over several years are conventionally stated as compound rates (CAGR) for the same reason given in the first point.
- **Better still, compute it from index levels.** (Index 2025 ÷ Index 2015)^(1/10) − 1 avoids the rounding in the published rates. This needs DOSM's 2015 annual index, which wasn't retrieved here. With the rates above it gives the same 1.8% for display.

Side note for the spec (not part of this ticket): #57 Q15 says "real dividend = dividend less inflation". The exact real rate is (1 + d) ÷ (1 + i) − 1. At a 6.15% dividend and 1.77% inflation, subtraction gives 4.38% and the exact rate gives 4.30%. Over 30 years that's roughly a 2% difference in the result.

## When each year's figure is published

| Release | Contains | Timing | Examples |
|---|---|---|---|
| CPI, December YYYY (monthly release) | December year-on-year, and usually the full-year YYYY figure | About the third week of January | 2017: 24 Jan 2018; 2020: 22 Jan 2021; 2021: 21 Jan 2022; 2025: 20 Jan 2026 |
| Analysis of Annual CPI, Malaysia, YYYY | Full-year headline and core, the annual index level, by group and state | Late April | 2024: 29 Apr 2025; 2025: 29 Apr 2026 |

For the 2025 December release, the search showed only the December figure (1.6%), not a full-year line, so the April annual analysis is the safer citation for 2025. For earlier years the December release states the full-year figure.

**For the yearly refresh (#56, "not yet specified"):** EPF declares the dividend in late February or early March. The CPI figure for the same year is out by then (January). So both move to the new 10-year window together once a year, after the dividend declaration. The annual analysis in April confirms the figure and gives the index level. Cite it as "DOSM, Consumer Price Index, Malaysia; 10-year compound average 2016-2025; published 29 Apr 2026".

## Where to get the data

- **DOSM releases** (dosm.gov.my, release pages above): the citable source with a date.
- **OpenDOSM** (open.dosm.gov.my, data catalogue; API at api.data.gov.my): DOSM's open-data portal publishes CPI as machine-readable datasets. The exact dataset id and whether it has an annual series weren't confirmed, because the session couldn't reach the host. Check it before automating the refresh.
- **Bank Negara Malaysia** republishes CPI in its Monthly Highlights and Statistics. It's a secondary copy; cite DOSM.

## Open items

- Open each DOSM release once and tick the 10 figures (note 3).
- Retrieve the 2015 annual index (2010=100) to compute the average from index levels.
- Confirm the OpenDOSM dataset id for annual headline CPI.
