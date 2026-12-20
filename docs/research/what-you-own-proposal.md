# What you own: how savings, investments and net worth fit with Salary and Commitments (proposal)

Written 2026-12-11 for the owner to react to. **Research and proposal only: nothing here is decided or built.** It builds on three research notes written the same day and doesn't repeat them:

* [savings-kwsp.md](savings-kwsp.md): EPF's accounts, every voluntary KWSP route (i-Simpan, i-Topup, i-Saraan, i-Saraan Plus, i-Suri), i-Invest, past emergency withdrawals, tax relief, and what a member can read off i-Akaun.
* [savings-instruments.md](savings-instruments.md): bank accounts and fixed deposits, BSN, ASNB, Tabung Haji, unit trusts, PRS, SSPN, sukuk, cash-value policies, cooperative shares.
* [savings-market-and-real-assets.md](savings-market-and-real-assets.md): shares, ETFs and REITs, gold, crypto, P2P and crowdfunding, property, vehicles, cash and e-wallets, plus how public bodies define net worth and which ratios they publish.

It also follows what was already agreed in [commitment-types §7a](commitment-types.md#7a-how-commitments-fit-with-the-other-sections-structure-agreed-in-discussion-2026-12-07): the section is **What you own** ("Harta anda"), assets live there and not in Commitments, and liabilities come from Commitments so nothing is entered twice.

> **Second round, 2026-12-12:** the 34 unconfirmed items were researched again ([savings-round2-kwsp.md](savings-round2-kwsp.md), [savings-round2-others.md](savings-round2-others.md)). What still needs the owner is in the project files' `what-you-own/hand-check.md`.
>
> **Source caveat.** On 2026-12-12 the SC, ASNB, PNB and PPA facts were checked on those bodies' own pages and corrected where needed (marked "Corrected 2026-12-12" in the notes). kwsp.gov.my and bursamalaysia.com refuse automated requests and lth.gov.my and bnm.gov.my timed out, so their facts still come from search-result snippets of their own pages, marked as such. Those need a check by hand before any figure goes into code (open question Q12).

## 1. The short answer

Petawang already answers two questions. This feature adds a third, and joins them up.

| Question | Kind of figure | Section | Status |
|---|---|---|---|
| What comes in each month? | Flow | Salary (take-home) | Live |
| What must go out each month? | Flow | Commitments (left after commitments) | Live |
| **What do I have, and what do I owe?** | **Stock (a balance at a date)** | **What you own (net worth)** | **This proposal** |
| Where is this heading? | Projection | Your map (EPF at 60) | Live, EPF only |

The name the owner was looking for is **net worth**: what you own minus what you owe. AKPK defines it exactly that way ("total assets minus total liabilities"), and it's the plain term a non-technical person has heard of. In Malay, **nilai bersih** (common usage; AKPK's own Malay wording wasn't seen, Q11). "Personal balance sheet" is the accountant's word for the same list and can appear in an explainer, not a heading. "Wealth" and "financial health" were avoided: the first sounds like a judgement of how rich someone is, and the second is a score, which ADR-0001 rules out.

**Do assets and liabilities belong in this module?** Assets, yes: entered here. Liabilities, no: they're shown here but entered in Commitments, from the "amount still owed" each loan already has (`owed` in `src/commitments/index.ts`). One fact, one place.

**Does EPF belong?** Yes, as its own group, because it's usually the largest thing a salaried Malaysian owns (EPF and deposits are 68% of household financial assets in BNM's FSR 2H 2025, via search snippet). It reuses the EPF balance Your map already asks for rather than asking twice (§4).

## 2. How the three views fit together

```
            MONTHLY FLOW                                     BALANCE AT A DATE
Take-home (Salary)                                What you own (this section)
 − Loans and credit (Commitments)  ─┐              − What you owe (from Commitments' "still owed")
 = NDI                               │ instalments  = Net worth
 − Other monthly payments            │ shrink the
 − Saving and investing (this section)│ balance owed ──────────────┐
 = Left to spend                     ┘                              │
                                                                    ▼
                                                  Your map: EPF at 60 today; later, other projections
```

