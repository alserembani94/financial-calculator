# What you own: market-priced and real assets

Research for the future **What you own** section ("Harta anda", `docs/brand.md`). Read 2026-12-11. Covers shares, gold, crypto, crowdfunding, property, vehicles and cash-like items. EPF, deposits, ASNB, Tabung Haji, unit trusts, PRS and SSPN are covered by other notes.

**Confidence marks** used below:

* **P** = primary page read in this session.
* **PS** = primary source, seen only through a search snippet.
* **S** = secondary (news, bank or broker page, blog).

**Network note.** `www.bnm.gov.my` timed out every time in this session (page and PDFs). `api.bnm.gov.my` and `apikijangportal.bnm.gov.my` are blocked by this session's network settings. So every BNM fact here is PS or S. `www.akpk.org.my` and `www.pidm.gov.my` were reachable.

**Verification pass, 2026-12-12.** `www.sc.com.my` was opened directly and the SC facts below were checked; they are marked P where the page said so, and corrections are marked "Corrected 2026-12-12". `www.bursamalaysia.com` still refused (HTTP 403), so Bursa facts are unchanged. SC's InvestSmart lives on a separate site (`investsmartsc.my`) that this session could not open.

## Summary

* Every asset here can be valued in one of three ways: **units × a price the person types**, **an estimate the person types**, or **purchase price and date** kept as a hint. None needs a live price feed.
* Only two public bodies publish a dated price or index that fits the "named public body" rule: **BNM** (Kijang Emas daily prices) and **JPPH/NAPIC** (Malaysian House Price Index). Neither is a valuation of the person's own item.
* No public body publishes vehicle depreciation tables. Insurers use market values from an industry database (ISM), not a public table.
* **Tax changed since the brief was written.** Dividends are no longer fully tax-free for individuals: from 1 January 2025 dividends above RM100,000.00 a year are taxed at 2%. REIT distributions lost the 10% final withholding rate on 31 December 2025 and are now taxed at the person's normal rates.
* Crypto is not legal tender, has no deposit protection, and gains are taxed only if they are "revenue in nature" (LHDN guideline, 2nd edition, 5 December 2025).
* E-wallet balances and bank gold investment accounts are **not** PIDM-protected.
* For net worth, the public bodies give **definitions** (AKPK: assets minus liabilities) and **population ratios** (BNM FSR: household financial assets 2.1 times debt). No public body gives a personal net-worth benchmark. The "3 to 6 months" emergency fund is attributed to AKPK only in news and an old booklet, and an older AKPK booklet says 6 to 12 months. Treat it as a rule of thumb.

## Part 1. Asset types

### 1.1 Shares on Bursa Malaysia, ETFs and REITs

**What it is.** A share is part-ownership of a listed company. An ETF is a fund listed on Bursa that tracks an index or a commodity. A REIT is a listed trust that owns rent-earning property.

| Item | Finding | Conf. |
|---|---|---|
| Regulator | SC (Capital Markets and Services Act 2007); Bursa runs the exchange | PS |
| Accounts | A **CDS account** records holdings; a broker's **trading account** places orders. CDS opening fee RM10.00, age 18 and over (as reported). Direct CDS or **nominee** account (broker holds in its name) | S |
| Protection | No deposit insurance. Shares in a direct CDS account are in the person's name | S |
| Shariah | SC's Shariah Advisory Council publishes the **List of Shariah-compliant Securities** twice a year, on the last Friday of May and November (since 2007), based on companies' latest audited accounts and a two-tier test of business activities and financial ratios. May 2025: 850 securities, about 80% of listed securities (news only). The SC list page loads each edition by a script from another host, so neither the May 2025 count nor the November 2026 list was seen on the primary site | P (timing and method: SC list page; SC releases 29 Mar 2007 and 28 Nov 2019); S (May 2025 count, The Star) |
| Value | Market price × number of units. Bursa prices are public but not from a source this app can fetch (blocked here, and a fetch would be a third-party request) | |
| Liquidity | High in normal markets (settles in about 2 market days, S); can fall in a crash | S |
| Tax: dividends | Single-tier: the company pays tax first. **From 1 Jan 2025, an individual's Malaysian dividends above RM100,000.00 a year are taxed at 2%** (Finance Act 2024; ITA Sch 6 para 12B). The first RM100,000.00 stays exempt | S (several firms agree) |
| Tax: REITs | 10% final withholding for individuals **expired 31 Dec 2025**. From YA 2026 resident individuals declare REIT distributions and pay normal rates (LHDN Practice Note 2/2026, 18 Mar 2026). A return of the 10% rate is lobbied for Budget 2027: **not law** | S (EY, KPMG) |
| Tax: gains | No capital gains tax for individuals on listed shares. The 2024 CGT on unlisted shares covers companies, not individuals. A person who trades as a business may be taxed on gains | S |

