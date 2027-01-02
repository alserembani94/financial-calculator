# Gaps in the self-employed prototype

Status: **research only, nothing built.** Rules as of **30 December 2026**. It adds to [self-employed-deductions.md](self-employed-deductions.md), [socso.md §2.5](socso.md#25-self-employed-act-789-lindung-kendiri-formerly-sksps-and-platform-gig-workers-act-872) and [epf.md §7](epf.md), and doesn't repeat them.

- **[C]** confirmed in a primary source we read
- **[I]** inferred from a confirmed source
- **[R]** reported, or a search excerpt only
- **[U]** unknown

A platform's own page is a primary source for what that platform does, not for what the law says. Source numbers are at the end.

## Review, part by part

The owner asked on 2026-12-30 for a critical look at the [prototype](https://claude.ai/artifact/YDEg2wUcv6obXJXoeEVfqq) ("A usual month" version). This review is our judgement. The facts behind it are in §1 to §6. The prototype wasn't changed.

### The four that matter most

1. **Someone with a job and a side income gets a badly wrong tax figure.** The page taxes the side profit alone. RM24,000 of side profit shows **RM0** tax. On top of a RM5,000 salary it adds **RM2,524.50** a year (single, YA2026, EPF relief RM4,000 and SOCSO relief RM350). They may also get no EPF incentive (§4). The page's last card mentions the omission, but the figure itself carries no warning.
2. **"Left to spend" isn't cash for anyone paying a car or equipment loan.** The loan principal isn't a cost for tax, and the page never asks about it (§3). With a made-up instalment of RM900 a month, the example driver has RM1,886.90 left, not RM2,786.90.
3. **The kind of work doesn't decide the SOCSO rule. How each job is booked does** (§2). A cleaner on an app is required. The same cleaner booked directly is treated as voluntary. The four choices can't show that, or a person who does two kinds.
4. **The tax arrives later than the page suggests.** A twelfth of the tax is taken off each month, but nobody collects it that way. In a first year there may be no CP500. The next year can then bring the whole first bill **and** instalments for the second. [I] from self-employed-deductions.md §3.3

### Rules the page gets wrong

| # | What we show | What the sources say |
|---|---|---|
| 1 | "The app takes 1.25% of each job" | Not true of every app. Grab's page still says its automatic system is being built and asks drivers to enrol and pay themselves. Bolt started on 15 October 2026. [C] [G1] [G2] |
| 2 | 1.25% of "what the app pays you" | Tips are excluded by law. Bolt also leaves out its commission, bonuses and tolls. [C] [G3] [G2] |
| 3 | The deduction stops at the plan's yearly amount | PERKESO says it continues until 24 months are covered. For Plan 1 that's RM314.40. [C] for 24 months [G4], [I] for the amount |
| 4 | A driver always gets i-Saraan Plus (20%, up to RM600) | Only if money goes in **through the platform**. Otherwise it's ordinary i-Saraan, up to RM500. [C] [G5] for the condition, [I] for the fallback |
| 5 | The EPF incentive is for anyone self-employed | Someone whose employer pays EPF for them is shut out of Plus. The i-Saraan page describes its members as "not employed by others". [C] [G5] [G6] |
| 6 | "Hawker or taxi driver" are the only compulsory non-app workers | Lorry, van and other goods drivers are in a compulsory sector too. [C] for the sector, [I] for the driver |
| 7 | Freelance: SOCSO is "your choice" | Compulsory when the work comes through a platform, such as an app for cleaners. [C] [G4] Q5 |
| 8 | Driver's costs: "Petrol, servicing, insurance" | Leaves out the car: loan interest and capital allowance count, the loan principal doesn't. Commission is missing too. [C] for the law, §3 |

### Each part of the page

| Part | Gaps |
|---|---|
| **Kind of work** | One choice only. No goods driver without an app, no app work apart from driving, no "I also have a job". Doesn't ask citizenship or age: SOCSO's scheme is for citizens and permanent residents, and i-Saraan is for Malaysians under 60 |
| **Income** | "What the app pays you" doesn't say whether that's before commission, or with tips, bonuses and tolls. All of it is income for tax, but only some of it counts for the 1.25% (§1a). Two apps have to be added up by hand |
| **Costs** | One box hides the hardest question: what counts. Nothing on private use, capital allowance, loan interest, or getting paid late. Someone who enters the whole car instalment gets too little tax |
| **Usual month** | Multiplied by 12. No bad months, no part year, and no way to enter real months. A loss in one month can't be seen |
| **Income tax** | Single, with only the personal and EPF reliefs. No spouse, children, insurance, medical or other relief, so many people see too much tax. No zakat, although Petawang already works it out. Losses from an earlier year aren't asked for |
| **SOCSO** | See the table above. It also doesn't tell an app driver what Plan 1 covers: an insured income of RM1,050 a month, whatever they earn. The 2026 government matching isn't shown (first-time payers in a voluntary sector paid RM70.00 of Plan 2). It closes on 31 December, and 2027's amounts aren't published |
| **EPF** | "Government adds" shows a monthly amount, but it's credited twice a year (§4). The person must register first. The lifetime limit isn't checked. The RM7,000 relief shares RM3,000 with life insurance |
| **Left to spend** | Doesn't say what's missing compared with a job: no employer's EPF, no paid leave, no EIS if work stops |
| **Results** | Doesn't lead anywhere. The Threads request behind this was about loans, and nothing here feeds Commitments or DSR. Lenders' own way of counting this income is unconfirmed (self-employed-deductions.md §9.4) |
| **Year** | 2026 rules only. From 1 January people will plan for 2027, and the new rates weren't gazetted when we checked (§5) |
| **Business duties** | Nothing on SSM or a council licence, keeping records for 7 years, or the sales levels that bring in service tax and e-Invoice |

### Faults found by trying it

- Typing **5k**, **RM5000** or **-500** counts as RM0 with no message. The answer then says "Costs are more than income".
- EPF above RM100,000 a year is cut without saying so: RM20,000 a month is counted as RM8,333.33.
- "EPF the platform adds" accepts any amount.
- "You've chosen not to contribute" assumes a decision. Someone may only have skipped the box.

### What holds up

- Tax isn't optional, EPF is, and SOCSO depends on the work.
- 0 for EPF and "No plan" for SOCSO need no extra switch.
- The tax sums match the worked example in self-employed-deductions.md §8.
- Working out the tax by the year, whichever way the figures are entered.

### If this is picked up later

The smallest honest version is probably one group first: **sole proprietors and freelancers paid directly, with a yes or no question about a job.** App drivers need the most rules, and those are still changing.

## 1. The platform's 1.25%

### (a) 1.25% of what?

- The platform deducts from the worker's **"earnings"**. [C] Act 872 s.83(c), (d) [G3]
- The definition: "any payment payable to a gig worker under a service agreement but **does not include tip and gratuities, and other benefits** received by the gig worker". [C] s.2 [G3] The ministry's FAQ repeats it. [C] Q30 [G7]
- **Tips are out.** [C] A tip counts as one whether it's paid directly or through the platform. [C] s.2
- **Commission isn't mentioned** in the Act, the regulations or either FAQ. PERKESO's FAQ says only 1.25% of "every task or job transaction". [C] Q8 [G4] "Payable to a gig worker" points to the amount after commission. [I]
- **Bolt does it after commission:** "1.25% of your net trip earnings (trip fare minus Bolt commission)". Its example is a RM50 fare, RM40.75 after commission and RM0.51 deducted. "Tips, bonuses and tolls are not deducted." [C] for Bolt [G2]
- **Incentives:** no official text names them. "Other benefits" may cover them. [I] The minister is reported to have said tips and incentives aren't affected. [R] [G8]
- Whether Grab will use the same base: [U].

So the prototype's field should ask for trip earnings after commission, without tips, bonuses and tolls. Those still count as income for tax. [I]

### (b) After RM157.20

PERKESO's FAQ says two different things:

- **Q8:** deductions are made until the total covers the chosen plan's **yearly** amount. [C] [G4]
- **Q15:** once Plan 1's RM157.20 is reached, deductions **continue up to a maximum of 24 months**, provided the current plan is paid up. The worker is also asked whether to move to a higher plan. [C] [G4]
- **Q18:** deductions stop once the worker's contributions make up 24 months. [C] [G4] PERKESO's leaflet says the same. [C] [G9]

Three sources agree on 24 months, so use that.

| Question | Answer |
|---|---|
| Is the ceiling RM314.40? | Yes on Plan 1 (2 × RM157.20). [I] No source prints the figure |
| Higher plans | RM465.60, RM885.60 and RM1,185.60. [I] Bolt says the limit moves when the plan does. [C] for Bolt |
| What does the excess do? | It can pay for a higher plan. [C] Q9, Q15. Otherwise it fills the next 12 months. [I] The FAQ never says so in words |
| Is it refunded? | Contributions aren't refundable. [C] Act 789 s.11(3) [G10] Bolt refunds only what PERKESO **rejects** above the limit. [C] for Bolt [G2] |

- Plan 1 is covered by RM12,576 of earnings, and 24 months by RM25,152. [I] The prototype's default driver, on RM60,000, would pass both in the first year and could have **RM314.40** taken, not RM157.20.
- The second RM157.20 is a prepayment, not a higher yearly cost. Over a longer period Plan 1 still averages RM157.20 a year. [I]
- **The driver who said it stops at RM157 may well be right about their own case.** Grab wasn't deducting per trip on its page, so a Grab driver who pays PERKESO directly for Plan 1 pays RM157.20 and stops. [I] It isn't the rule for platforms that deduct.

**Which platforms deduct.** On 12 May 2026 seven platforms had finished registration and only Fastgig had finished both steps. [C] [G11] Bolt began on 15 October. [C] [G2] We found no later list. [U]

**Grab pays part of it.** From June to December 2026 it reimburses Ultimate drivers up to RM10.50 a month and Platinum drivers up to RM6.60 (at least 30 trips). [C] [G1] The prototype has no place for this. Whether it continues in 2027: [U]. Bolt pays nothing toward it. [C] [G2]

### (c) Two platforms

- Each platform deducts, and it all goes into **one PERKESO wallet**. [C] Q10 [G4]
- One combined limit. [C] for Bolt's description [G2], [I] from Q10
- Several kinds of platform work need only **one** contribution, under the "Service Provider" sector. [C] Q11 [G4]
- Platform work **plus** a non-platform trade, such as a driver who also runs a stall, needs a **separate contribution** for the second one. [C] Q11 [G4]; Act 789 s.11(1), "for every self-employment activity" [G10] The prototype allows one plan only.

### (d) The shortfall

- Yes, it must be topped up. The platform notifies the worker, who pays through the PRIHATIN portal, the app or an office. [C] s.83(e) [G3]; Q14 [G4]
- **No deadline is published.** [U] The three-day limit in P.U.(A) 143/2026 reg 3 is for the platform's notice that deductions went **over**, not under. [C] [G12]
- **Monthly or yearly isn't settled.** The Act and the ministry compare with the **monthly** minimum (RM13.10). [C] s.83(e) [G3]; Q119 [G7] PERKESO's FAQ works on the yearly RM157.20. [C] Q8, Q15 [G4]
- A worker with a shortfall can still claim, but PERKESO takes it out of the benefit. [C] Q28 [G4]
- Not paying a contribution that's due is an offence: up to two years' jail, RM10,000, or both. [C] s.86(a) [G3]
- Cover starts from the first job. [C] Q12 [G4] In April 2026 PERKESO paid a driver whose own plan had lapsed. [C] [G11]

## 2. Who else must be in the scheme

| Person | Required? |
|---|---|
| Lorry or van driver, own account, no app | **Yes.** The schedule covers carrying "goods or food by any person" by any motor vehicle, owned or operated, for hire or reward. [C] First Schedule para 9 [G10] PERKESO lists goods or food transport as compulsory. [C] Q2 [G13] That it reaches this driver: [I] |
| The same driver, employed by a company | Not this scheme. The employer's SOCSO applies. [I] |
| Bus driver, own account | Yes. PERKESO names taxi, e-hailing and bus drivers. [C] [G14] |
| Cleaner or handyman booked through an app | **Yes.** All platform work is compulsory. [C] Q5 [G4] The leaflet lists maintenance, domestic services and carers. [C] [G9] |
| The same person, booked directly | PERKESO treats it as voluntary. [C] Q5, Q13 [G4] The Act's own wording is wider (self-employed-deductions.md §4.1) |
| Freelancer on an online marketplace | Probably, if it connects them to customers: that is the Act's test for a platform. [I] Foreign marketplaces: [U] |

- **Age:** no limit. PERKESO says "regardless of age". [C] [G14] We found none in Act 789, and the ministry says Act 872 sets none. [C] Q122 [G7]
- **Citizenship:** citizens and permanent residents only. [C] Act 789 s.2 [G10]; Act 872 s.2 [G3]
- **A job and a side gig:** the gig still has to be covered. Act 789 applies to anyone doing a listed activity and has no exception for employees. [C] for the text, ss.2, 11(1) [G10], [I] for the result. PERKESO accepts full-time or part-time work, though that line is about its 2026 matching offer. [C] Q7 [G13] Employee SOCSO doesn't replace it. [I]

## 3. The driver's car

| Item | Treatment |
|---|---|
| Loan **interest** | A business cost, for the business share. [C] ITA s.33(1)(a)(ii): interest on money "laid out on assets used" to produce the income [G15] |
| Loan **principal** | Not a cost. It enters through capital allowance. [C] Schedule 3 para 46 [G15] |
| Capital allowance on hire purchase | Worked out on the **capital part of the instalments paid in that year**, not the full price. The buyer is treated as the owner. [C] para 46 [G15] |
| Rate | 20% first-year, plus 20% a year. [C] LHDN working sheet HK-1.2.4 [G16] |
| Limit | RM50,000 of cost, or RM100,000 if bought new for RM150,000 or less. No limit for vehicles **licensed for commercial transport of passengers**. [C] para 2(2) [G15] |
| Is an e-hailing car "licensed" in that sense? | [U] Nothing from LHDN found |
| Private use | Keep a record of business and private mileage and split the costs by it. [C] Public Ruling 5/2000 para 3.5.3 [G17] Applying the same split to capital allowance: [I] |

- **Guidance for e-hailing drivers:** we found none with worked rules. LHDN's 2024 slides only list e-hailing drivers as a business. [C] [G18] A 2016 news report has LHDN saying drivers can claim fuel, tolls, maintenance and the operator's fee. [R] [G19]
- **Gross or net of commission:** no LHDN text found. [U] Tax is on gross income less costs, so gross fares with commission as a cost, or net pay without it, give the **same profit**. [I] The mistake to prevent is entering net pay **and** commission. Gross also matters for the RM100,000 receipts rule (self-employed-deductions.md §3.4). [I]
- **Cash left isn't profit.** The whole instalment leaves the driver's pocket, but only part lowers tax. The prototype's "Left to spend" is too high for anyone paying a car loan unless it says instalments aren't included. [I]

## 4. EPF: i-Saraan and i-Saraan Plus

| | i-Saraan | i-Saraan Plus |
|---|---|---|
| Register? | Yes: the app, a kiosk or an EPF office. [C] [G6] | Register for i-Saraan first. Plus then starts by itself with the first contribution through a platform. [C] [G5] |
| How to pay | Any channel. [C] [G6] | Must go through the platform to qualify. After that, own payments through other channels count toward the RM600 too. [C] Q10 [G5] |
| Incentive | 20%, up to RM500 a year | 20%, up to RM600 a year |
| Two platforms | Not applicable | Added together, one RM600 limit. [C] Q13 [G5] |
| When it's credited | Twice a year, once the government has paid EPF. [C] [G6] | The same. [C] Q18 [G5] |
| Goes into | Akaun Persaraan, under 55. [C] | The same. [C] Q19 [G5] |

- **One incentive a year**, not both. [C] Q17 [G5]
- **Having a job:** Plus requires that the member "is not receiving mandatory contributions from an employer". [C] Q13 [G5] i-Saraan describes people "not employed by others". [C] [G6] Pensionable civil servants and serving military are allowed in both. [C] A private-sector employee with a side gig should therefore see **no** incentive. [I]
- **Cut-off:** it counts contributions "made for the current year". [C] [G6] KWSP gives no cut-off date. Electronic payments take up to 3 working days and others up to 7, so a payment in the last days of December may count for the next year. [C] for the times [G6], [I] for the risk
- **Refunds:** none, for either. [C] [G5] [G6]
- **End year:** neither page gives one. [U]
- **Which platforms take part:** KWSP publishes no list on the page. [U] It says platforms "must" pay in for their workers for Plus to apply. [C] [G5] We found no law that makes them offer it. [U]
- **A platform's own top-up:** KWSP's page doesn't mention one, so the prototype's "EPF the platform adds" rests on nothing official. [C] for the page, [U] for individual platforms

## 5. Finance Act 2026

**Update, 2 January 2027:** published on 31 December 2026 as Act 890. See [income-page.md §5](income-page.md#5-the-2027-law-is-out).

**No sign of it as of 30 December 2026.** [C] for the list. We read the federal law site at about 7.45 pm Malaysian time. Its newest Acts are 887, 888, 889, A1801, A1802 and A1803, and none is a Finance Act. [G20] A search found no report of gazettal either. [R] Last year's was gazetted on **31 December**. [R] Check again on 31 December and in the first days of January. Keep YA2026 rates until then.

**Also new, and it changes self-employed-deductions.md §5.2:** from **1 January 2027**, a payment to a non-resident for software is exempt when a business uses it "solely for administrative, ancillary, internal management or support functions", cloud software included. No withholding applies to it (s.109 is switched off). It doesn't cover commercial exploitation, or software that is an integral part of what the business sells. [C] P.U.(A) 457/2026 paras 1 to 4 [G23] It replaces a 2019 exemption order, P.U.(A) 147/2019, which we haven't read, so our "10% on software" line may be too broad for 2026 as well. [U] Whether foreign online ads are affected: [U].

## 6. How many people

| Group | Number | Source |
|---|---|---|
| Own-account workers | **3.2 million**, October 2026 | DOSM. [C] [G21] |
| Platform workers registered with PERKESO | 1.28 million by 18 September 2026 | Hansard, already in socso.md §2.5 |
| Gig workers | About 1.2 million to 1.64 million. Definitions differ | News and ISEAS. [R] [G22] |
| People with a second job | Not found | [U] |

Own-account workers run their own work without paid staff, so the first row includes many gig workers. Don't add the rows. [I]

## Not reached

- LHDN's 2021 article on gig tax is a scanned image. Only its summary could be read, and it holds no rules.
- Free Malaysia Today's report of the minister's words, and DOSM's data files, are blocked here.
- Later amendments to Act 789 weren't checked. PERKESO's copy is as at 1 October 2021.

**Worth asking in writing.** PERKESO: the base (commission, incentives), monthly or yearly shortfall, its deadline, and what the second 12 months buys. LHDN: whether an e-hailing permit lifts the car limit. KWSP: the platform list and end year.

## Sources

Read 30 December 2026. "Browser" means the site was read in Chrome.

- **[G1]** Grab, [SOCSO LINDUNG KENDIRI](https://www.grab.com/my/grab-benefits/protection/socso-lindung-kendiri/). Browser. Undated, so it may lag behind the app.
- **[G2]** Bolt, [PERKESO support article](https://bolt.eu/en-my/support/articles/71910/) and [driver guide](https://bolt.eu/en-my/driver/guide/perkeso/). Browser.
- **[G3]** [Gig Workers Act 2025 (Act 872)](https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3272166_BI/Act%20872%20-%20GIG%20WORKERS%20ACT%202025.pdf): ss.2, 12, 82, 83, 86.
- **[G4]** PERKESO, [FAQ 2/2026, 31 Mar 2026](https://perkeso.gov.my/images/lindung/kendiri/080425-FAQ%20AKTA%20PEKERJA%20GIG.pdf): Q5, Q8 to Q15, Q18, Q28. Browser.
- **[G5]** KWSP, [i-Saraan Plus](https://www.kwsp.gov.my/en/member/savings/i-saraan-plus), page and FAQ. Browser.
- **[G6]** KWSP, [i-Saraan](https://www.kwsp.gov.my/en/member/savings/i-saraan), page and FAQ. Browser.
- **[G7]** Ministry of Human Resources, [Act 872 FAQ](https://www.mohr.gov.my/aktapekerjagig2025/assets/documents/faq.pdf): Q30, Q117, Q119, Q122. Browser.
- **[G8]** Free Malaysia Today, [31 Mar 2026](https://www.freemalaysiatoday.com/category/nation/2026/03/31/tripartite-councils-first-order-of-business-gig-workers-income-rates). Search excerpt only.
- **[G9]** PERKESO, [gig worker leaflet](https://www.perkeso.gov.my/images/sps/risalah/RISALAH_PEKERJA_GIG.pdf). Browser.
- **[G10]** [Act 789, PERKESO's copy](https://www.perkeso.gov.my/images/akta/ACT%20789/ACT%20789%20(BI)_SELF-EMPLOYMENT%20SOCIAL%20SECURITY%20ACT%202017.pdf): ss.2, 3, 11, First Schedule. Browser.
- **[G11]** PERKESO, [media release, 12 May 2026](https://www.perkeso.gov.my/images/kenyataan_media/2026/120526%20-%20NAHAS%20LEBUH%20RAYA%20MEX%20-%20PEMANDU%20E-HAILING%20LAYAK%20TERIMA%20FAEDAH%20PERKESO.pdf). Browser.
- **[G12]** [P.U.(A) 143/2026](https://lom.agc.gov.my/ilims/upload/portal/akta/outputp/3434451/PUA143_2026.pdf): regs 2, 3.
- **[G13]** PERKESO, [FAQ 1/2026](https://www.perkeso.gov.my/images/belanjawan2026/kendiri_padanan_caruman/060426-FAQ%20INISIATIF%20BELANJAWAN%202026%20-%20LINDUNG%20KENDIRI-XNS250112.pdf): Q2, Q3, Q7. Browser.
- **[G14]** PERKESO, [Pekerjaan Sendiri](https://www.perkeso.gov.my/perkhidmatan-kami/perlindungan/pekerjaan-sendiri.html). Browser.
- **[G15]** [Income Tax Act 1967, LHDN copy as at 1 Jan 2026](https://www.hasil.gov.my/wp-content/uploads/Income-Tax-Act-1967-online-version-as-at-1-January-2026.pdf): s.33(1)(a), Schedule 3 paras 2(2), 46. Browser.
- **[G16]** LHDN, [working sheets](https://www.hasil.gov.my/wp-content/uploads/working_sheet_2.pdf): HK-1.2.4. Undated. Browser.
- **[G17]** LHDN, [Public Ruling 5/2000 (revised)](https://www.hasil.gov.my/wp-content/uploads/PR5_2000_Rev.pdf): para 3.5.3. Browser.
- **[G18]** LHDN, [small-trader slides, 3 Mar 2024](https://www.hasil.gov.my/wp-content/uploads/T2024_slaid-saya-peniaga-bijak-cukai.pdf). Browser.
- **[G19]** Astro Awani, [LHDN on Uber and GrabCar drivers](https://de-awani-web-portal-stg.eco.astro.com.my/berita-bisnes/income-tax-uber-grabcar-drivers-similar-other-individuals-lhdn-137589?amp=1). Search excerpt only.
- **[G20]** Attorney General's Chambers, [Federal Legislation](https://lom.agc.gov.my/), home page lists.
- **[G21]** DOSM, [Labour Markets dashboard](https://open.dosm.gov.my/dashboard/labour-market), updated 11 Dec 2026. Browser.
- **[G22]** ISEAS, [Perspective 2026/48](https://www.iseas.edu.sg/wp-content/uploads/2026/07/ISEAS-Perspective_2026_48.pdf) (1.64 million), and The Vibes, [Gig Workers Bill](https://www.thevibes.com/articles/news/115884/govt-moves-to-protect-gig-economy-as-gen-z-embraces-flexible-work) (over 1.2 million). Search excerpts only.
- **[G23]** [P.U.(A) 457/2026](https://lom.agc.gov.my/ilims/upload/portal/akta/outputp/3901604/PUA%20457.pdf), made 29 Dec 2026.