* **Flows and stocks stay apart** (§7a). A monthly amount into ASB is a flow and joins the monthly waterfall. The ASB balance is a stock and joins net worth. The same entry can carry both.
* **The waterfall gains its last step.** §7a already reserved "Saving and investing" between "Other monthly payments" and "Left to spend". This section fills it from each entry's optional monthly amount. Statutory EPF isn't in it: it's already out of take-home.
* **Liabilities are a read-only list here**, each linking back to its commitment to edit. A commitment with no amount owed shows "Amount owed not given" and is left out of the total, with a count ("2 loans without an amount owed aren't counted"), never guessed. Working out the balance from rate, term and start month is possible (§7a) but adds inputs; it's a later step (Q5).
* **Linked assets and loans** follow §7a: a commitment can carry an `assetId`, so a house shows its estimated value next to what's owed on it ("equity" in plain words: "yours after the loan").
* **One calculation in one place.** Net worth is worked out once (a pure function, like `projection()`), and both this page and Your map read it.

## 3. Grouping: by access, not by product

People don't think "unit trust versus REIT"; they think "could I use this money if I needed it?". The research shows access is the property that really separates instruments (EPF's three accounts alone have three different access rules). So the page groups the total by **how soon you can use it**, and the picker groups by **what kind of thing it is**.