**Foreign shares (brief).** SC-licensed local apps let Malaysians buy US and other shares, held through a custodian or nominee. US dividends to Malaysians suffer 30% US withholding (no US-Malaysia treaty, per most sources, S). Foreign-sourced income received by resident individuals is exempt until **31 Dec 2036** (P.U.(A) 451/2024, in force 1 Jan 2027; S). Value needs a foreign price and an exchange rate, both typed by the user.

**Values a user would enter.** Name or ticker (optional, free text), number of units, price per unit. Optional: purchase cost, date of the price. For foreign: currency and rate to RM.

### 1.2 Gold and precious metals

**What it is.** Gold held as bars, coins or jewellery, or as grams credited in a bank account.

| Form | What it is | Regulator / protection | Conf. |
|---|---|---|---|
| Physical gold (bars, coins) | Bullion the person keeps | No protection; dealer-dependent | S |
| **Kijang Emas** | BNM's gold bullion coin, 1 oz, ½ oz, ¼ oz, 99.99% gold. **Legal tender** with face values RM200.00, RM100.00, RM50.00, but price follows the international gold price. Minted by the national mint, sold through Maybank | PS (BNM FAQ and launch release, via snippets) |
| Bank gold investment account (GIA) | A passbook of grams, often backed by bullion held by the bank or a refiner | **Not PIDM-protected**: Maybank MGIA, KFH, RHB and Bank Muamalat disclosure sheets say so | S (bank PDS via snippets) |
| Gold jewellery | Worn gold; price includes workmanship (upah) that is not recovered on sale | No protection | S |

**Shariah.** BNM's Shariah Advisory Council set **Shariah parameters on gold and silver investment** at its 135th meeting (28 May 2013): contracting parties, subject matter, offer and acceptance, and delivery (PS). Gold traded against money must be on a spot basis. The SAC's buy-now-pay-later ruling (effective 24 January 2024) allows gold and silver BNPL only on spot terms with settlement within two days (PS). Islamic GIAs use bai' sarf and wakalah (S).

**Zakat on gold (brief).** Already researched in [zakat.md §3.4](zakat.md#34-zakat-emas-gold-advanced): kept gold, uruf 85 g; worn jewellery, uruf 800 g in WP; 2.5% of the whole weight's value at PPZ's published price (2026: RM399.95/g). The rules differ by state.

**BNM Kijang Emas prices as a dated public reference.**

* BNM publishes a daily table at `www.bnm.gov.my/kijang-emas-prices`: date, then selling and buying price for 1 oz, ½ oz and ¼ oz (PS). A cached snapshot showed 20 Aug 2026: 1 oz selling RM19,363.00, buying RM18,610.00 (PS, cached, could not be checked).
* The same data is in **BNM's Open API**: base `https://api.bnm.gov.my`, Kijang Emas listed in BNM's launch release; free; needs header `Accept: application/vnd.BNM.API.v1+json` (PS, portal FAQ via snippet). Path `/public/kijang-emas` with date, year and month filters is reported by third-party wrappers only (S).
* **Fit with the rules.** It is a named public body with a date, so it can be a reference. But it is the price of one coin, which includes a dealer spread. It is not the value of a bar or a ring. A per-gram figure would be a derived number (1 oz = 31.1035 g), and that derivation should be stated.
* **Fetching without user input.** A request for "today's Kijang Emas price" sends nothing the user typed. It would still be a request to a third party from the browser (BNM sees the visitor's IP). ADR-0002 forbids requests "carrying user input", so this may be allowed, but it needs an owner decision. A safer option: fetch at **build time** and ship a dated figure in the page, like other config values. See Open questions.

**Values a user would enter.** Form (bar or coin, GIA, jewellery), grams (or ounces for coins), price per gram the person types. Optional: purity (999.9, 916 for 22K jewellery), purchase cost and date. Kijang Emas: number of coins per size, price per coin.

### 1.3 Crypto and other digital assets

**What it is.** Tokens such as Bitcoin held on an exchange or in a personal wallet.

| Item | Finding | Conf. |
|---|---|---|
| Legal tender | **Not legal tender.** BNM 2014 (Bitcoin), BNM-SC joint statement 2018, joint response 2020: not a regulated payment instrument | PS |
| Regulator | SC. Digital currencies and tokens are prescribed as securities by the Capital Markets and Services (Prescription of Securities) (Digital Currency and Digital Token) Order 2019, in force 15 January 2019. Exchanges must be registered as **Recognized Market Operators (DAX)**; unregistered ones must stop and return investors' money and assets | P (SC list page) |
| Registered DAX | **Five**, on the SC list "as of 20 July 2026": HATA Digital, Luno Malaysia, MX Global, SINEGY DAX, Kinetic DAX. The page's opening paragraph still says "three" (old text); the table is what counts. Link to the SC page; don't copy the list into the app | P (SC list page) |
| Which tokens | Each DAX may only offer assets that meet SC criteria. No current official list of permitted tokens was found. Revised Guidelines on Recognized Markets, in effect 20 May 2026, speed up product approval and tighten client-asset and governance rules. DAX operators join the Financial Markets Ombudsman Service (FMOS) in 2026. Trading on registered DAX was RM17.14 billion in 2025 | P (SC release 20 May 2026; Guidelines R14-2026) |
| Protection | No deposit insurance; PIDM covers deposits only. FMOS membership (2026) gives "a formal dispute resolution avenue", not cover for losses. Self-held wallets have no protection | P (SC release 20 May 2026), S |
| Shariah | SC's SAC said in principle (7 July 2020) that investing in and trading digital currencies and tokens on registered DAX is permissible; tokens' uses and rights must be Shariah-compliant | S |
| Tax | LHDN guideline on digital currency transactions, **2nd edition, 5 Dec 2025**: gains are taxable if "revenue in nature" (frequent trading, short holding, profit motive), not if capital. Swaps between tokens count as disposals. Mining, airdrops and pay in crypto are covered | PS (PDF found, not read) / S |
| Value | Quantity × price in RM. Prices are public but come from exchanges or private aggregators, not a public body | |
| Liquidity | High on a DAX in normal times; can be frozen or halted | S |

**Values a user would enter.** Asset name (free text), quantity, price per unit in RM. Optional: purchase cost and date.

### 1.4 Peer-to-peer financing and equity crowdfunding (brief)

* **P2P financing** ("pembiayaan antara rakan setara (P2P)", P, SC BM release): the person lends to small businesses through an SC-registered platform. **Equity crowdfunding (ECF)** ("pendanaan ramai berasaskan ekuiti (ECF)", P, same release): the person buys shares in an unlisted company. Both are SC **Recognized Market Operators** under the Guidelines on Recognized Markets (P). **Corrected 2026-12-12:** the Malay names were "pembiayaan rakan ke rakan" and "pendanaan ramai ekuiti".
* **P2P limit, still current but per platform.** The 2016 release said retail investors are "strongly advised" to keep P2P exposure to RM50,000.00 "at any point of time". The current Guidelines (revised 20 May 2026, para 14.33) say P2P operators "must encourage retail investors to limit their investments on **any P2P platform** to a maximum of RM50,000 at any period of time". So it is guidance per platform, not a legal cap on the person (P). Sophisticated and angel investors have no limit.
* **ECF limit, a hard rule (P, para 13.31).** Retail investors: at most **RM10,000.00 per issuer** and **RM50,000.00 in total within 12 months**. Angel investors: RM500,000.00 within 12 months. Sophisticated investors: no limit. The limits apply to local and foreign investors.
* No deposit protection. Notes can default. ECF shares are illiquid, often for years.
* Value: P2P, the principal still outstanding (the platform shows it). ECF, the person's own estimate or cost.
* **Values to enter.** P2P: outstanding principal. ECF: amount invested, own estimate.

### 1.5 Property: house, land, shop

**What it is.** Real property the person owns, alone or jointly.

| Item | Finding | Conf. |
|---|---|---|
| Regulator | Land offices (titles); no investor protection scheme | |
| Value known by | Purchase price (on the SPA), a bank valuation, or the person's estimate. No public body values an individual property | |
| Public index | **Malaysian House Price Index (MHPI)**, compiled by JPPH (Valuation and Property Services Department) and published by NAPIC quarterly, by state and house type, using a hedonic method. 1Q2026: index 235.2 points, +1.7% year on year, average house price RM507,533.00 (as reported) | PS / S |
| Using the index | It could show "houses in your state changed by X% since you bought" as information. That is an **index movement**, not a value of the person's home. The base year is unclear in sources (1990, 2000 or 2010), and no open-data download was found. NAPIC was not reachable | S |
| Liquidity | Low: months to sell; costs (legal fees, stamp duty, agent) | S |
| Shariah | Owning property is permissible; any loan is a separate question (Commitments) | |
| Tax | **RPGT** on a gain when sold. Citizens and PRs: 30% in years 1 to 3, 20% year 4, 15% year 5, **0% from year 6**. Disposal must still be reported (e-CKHT). Rental income is taxed at normal rates | PS (HASiL rate table via snippet) |

**Link to the loan.** Follow [commitment-types.md §7a](commitment-types.md#7a-how-commitments-fit-with-the-other-sections-structure-agreed-in-discussion-2026-12-07): the asset and the loan are two records. The loan carries an optional `assetId`. The value is asked, never taken from the loan. Purchase price can be a labelled hint. Net worth shows value minus balance still owed. Joint ownership needs a share (as `jointSharePct` on loans).

**Values to enter.** Type (house, land, shop), estimated value today, own share %. Optional: purchase price and year, linked loan(s), state (only if an index view is built).

### 1.6 Vehicles

**What it is.** A car or motorcycle the person owns. It loses value over time.

| Item | Finding | Conf. |
|---|---|---|
| Public depreciation table | **None found** from any public body | |
| What BNM says | Since 2011 BNM requires insurers and takaful operators to **advise on a car's market value** at purchase or renewal, using **ISM's** automobile valuation system (ISM-ABI) or another credible database, and to show it in the renewal notice. Motor policies pay market value on total loss | PS (BNM notice via snippet) / S |
| Practical source | The **market value on the person's own insurance renewal notice**. It is dated and comes from a regulated process, but it is not a public reference and is about the person's own car | |
| Liquidity | Medium: can be sold in weeks; a loan must be settled first | |
| Tax | None on sale for individuals | |

**Link to the loan.** Same as property: optional `assetId` on the hire purchase or car loan; value asked, never assumed.

**Values to enter.** Type, estimated value (hint: "the market value on your insurance renewal"), date of that value. Optional: purchase price and year, linked loan.

**Other personal property** (furniture, phones, art). Consumer net-worth lists such as FINRA's (US) include "personal property". Malaysian public sources found do not say either way. Most such items sell for far less than cost. Suggest: an optional "Other things you own" line, own estimate only, shown apart from financial assets.

### 1.7 Cash at hand, money lent, e-wallets

| Item | Finding | Value | Conf. |
|---|---|---|---|
| Cash at hand | Notes and coins; no protection if lost | Amount | |
| Money lent to others | An informal loan the person expects back. No protection; may not be repaid | Amount still owed to them; optional "expected back by" | |
| E-wallet balance | E-money regulated by BNM. PIDM says plainly: "e-wallets are not protected by PIDM" (page dated 06/02/2026). Larger issuers must hold users' money in a trust account at a licensed bank (Guideline on Electronic Money). One provider claims the trust account is PIDM-covered; PIDM's own page says the wallet is not | Balance | P (PIDM) / PS (BNM) / S |

All three are liquid (lent money is not).

## Values per asset

"Live price?" asks whether showing a value needs a price feed. In every row the answer is no: the person types the price.

| Asset | English / Malay | Minimal input | Optional | Value shown | Public reference | Live price? |
|---|---|---|---|---|---|---|
| Bursa shares | Shares / Saham | units, price | name, cost, price date | units × price | None (Bursa prices are not a public body) | No |
| ETF | ETF / Dana dagangan bursa (ETF) | units, price | as shares | units × price | None | No |
| REIT | REIT / Amanah pelaburan hartanah (REIT) | units, price | as shares | units × price | None | No |
| Foreign shares | Foreign shares / Saham asing | units, price, currency, rate | cost | units × price × rate | None | No |
| Physical gold | Gold / Emas | grams, price per gram | purity, cost | grams × price | BNM Kijang Emas (coin only) | No; optional build-time figure |
| Kijang Emas | Kijang Emas | coins per size, price per coin | cost | coins × price | BNM daily price | No; optional build-time figure |
| Gold account | Gold investment account / Akaun pelaburan emas | grams, price per gram | | grams × price | Bank's own rate | No |
| Jewellery | Gold jewellery / Barang kemas emas | grams, price per gram | purity | grams × price | None | No |
| Crypto | Digital assets / Aset digital | quantity, price in RM | cost | quantity × price | None | No |
| P2P | P2P financing / Pembiayaan antara rakan setara (P2P) | outstanding principal | | as entered | None | No |
| ECF | Equity crowdfunding / Pendanaan ramai berasaskan ekuiti (ECF) | estimate | cost | as entered | None | No |
| Property | Property / Hartanah | estimate, own share % | cost, year, loan link | estimate × share | MHPI (movement only) | No |
| Vehicle | Vehicle / Kenderaan | estimate, date | cost, year, loan link | as entered | None (insurer's value is private) | No |
| Other things | Other things you own / Harta lain | estimate | | as entered | None | No |
| Cash at hand | Cash / Wang tunai | amount | | as entered | | No |
| Money lent | Money lent / Wang dipinjamkan | amount owed to you | due date | as entered | | No |
| E-wallet | E-wallet / E-dompet | balance | | as entered | | No |

Malay names are working terms from SC Malay pages where seen ("aset digital", "pendanaan ramai berasaskan ekuiti", "pembiayaan antara rakan setara", checked 2026-12-12; "hartanah"); the rest should be checked against brand.md's Malay voice. All money stored as whole sen; prices per unit need more precision than sen (for example RM0.035 per penny share, or a gram price), so a unit price may need its own type. See Open questions.

**One input pattern covers almost everything:** `quantity × unit price` (shares, ETFs, REITs, gold, crypto) or `amount` (everything else). Each value carries an **"as at" date** so the screen can say "your estimate from March 2026".

## Part 2. Net worth and wealth measures from public bodies

### 2.1 Definitions

| Body | What it says | Conf. |
|---|---|---|
| **AKPK** | "Your net worth is your total assets minus your total liabilities" (Money Sense booklet). Current AKPK education pages list "understanding net worth" (tertiary module) and "borrowing productively to encourage positive net worth" (entering-workforce module); the "importance of an emergency fund" is a topic, with no number shown. POWER! is AKPK's programme portal (power.akpk.org.my) | S (booklet) / P (akpk.org.my/financial-education, read 2026-12-11) |
| **BNM FSR** | Measures **households in aggregate**: household financial assets, liquid financial assets, debt. 2H 2025 (published 31 Mar 2026): financial assets **2.1 times** household debt (June 2025: 2.1 times); financial assets grew 6.2% annualised; EPF savings and deposits are 68% of financial assets. End-2024: liquid financial assets **134.3%** of household debt (2023: 132.3%) | PS (FSR via snippet) / S (The Star) |
| **BNM EMR 2025** | Refers to a "gradual decline in household liquid buffers"; 2025 liquid ratio not found | PS |
| **DOSM** | Household Income Survey 2024 (8 Oct 2025) measures income and spending, **not wealth**. No DOSM household wealth survey found. Academic work using the 2007 survey found real estate about 96% of household wealth | PS / S |
| **SC InvestSmart** | No net-worth definition or emergency-fund figure found. InvestSmart is on `investsmartsc.my`, which was not reachable; SC's own Investor Empowerment pages on sc.com.my (checked 2026-12-12) give neither | Not found on primary site; check InvestSmart by hand |
| **FEN / NS2.0** | National Strategy for Financial Literacy 2026-2030 (launched by BNM) has a Monitoring and Evaluation Framework. The known personal-level indicator is **share unable to raise RM1,000 in an emergency** (target 45% or less by 2030; 61% in 2024), per the earlier advice-line report. No net-worth target found | S |
| **EPF** | No net-worth definition found. EPF's own benchmarks (Basic Savings, RIA) are covered elsewhere | Not found |

BNM's Malay names (from commitments-copy.md): the FSR is "Tinjauan Kestabilan Kewangan". Net worth in Malay: "nilai bersih" (common usage; AKPK's Malay wording not seen).

### 2.2 Emergency savings

* **No public body was found publishing "3 to 6 months" in a current primary document.**
* AKPK is credited with "3 to 6 months of cost of living, including loan repayments" in news (Kosmo; Ipoh Echo 2020). An older AKPK "Money Sense" booklet says **at least 6 months, preferably 12** (S, Scribd copy). The two disagree.
* The only official personal benchmark is FEN's **RM1,000** emergency indicator (see the advice-line report).
* **Recommendation for the app:** "3 to 6 months" may be mentioned as a commonly cited guideline, never shown as a signal. A "months of expenses covered" figure (liquid assets ÷ monthly spending) is plain arithmetic and can be shown without a pass mark.

### 2.3 Ratios Petawang could show

| Ratio | Person's own figure | Public reference (named, dated) | Caveat |
|---|---|---|---|
| Financial assets ÷ debt | Sum of financial assets ÷ total balances owed | BNM FSR 2H 2025: households 2.1 times | National aggregate, includes EPF; not a target |
| Liquid financial assets ÷ debt | Liquid assets ÷ balances owed | BNM: 134.3% at end-2024 (via The Star) | Need BNM's definition of "liquid" (likely deposits, unit trusts, shares, excluding EPF); confirm in the FSR |
| Net worth | Assets − liabilities | None | Definition from AKPK only |
| Months covered | Liquid assets ÷ monthly spending | None official | "3 to 6 months" is rule of thumb only |
| Can raise RM1,000? | Liquid assets ≥ RM1,000.00 | FEN NS2.0 indicator | Already in advice-line report |

If BNM's household ratios are shown, show them as "Malaysian households overall", with the FSR edition and date, never as a line the person passes or fails.

### 2.4 The advice line

Detailed in [Malaysia personal finance and advice line.md](reports/Malaysia%20personal%20finance%20and%20advice%20line.md). The parts that matter here:

* **Showing the person's own totals and percentages is arithmetic.** CMSA "financial planning" is "analysing the financial circumstances of another person **and providing a plan**". A total and a breakdown are not a plan.
* **Risk rises with comparison to a target mix.** An allocation pie is fine. Labelling it "too much in property" or comparing it to an "ideal" mix is a recommendation about an asset class, which the SC treats as investment advice (see the Guidance Note below).
* **Corrected 2026-12-12: what the Digital Investment Management (DIM) framework covers.** The SC's 9 May 2017 release introduces DIM as licensing for "automated discretionary portfolio management services", a fund management business (P). It covers managing investors' money by algorithm. It does not, by itself, make a display or allocation tool a licensed activity; the earlier wording here said it did. The December 2022 Technical Note was not found on sc.com.my (the technical notes list loads by script), so it stays S.
* **SC Guidance Note on Provision of Investment Advice** (issued 30 Dec 2020, revised 4 Apr 2022 and 18 Jul 2024; read 2026-12-12, P). The parts that matter:
  * "Any communication involving providing recommendations or opinions which are likely to induce a person to take any action or position (e.g. buy, sell or hold) regarding a particular class, sector, or instrument" is likely to be advice. "Class" covers asset classes, so "too much in property" is on the wrong side.
  * A licence is needed when this is a business: done "in a structured manner with regularity", or with pay-for-advice, paid subscriptions, or an expectation of benefits. Income from views and "referral rewards" and affiliate marketing count towards "business".
  * "Talking or sharing factual information about an investment product or towards educating the followers (as opposed to advising) would not likely require a licence."
  * "Having a disclaimer that states that you are not providing an investment advice, in itself, does not relieve you from the requirement of holding a licence." So a disclaimer is no substitute for keeping the content educational.
  * The note is about securities and derivatives under the CMSA. It does not cover deposits, EPF or property, but ADR-0001 applies to all of them anyway.
* **Per-asset facts must stay general.** No named shares, coins, platforms or "best" gold accounts. The list of registered DAX or RMOs can be linked as the SC's own page, not reproduced as a pick list.

## Open questions

1. **Kijang Emas price fetch.** ADR-0002 bans requests carrying user input. Is a request that carries none (today's price from BNM) allowed? Or should the figure be fetched at build time and shipped dated? Or leave gold to typed prices only?
2. **Unit prices below one sen.** Money is whole sen. A share price of RM0.035 or a crypto price per unit needs more precision. Store unit price as a decimal string or in milli-sen, and round only the product to sen?
3. **MHPI.** Show an index movement for property at all? It needs the official series, its base year and the person's state. NAPIC was not reachable.
4. **Liquid assets definition.** Which of the person's assets count as liquid? Adopt BNM FSR's definition once confirmed.
5. **Emergency fund.** AKPK's own current wording (3 to 6 months or 6 to 12) is unverified. Ask AKPK, or use only the FEN RM1,000 indicator.
6. **Dividend tax display.** The 2% tax above RM100,000.00 affects very few users. Mention in text only?
7. **REIT withholding.** If Budget 2027 restores a 10% rate, it is not law until the Finance Act passes. Show as information only.
8. **Other personal property.** Include an "Other things" line, or leave it out to keep net worth to things with a sale value?
9. **E-wallet protection.** PIDM says not protected; one issuer says the trust account is. Ask PIDM which wording is right.
10. **SC items left for a hand check (2026-12-12).** The May 2025 count (850) and the November 2026 edition of the Shariah-compliant list; anything InvestSmart says on net worth or emergency funds (`investsmartsc.my`); the December 2022 Technical Note on digital investment management. Bursa facts (CDS fee, settlement) also need a hand check, as bursamalaysia.com refused.

## Sources

All read or searched 2026-12-11.

* BNM, Kijang Emas Prices. https://www.bnm.gov.my/kijang-emas-prices (PS, cached; timed out)
* BNM, FAQs on the Kijang Emas Gold Bullion Coin. https://www.bnm.gov.my/-/faqs-on-the-kijang-emas-gold-bullion-coin (PS)
* BNM, Kijang Emas gold bullion coin launched (2001). https://www.bnm.gov.my/-/kijang-emas-gold-bullion-coin-launched (PS)
* BNM, Rates and statistics now available via Open API. https://www.bnm.gov.my/-/bnm-openapi ; portal FAQ https://apikijangportal.bnm.gov.my/faq (PS)
* BNM SAC 135th meeting (28 May 2013), gold and silver parameters. https://www.bnm.gov.my/-/sac-135th-meeting (PS)
* BNM SAC ruling on BNPL (2024). https://www.bnm.gov.my/-/sac-ruling-bnpl (PS)
* BNM, Statement on Bitcoin (2014). https://www.bnm.gov.my/-/statement-on-bitcoin ; Joint statement on regulation of digital assets (2018). https://www.bnm.gov.my/-/joint-statement-on-regulation-of-digital-assets-in-malaysia ; Joint response (2020). https://www.bnm.gov.my/-/bnm-and-sc-s-joint-response-on-policy-confusion-over-cryptocurrencies- (PS)
* BNM, Provision of advice on market value of motor vehicles. https://www.bnm.gov.my/-/provision-of-advice-on-market-value-of-motor-vehicles-by-insurers-and-takaful-operators (PS)
* BNM, FSR 2H 2025 ch. 1b (31 Mar 2026). https://www.bnm.gov.my/publications/fsr2025h2/ch1b (PS)
* BNM, Economic and Monetary Review 2025. https://www.bnm.gov.my/documents/20124/21185020/emr2025_en_book.pdf (PS)
* The Star, High household debt not a concern (26 May 2025). https://www.thestar.com.my/business/business-news/2025/05/26/high-household-debt-not-a-concern (S)
* PIDM, Should you trust digital banks with your savings? (06/02/2026). https://www.pidm.gov.my/finlit/protect-your-finances/should-you-trust-digital-banks-with-your-savings-here’s-how-pidm-keeps-your-money-safe (P)
* AKPK, Financial Education. https://www.akpk.org.my/financial-education (P)
* AKPK, Money Sense booklet (Scribd copy). https://www.scribd.com/doc/41523025/Money-Sense (S)
* Kosmo, AKPK on emergency funds. https://www.kosmo.com.my/?p=17348 ; Ipoh Echo (12 Apr 2020). https://www.ipohecho.com.my/2020/04/12/i-choose-to-manage/ (S)
* SC, List of Registered Digital Asset Exchanges (updated 20 Jul 2026). https://www.sc.com.my/regulation/guidelines/recognizedmarkets/list-of-registered-digital-asset-exchanges (P, checked 2026-12-12)
* SC, Revised Guidelines on Recognized Markets for DAX (20 May 2026). https://www.sc.com.my/resources/media/media-release/sc-issues-revised-guidelines-on-recognized-markets-for-digital-asset-exchange (P, checked 2026-12-12); The Star (20 May 2026) (S)
* SC, Guidelines on Recognized Markets, SC-GL/6-2015 (R14-2026), revised 20 May 2026, paras 13.31 (ECF limits) and 14.33 (P2P). Listed at https://www.sc.com.my/regulation/guidelines/recognizedmarkets ; PDF https://www.sc.com.my/api/documentms/download.ashx?id=9e4d86cb-889d-412d-94ec-a19b8ac5f7d7 (P, checked 2026-12-12)
* SC, List of Shariah-compliant Securities. https://www.sc.com.my/development/icm/icm-publications/list-of-shariah-compliant-securities (P for method, checked 2026-12-12; editions load by script and were not seen); The Star (30 May 2025) (S)
* SC, New release date for the Shariah-compliant list (29 Mar 2007). https://www.sc.com.my/resources/media/media-release/new-release-date-for-sc-list-of-shariah-compliant-securities ; updated list release (28 Nov 2019). https://www.sc.com.my/resources/media/media-release/sc-releases-updated-list-of-shariah-compliant-securities (P, checked 2026-12-12)
* SC, P2P framework release (13 Apr 2016). https://www.sc.com.my/resources/media/media-release/sc-introduces-regulatory-framework-to-facilitate-peer-to-peer-financing (P, checked 2026-12-12)
* SC BM, Pasaran Pendanaan Ramai cecah RM1 bilion. https://www.sc.com.my/bm/sumber/siaran-akhbar-dan-pengumuman/siaran-akhbar/pasaran-pendanaan-ramai-yang-dikawal-selia-di-malaysia-cecah-paras-rm1-bilion (P, checked 2026-12-12)
* SC, Digital Investment Management framework release (9 May 2017). https://www.sc.com.my/resources/media/media-release/sc-introduces-regulatory-framework-to-facilitate-digital-investment-management-services (P, checked 2026-12-12)
* SC, Guidance Note on Provision of Investment Advice, SC-GN/1-2020 (R2-2024). Listed at https://www.sc.com.my/regulation/guidance-notes-and-guiding-principles ; PDF https://www.sc.com.my/api/documentms/download.ashx?id=d22c8909-06e8-40bf-a8da-4fc31b4606c0 (P, checked 2026-12-12)
* SC, Investor Empowerment. https://www.sc.com.my/investor-empowerment (P, checked 2026-12-12; links out to InvestSmart, not opened)
* The Edge, SC SAC permits trading of digital assets (7 Jul 2020). https://theedgemalaysia.com/article/sc-shariah-advisory-council-permits-trading-digital-assets-says-chairman (S)
* LHDN, Guidelines on tax treatment of digital currency transactions (2nd ed., 5 Dec 2025). https://www.hasil.gov.my/wp-content/uploads/guidelines-tax-treatment-on-digital-currency-transaction.pdf (PS); EY alert (S)
* LHDN, RPGT rates. https://www.hasil.gov.my/en/ckht/kadar-cukai-keuntungan-harta-tanah/ (PS)
* KPMG, 2025 Budget: dividend tax on individual shareholders. https://assets.kpmg.com/content/dam/kpmg/my/pdf/kpmg-2025-budget-dividend-tax-on-individual-shareholders.pdf ; Wolters Kluwer (13 Dec 2024) (S)
* EY, HASiL practice note on REIT unit holders (2026). https://www.ey.com/en_my/technical/tax-alerts/hasil-issues-practice-notes-on-tax-treatment-for-unit-holders-of-reits ; KPMG TNF (May 2026) (S)
* Bloomberg Tax, foreign income exemption extended to 2036. https://news.bloombergtax.com/daily-tax-report-international/malaysia-gazettes-order-extending-income-tax-exemption-on-foreign-income (S)
* PwC, Capital gains tax. https://www.pwc.com/my/en/issues/capital-gains-tax.html (S)
* Bank PDS: Maybank MGIA https://www.maybank2u.com.my/WebBank/MGIA_PDS.pdf ; RHB https://www.rhbgroup.com/-/media/Assets/Corporate-Website/Document/Disclosure-Sheet/mca_gold_deposit.pdf ; Bank Muamalat Gold-i T&C https://www.muamalat.com.my/downloads/consumer-banking/TnC_Muamalat_Gold-i_Account.pdf (S)
* EdgeProp, 1Q2026 property market (JPPH). https://www.edgeprop.my/content/1916127/malaysias-property-market-stays-stable-1q2026-transactions-near-90000-units-worth-rm519b-says-jpph ; IQI (S)
* DOSM, Household Income and Basic Amenities 2024. https://www.dosm.gov.my/portal-main/release-archive/basic-amenities-survey-report-malaysia-2024 (PS)
* BNM, NS2.0 launch. https://www.bnm.gov.my/-/flmns2pr (PS)
* Earlier repo research: reports/Malaysia personal finance and advice line.md; zakat.md; commitment-types.md §7a; commitments-calculation.md.