**Total, split three ways** (like Commitments' three-way take-home split):

| Group | English | Malay (draft) | Examples |
|---|---|---|---|
| Can use now | Available now | Boleh guna sekarang | Bank accounts, Akaun Fleksibel, ASNB fixed-price, Tabung Haji (above any hajj threshold), unit trusts, shares, gold, cash, e-wallets |
| For set purposes or after a wait | Set purposes or later | Untuk tujuan tertentu atau kemudian | Akaun Sejahtera, fixed deposits before maturity, PRS sub-account B, SSPN |
| Locked until an age | Locked until 55 or 60 | Terkunci hingga umur 55 atau 60 | Akaun Persaraan, Akaun Emas, PRS sub-account A, i-Invest units |
| Things you own | Property and things | Hartanah dan barang | House, land, vehicle, other things (own estimate) |

The groups describe access as fact, never as a suggestion to use it (ADR-0001: "Akaun Fleksibel can be withdrawn any time", never "you could withdraw"). Labels are drafts for brand.md's Malay voice and the owner's review.

## 4. EPF inside What you own

* **Ask per account, not a total.** Under 55: Akaun Persaraan, Akaun Sejahtera, Akaun Fleksibel. From 55: Akaun 55 and Akaun Emas. The Fleksibel share can't be worked out from salary history because of the one-time 2024 opening transfer ([savings-kwsp §2.2](savings-kwsp.md#22-the-one-time-opening-transfer-to-akaun-fleksibel-closed)), and each account has its own access rule.
* **One field, two uses.** Your map's "EPF retirement savings" (ADR-0007) is the Akaun Persaraan balance (or Akaun 55 + Akaun Emas from 55). It becomes the same stored value as the Persaraan line here. Entering it on either page fills the other.
* **Projection unchanged.** ADR-0007 still projects Persaraan only and still doesn't count Sejahtera or Fleksibel. Net worth counts all of them, because all of it belongs to the member; only access differs.
* **Voluntary routes as an optional monthly amount** with the route named (i-Simpan, i-Topup, i-Saraan, i-Saraan Plus, i-Suri). The government incentive for i-Saraan and i-Suri can be shown as information with its source and year (e.g. i-Saraan: 20% up to RM500.00 a year, via KWSP snippet). It doesn't go into the projection in the first release (Q7).
* **i-Invest** units are entered as their own line under "Locked", since they're bought with Akaun Persaraan money and go back to EPF.
* Conventional or Syariah already exists as an Option in Details and is reused.

## 5. The picker and the form

Same pattern as Commitments ([commitments-form-proposal §2](commitments-form-proposal.md#2-the-form)): "Add something you own" opens a grouped picker, each choice with a one-line example; each form has **one required value**, an **"as at" date** (default today), an optional **name** for the person only, and an optional **monthly amount** that feeds the waterfall.

| Picker group | Choices (draft, v1 in bold) | Required value |
|---|---|---|
| Cash and deposits | **Bank account**, **Fixed deposit**, Cash or e-wallet | Balance; FD: amount (rate and maturity optional) |
| EPF | **EPF** (one form, the accounts for the person's age) | Balance per account |
| Savings schemes and funds | **ASNB**, **Tabung Haji**, **Unit trust**, **PRS**, **SSPN** | Balance or value; units × price for variable-price funds |
| Market investments | **Shares, ETFs or REITs**, **Gold**, Crypto, Other investment | Value, or quantity × price the person types |
| Property and things | **Property**, **Vehicle**, Other thing | Own estimate; property: own share % |
| Owed to you | Money lent | Amount |

**Instruments only, never platforms** (owner, 2026-12-12). The picker lists kinds of instrument, never apps, brokers or fund houses, because naming a private platform can read as a suggestion. A person picks by what they hold: shares bought through a broker app go under "Shares, ETFs or REITs", a money market fund under "Unit trust", a robo-advisor portfolio under "Unit trust" or "Other investment". Only official schemes run by public bodies (EPF, ASNB, Tabung Haji, PRS, SSPN) are named, since they are the instrument.

Twelve v1 choices plus "Other" covers every instrument in the three notes. A cash-value insurance policy goes under "Other investment" with its surrender value; its premium stays in Commitments.

**No live prices.** Every value is typed by the person, so nothing about their holdings leaves the device (ADR-0002). The one public price that could help, BNM's daily Kijang Emas price, could be fetched at build time and shipped with its date as a hint, which sends no user input (Q3).

**Unit prices below one sen** (a RM0.035 penny share, a crypto unit) don't fit whole sen. Store a unit price with more precision and round only the product to sen (Q4).

## 6. What the page shows

Top to bottom on phones, list left and results right on desktop, as on Commitments:

1. **Hero: Net worth** / "Nilai bersih" (illustrative figures): "RM 182,450.00", with "What you own RM 247,450.00, minus what you owe RM 65,000.00 (as at the dates you gave)".
2. **The access split** (§3), one stacked bar and four legend lines.
3. **Your list**, grouped by picker group, each line with its "as at" date. An entry older than 12 months shows "Last updated March 2025" so stale values are visible (no pass mark).
4. **What you owe**, read-only, linking to Commitments.
5. **Measures** (§7).

**Without EPF, too?** Many people will be surprised that most of their net worth is EPF they can't touch. A second line "Without EPF: RM 32,450.00" answers that without a judgement. Whether it's shown by default is Q6.

**Negative net worth** is shown plainly as a negative amount with one factual line ("You owe more than you've listed as owned"), never as a warning colour on the person. It's common early in a house loan.

## 7. Measures and benchmarks

The rule: a signal needs a benchmark from a named public body with source and date. The research found very few personal ones.

| Measure | Person's figure | Public reference | Signal? |
|---|---|---|---|
| Net worth | Owned − owed | None | **No signal.** No public body publishes a personal net-worth benchmark. |
| Could you cover RM1,000 in an emergency? | "Available now" total ≥ RM1,000.00 | FEN National Strategy for Financial Literacy indicator: "% of Malaysians who find it difficult in getting emergency cash of RM1,000" (61% in 2024, BNM Annual Report 2024) | **No signal** (round 2): it counts how many people would struggle, not a balance a person should hold. A dated national fact only. Q8 |
| Months covered | "Available now" ÷ monthly spending (commitments + other payments) | None official. "3 to 6 months" is quoted in news as AKPK's, but an older AKPK booklet says 6 to 12 | **No signal.** Arithmetic only; the rule of thumb may be mentioned in text |
| Financial assets ÷ debt | Financial assets ÷ total owed | BNM FSR 2H 2025: Malaysian households 2.1 times | **Reference only**, labelled "Malaysian households overall", never pass or fail |
| Liquid financial assets ÷ debt | "Available now" financial assets ÷ total owed | BNM FSR 2H 2025, Table A.1: 131.3% at end-2025 (preliminary). BNM counts deposits, unit trusts, shares and insurance surrender values as liquid, not EPF (FSR 2H 2019 charts) | **Reference only**, as above. The FSR is now yearly; next about March 2027 |
| Saving and investing ÷ take-home | Monthly amounts ÷ take-home | None | **No signal** |
| EPF at 60 vs Basic Savings | Existing | KWSP RIA framework | Existing (Your map) |

**No allocation advice.** The access split and a "by kind" breakdown are arithmetic. Comparing the mix with a target, or labelling it ("too much in property"), is a recommendation about an asset class, which the SC's investment advice guidance note (revised 18 Jul 2024) counts as advice: a recommendation likely to make someone buy, sell or hold "a particular class, sector, or instrument" ([advice line](savings-market-and-real-assets.md#24-the-advice-line)). Declared rates (ASB, Tabung Haji hibah, SSPN) could be shown only on their own entry, with source and year, never side by side (Q9).

## 8. Where it touches what's live

* **Salary:** one short card, like Commitments' ("RM 1,200.00 a month goes to saving and investing. See what you own."). Later, voluntary EPF, PRS and SSPN reduce tax through reliefs (EPF RM4,000 within the RM7,000 slot, PRS RM3,000 to YA2030, SSPN RM8,000 to YA2027, all already in [pcb.md](pcb.md)). Feeding them into PCB is a separate feature, not this one (Q10).
* **Commitments:** gains "Add this property (or vehicle) to What you own?" after saving a house or car loan (§7a), and a "Saving and investing" line in its comparison once this section exists. Nothing about its hero changes.
* **Your map:** gains the net worth figure and the measures above as cards; the EPF projection reads the shared Persaraan value.
* **Prefilled links:** new keys later (for example `own=asnb:12000` and `epf=p:85000,s:17000,f:8000`), documented in llms.txt like `loan=`. Not in the first release.
* **Storage:** saved with the other details under the same "Clear saved details" (ADR-0002). Every value carries its "as at" date.

## 8a. Teaching what each instrument is, and where to check a platform

**Three layers, each from the research tables:**

1. **In the picker:** each choice has a one-line example, and a "What is this?" disclosure with the same five facts every time: what it is, who oversees it, whether it's protected, how its value changes, when the money can be used.
2. **Guides:** a third Guides group, "Savings and investments" / "Simpanan dan pelaburan" (Malay a draft), beside "Deductions" and "Loans and credit", with one short guide per instrument type (as `/ccris` and `/interest` are for loans). Each guide has the same headings, plus "What to enter in Petawang" and "Where to check".
3. **Articles** for changes over time (a new scheme, a rule change), under the articles audience rule.

**Check a platform: link to the regulator, never list firms ourselves** (owner, 2026-12-12: instruments only, no platform names). Copying the SC's lists into Petawang would turn them into a pick list and go out of date; linking to the body's own page is accurate on the day it's read. Pages checked 2026-12-12:

| What it checks | Page | Body |
|---|---|---|
| Is this person or company allowed to offer investments? | [Investment Checker, "Semak Sebelum Labur"](https://www.sc.com.my/investment-checker) | SC |
| Register of licence holders and registered persons | [Licensed and Registered Persons](https://www.sc.com.my/regulation/licensing/licensed-and-registered-persons) | SC |
| Unauthorised websites, products, companies and people | [Investor Alert List](https://www.sc.com.my/investor-alert-list) | SC |
| Rules and lists for crowdfunding, P2P, digital asset exchanges | [Recognized Markets](https://www.sc.com.my/regulation/guidelines/recognizedmarkets) | SC |
| Shares that are Shariah-compliant (twice a year) | [List of Shariah-compliant securities](https://www.sc.com.my/development/icm/icm-publications/list-of-shariah-compliant-securities) | SC |
| Companies not licensed or approved by BNM | [Financial Consumer Alert List](https://www.bnm.gov.my/financial-consumer-alert-list) | BNM |
| Licensed banks, insurers and others | [Directories](https://www.bnm.gov.my/list-of-regulatees) | BNM |
| PRS providers | [PRS Providers](https://www.ppa.my/prs-providers/) | PPA |
| Banks whose deposits are protected | PIDM's member list (exact page to confirm) | PIDM |

Each "Where to check" line names the body and links its page; it never says a platform is safe or good, and never names one.

## 8b. Projections for each item, voluntary EPF, and an EPF simulator (owner asked, 2026-12-12)

The owner asked for three things: a projection for each item, like Your map's EPF one; voluntary EPF contributions; and EPF simulations with the person's own retirement age, a yearly salary increase and their own target line. All three are possible. What limits them is where the rate comes from, because ADR-0003 allows projections only with a range, visible assumptions, today's money, and rates from published, dated history.

### Where a projection's rate can come from

| Item | Rate source | Projection |
|---|---|---|
| EPF (all accounts) | EPF's 10 declared dividends (already used) | **Yes**, low/median/high, as today |
| ASNB fixed-price, Tabung Haji, SSPN | Each body's own declared yearly payouts (PNB, LTH, PTPTN) | **Yes, if allowed** (Q16): same method as EPF. Needs 10 years of each record researched |
| Fixed deposit | The rate on the certificate, known to maturity | **To maturity only**, at the person's own rate. After that, unknown |
| Bank savings | BNM's published average rates (MHS Table 2.1) | Possible as a range from BNM's history; small effect, maybe not worth showing |
| Unit trusts, PRS, shares, ETFs, REITs, gold, crypto, robo portfolios | **No public body publishes an expected return** | **Only at a rate the person types**, labelled "your own figure", with a range around it and no signal (Q17). Petawang never suggests a rate. Crypto may be left out entirely |
| Property, vehicle | None (MHPI shows past movement by area, not a forecast; no depreciation table) | **No projection**. What's owed on the loan can be projected downward from Commitments, since that's arithmetic |

**Why not pick a return for unit trusts or shares ourselves?** Any number we choose, even an index's past return, would be Petawang saying what an asset class will earn. The SC's guidance counts an opinion likely to make someone buy or hold "a particular class" as advice, and ADR-0003 forbids rates tied to a product we chose. A rate the person types is their own assumption, shown back to them.

**Monthly amounts count.** Each item's optional monthly amount is added every year in the projection, like EPF contributions now.

### Voluntary EPF

* An optional monthly amount on the EPF entry, with the route (i-Topup through payroll, or i-Simpan paid yourself). Government-matched routes (i-Saraan, i-Suri) are for the self-employed and housewives, not Petawang's salaried user, so they're information only.
* Added to contributions in the projection. Whether it splits 75/15/10 like statutory money is **unconfirmed** (hand-check item 9); until confirmed, count 75% in Akaun Persaraan as statutory money does, and say so.
* The RM100,000.00 yearly voluntary limit is shown as a fact; the form doesn't block above it, since whether i-Topup counts is unconfirmed (item 7).
* What's paid in during the year feeds the tax relief page (Q15).

### EPF simulator: retirement age, salary increase, your own line

ADR-0007 already foresaw this: "A later section may let people try other ages and their own figures, but those figures are never benchmarks and get no signal." `docs/brand.md` keeps a header slot for a future **Simulator**. The recommendation is to build it there, not on Your map, so Your map keeps EPF's official assumptions and signals and the Simulator holds the person's own.

| Control | Range | What the rules say | Limitation |
|---|---|---|---|
| Retirement age | Open: above the person's age (owner, 2026-12-12) | Contributions stop when work stops. After 60 a Malaysian pays 0% and the employer 4% (to 75; epf.md). Akaun 55 can be withdrawn from 55, Akaun Emas from 60 | The projection assumes **no withdrawals** before the chosen age, and says so. EPF's benchmarks exist only at 60, so at other ages only the person's own line is shown |
| Salary increase a year | 0% to 10%, default 0% | None: ADR-0007 holds salary flat in today's money on purpose | It's a prediction about the person's career, so it's their own figure only. Entered as a yearly rise in ringgit, the working subtracts inflation (DOSM average) to keep today's money. With real growth the salary can now cross EPF thresholds (such as RM5,000.00), and today's rules apply to each year. A public reference (DOSM's median wage growth) could be shown next to the control as a dated fact, never as a default (Q19) |
| Your own line | Any amount, today's money | Not a benchmark; no signal colour | Shown as a dashed line with "Your line: RM X" and the age the middle scenario reaches it, or "not reached by 75". It never says what to change to reach it (Q20) |
| Dividend scenario | Low, median, high, as now | EPF's 10-year record | Optionally the person's own rate, labelled as theirs |

### Owner decisions, 2026-12-12

* **Rates are the person's own to set.** Every projected item takes a rate the person can type, so they can play with the numbers. Where a published history exists (EPF, and ASB, Tabung Haji and SSPN if Q16 allows), it gives the starting range; for items with no public rate (unit trusts, PRS, shares, REITs, gold) the field starts empty and Petawang never fills in or suggests a figure. Answers Q17.
* **Retirement age is open.** No 55 to 75 range: people outside the public sector may stop working much earlier. The only check is that it's above the age in the Salary details (whole years, so at least age + 1). A sensible upper limit for the field (say 100) only guards against typing errors.
  * The rules still apply inside the working: EPF contributions stop at the chosen age or at 75, whichever comes first, and after 60 a Malaysian pays 0% and the employer 4%.
  * Retiring before 55 doesn't unlock EPF. The projection shows the balance at that age plus one factual line: "EPF retirement savings can be withdrawn from 55 (Akaun 55) and 60 (Akaun Emas)." Dividends keep being credited until then; whether to project on to 55 and 60 for them is Q23.
* **EPF's benchmark shows only at retirement age 60.** Basic Savings, Adequate and Enhanced exist only at 60, so at any other age there's no indicator, until the person adds their own line.
* **One retirement age and one own line for everything that can be projected.** Set once, used by EPF and by every other item that supports a projection (with a rate), and by the combined total if Q21 allows it. Items with no projection (property, vehicles, crypto) simply don't show one.

### Compliance check of these decisions (2026-12-12)

| Rule | Holds? | Why |
|---|---|---|
| ADR-0001, education not advice | Yes | Instruments only, no platform names, no rate suggested where there's no public history, no goal-seeking, own line has no signal |
| ADR-0002, data on device | Yes | Every value and price is typed; nothing is fetched with user input |
| ADR-0003, projection guardrails | Yes, with one note | ADR-0003 allows "let the user set the rate". Assumptions shown, today's money shown, range where history exists. Its consequence ("investment projections beyond EPF need a fresh check against ADR-0001") is this check. Using ASB's, Tabung Haji's or SSPN's own record (Q16) needs a line added to ADR-0003 |
| ADR-0007, retirement at 60 | Yes, as it foresaw | Your map stays at 60 with EPF's benchmark. The open retirement age and own line belong to the later section ADR-0007 anticipated; a new ADR should record the Simulator's rules |
| Benchmarks only from a named public body | Yes | EPF's tiers show only at 60, where they're defined; the own line is never called a benchmark |
| Only gazetted law in calculations | Yes | Today's rules are held for every future year |

Still owed before launch, as for every projection: the Malaysian lawyer's check (Q22).

### The limits, stated once

1. **Rates only from published history or the person's own figure.** For most market investments there is no public rate, so projections there are the person's own what-if.
2. **No goal-seeking.** "To reach your line you need RM X a month" is close to a plan (CMSA "financial planning" is analysing someone's circumstances *and providing a plan*). The person moves the inputs and sees the result; Petawang never solves for what they should do (Q20).
3. **No withdrawals modelled.** Real EPF balances drop with Fleksibel, housing and age-50 withdrawals; the projection says it assumes none.
4. **Today's rules for every future year.** Rates, thresholds and Basic Savings are held at this year's figures, as ADR-0007 does.
5. **Nominal and today's money both shown**, ranges never one number, assumptions next to the result (ADR-0003).
6. **A combined "everything at 60" total** (the brief's "projected accumulated wealth") mixes official-history and own-figure items. If shown, each part's basis is labelled, and the own-figure parts can be switched off (Q21).
7. **Lawyer check** of the Simulator's own-line and salary-increase controls, with the guardrails in ADR-0003 (Q22).

## 9. Data model sketch (proposal, not code)

```ts
type Sen = number;            // whole sen
type YearMonthDay = string;   // "2026-12-11"

type AssetKind =
  | "bank" | "fixedDeposit" | "cash" | "epf" | "asnb" | "tabungHaji" | "unitTrust"
  | "prs" | "sspn" | "shares" | "gold" | "crypto" | "otherInvestment"
  | "property" | "vehicle" | "otherThing" | "moneyLent";

type Asset = {
  id: string;
  kind: AssetKind;
  name?: string;                    // the person's own label, never a product list
  value?: Sen;                      // the one required value, when entered as an amount
  quantity?: string;                // decimal string: units, grams, coins
  unitPrice?: string;               // decimal string, may be below one sen (Q4)
  ownShareBp?: number;              // property: 10000 = 100%
  asOf: YearMonthDay;
  monthly?: Sen;                    // feeds "Saving and investing"
  epf?: { persaraan?: Sen; sejahtera?: Sen; fleksibel?: Sen; akaun55?: Sen; emas?: Sen };
  fd?: { rateBp?: number; maturity?: YearMonthDay };
};
// Access group is derived from kind (and, for EPF, per account), never stored.
// Liabilities are read from commitments' `owed`; a commitment may carry `assetId`.
```

## 10. Open questions (for the Wayfinder map)

1. **Section shape.** A page at `/what-you-own` and `/ms/harta-anda` (header between Commitments and Your map), with net worth as its hero? Recommended. Alternative: net worth only on Your map, with this page as the list.
2. **First release scope.** The twelve bold choices in §5, or start smaller (bank, FD, EPF, ASNB, Tabung Haji, unit trust, property, vehicle, other)? Recommended: the twelve, since each uses the same form.
3. **Kijang Emas price at build time** as a dated hint, or typed prices only? Recommended: typed only at first.
4. **Unit price precision** below one sen: decimal strings rounded at the product. Recommended.
5. **Liabilities without an amount owed:** show the count and leave them out (recommended), or compute the balance from loan details?
6. **"Without EPF" line** shown by default, or behind a disclosure?
7. **Voluntary EPF and government incentives in the projection**, or information only at first? Recommended: information only.
8. **The FEN RM1,000 indicator.** Round 2 found its wording: the share of Malaysians who find it hard to get RM1,000 in an emergency. It's a national survey result, not a personal target, so the recommendation is now a dated national fact, never a signal. That leaves **no personal signal** in this section; is that acceptable?
9. **Declared rates** (ASB, hibah, SSPN dividend) on their own entry with source, or not at all? Recommended: own entry only, never compared.
10. **Tax reliefs into PCB** (voluntary EPF, PRS, SSPN): the owner has since decided tax reliefs get their own page (PR 273). See Q15 for what that page needs from this section.
11. **Malay names:** "nilai bersih", the access-group labels, and each body's own Malay names (savings-instruments.md lists them, several unconfirmed).
12. **Hand check of KWSP, Tabung Haji and BNM facts.** These sites couldn't be read automatically even once allowed. Highest-risk items: i-Saraan and i-Suri caps, the i-Simpan rename, i-Invest's 30% rule, the Akaun Fleksibel RM50.00 minimum, the Tabung Haji 2025 hibah, and BNM's liquid-assets ratio. ASB's FY2026 distribution wasn't announced as at 12 Dec 2026 (last year's came on 19 Dec).
14. **ASNB's Shariah wording.** ASNB never says "Shariah-compliant"; it says the fatwa councils rule its funds *harus* (permissible). Use that word with its source, or say nothing. Since 25 May 2026 Muslim holders can opt into Class B, paid after 2.57% zakat, so zakat on ASNB must not be counted twice.
13. **Lawyer check:** add "net worth display and access split" to the questions for the Malaysian lawyer in the advice-line report.
15. **Amount paid in this year, for the tax relief page.** The tax relief page (PR 273) wants to read SSPN, PRS and voluntary EPF from here. Reliefs are on what's paid in during the year (SSPN: net deposits, deposits less withdrawals), not on balances. Ask for "paid in so far this year" on those three entries (optional, with its own "as at" date), or work it out from the monthly amount × months so far, labelled as an estimate? Recommended: ask for it, and offer the estimate as a hint. The data model in §9 would gain `paidThisYear?: Sen` and, for SSPN, `withdrawnThisYear?: Sen`.
16. **Each scheme's own payout history for its projection.** ADR-0003 says "never tie a rate to a named investment product". Is ASB's own declared record (or Tabung Haji's, SSPN's) for an ASB balance the same as EPF's record for EPF, and so allowed? Recommended: yes, it's the scheme's own published history applied to that scheme only, never compared across schemes. Needs an ADR-0003 note.
17. **Market investments at the person's own rate:** offer it, with a range and no signal, or show no projection for them at all? Recommended: offer it, off by default. Crypto: none.
18. **Where projections live:** each entry shows its own range on What you own; the what-if controls live on a separate Simulator page (recommended), or both on Your map?
19. **DOSM wage growth** as a dated reference next to the salary-increase control, or nothing? Needs research on DOSM's Salaries and Wages Survey.
20. **No goal-seeking:** confirm Petawang never computes "you'd need RM X a month to reach your line".
21. **A combined total at retirement:** show it with each part's basis labelled, or keep projections per item only?
22. **Lawyer check** of own-line, own-rate and salary-increase controls under ADR-0003.
23. **Retiring before 55:** show only the balance at the chosen age (with the withdrawal-age line), or also the balance it grows to by 55 and 60 with dividends and no contributions? Recommended: also show 55 and 60, since that's when the money can be used. **Owner: yes (2026-12-12).**
