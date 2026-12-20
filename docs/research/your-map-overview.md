# Your map as a one-screen overview: proposal and source check (#393)

Checked 2026-12-18. #393 proposes turning Your map into a one-screen, read-only bento overview of the person's own saved figures. An earlier research pass (a Claude Doc, "What Petawang should build next", 16 to 18 Dec 2026) ranked the tiles, proposed everyday labels and rated 36 legal and privacy items. This file traces each factual, legal and benchmark claim in that doc to the body that owns it. **Research only.** No code, data file or copy was changed.

**This is not legal advice.** It records what the primary texts say and where they could not be read. A Malaysian lawyer should look at the medium-risk items before anything relies on them.

Verdicts:

- **Verified**: read today in the primary source, at the place given.
- **Verified (repo)**: read first-hand in an earlier repo source check (cited), not re-read today because the host blocked this session.
- **Contradicted**: the primary source, or the product rules, say something different. What it says is given.
- **Unverified**: no primary source reached. The reason is given.

## Sources read today

All fetched 2026-12-18 with curl and read with `pdftotext -layout`. Page numbers are the printed page numbers.

| Short name | Source |
|---|---|
| CMSA | Capital Markets and Services Act 2007 (Act 671), online updated text as at 5 Feb 2024 (AGC). [lom.agc.gov.my](https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3252998_BI/Act%20671%20(Online%202026).pdf) |
| PDPA | Personal Data Protection Act 2010 (Act 709), Reprint as at 15 Sep 2026, Commissioner of Law Revision. [lom.agc.gov.my](https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3301061_BI/Act%20709%20(Reprint%202026).pdf) |
| A1727 | Personal Data Protection (Amendment) Act 2024. [lom.agc.gov.my](https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/2430673_BI/Act%20A1727.pdf) |
| FSA | Financial Services Act 2013 (Act 758), online updated text as at 2 Jan 2025. [lom.agc.gov.my](https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3252974_BI/ACT%20758%20%20AS%20AT%202025.pdf) |
| IFSA | Islamic Financial Services Act 2013 (Act 759), as enacted. [lom.agc.gov.my](https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/20130322_759_BI_Combined.pdf) |
| CCA | Consumer Credit Act 2025 (Act 873). [lom.agc.gov.my](https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3272203_BI/Act%20873%20-%20CONSUMER%20CREDIT%20ACT%202025.pdf) |
| Copyright Act | Copyright Act 1987 (Act 332), online updated text as at 1 Jul 2012. [lom.agc.gov.my](https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20332%20-%20Copyright%20Act%201987.pdf) |
| SC TN 1/2015 | SC, Technical Note No. 1/2015, Clarification on Scope of Financial Planner's Advice, 1 Apr 2015. [sc.com.my](https://www.sc.com.my/regulation/technical-notes-and-circulars/technical-note-no-12015-clarification-on-scope-of-financial-planners-advice) |
| SC GN | SC, Guidance Note on Provision of Investment Advice, SC-GN/1-2020 (R2-2024), revised 18 Jul 2024. [sc.com.my](https://www.sc.com.my/api/documentms/download.ashx?id=d22c8909-06e8-40bf-a8da-4fc31b4606c0) |
| SC finfluencers | SC media release, "SC Issues Guidance for Finfluencers", 18 Jul 2024. [sc.com.my](https://www.sc.com.my/resources/media/media-release/sc-issues-guidance-for-finfluencers) |
| SC Ad GL | SC, Guidelines on Advertising for Capital Market Products and Related Services, SC-GL/ADV-2020 (R1-2025), revised 27 Mar 2025. [sc.com.my](https://www.sc.com.my/api/documentms/download.ashx?id=eed9034a-03f2-4df3-8b9c-64261bcba687) |
| PIDM DSR | PIDM, "What is debt service ratio?" [pidm.gov.my](https://www.pidm.gov.my/finlit/manage-your-financial-commitments/what-is-debt-service-ratio) |
| PIDM savings | PIDM, savings report summary (no date shown on the page). [pidm.gov.my](https://www.pidm.gov.my/general/info-corner/savings-report-summary) |

Hosts:

- **Opened:** lom.agc.gov.my, www.sc.com.my, www.pidm.gov.my, www.akpk.org.my. LOM's search returns its results AES-encrypted, with the key in the search page itself. They were decrypted the way the page's own script does in a browser, only to find each Act's PDF address. The PDFs are plain public downloads.
- **Blocked, 403 Cloudflare challenge** (not worked around): www.bnm.gov.my (pages and PDFs) and www.kwsp.gov.my.
- **Not on this session's allowlist:** pdp.gov.my, dosm.gov.my, data.gov.my, mof.gov.my, cimb.com.my, the live Petawang site, and news sites.
- **Not needed:** www.hasil.gov.my. Tax relief was checked on 2026-12-12 in [tax-relief-lhdn-check.md](tax-relief-lhdn-check.md).

## Short answer

- **The main legal line holds, now read in the Act.** CMSA Schedule 2 Part 2 para 6 defines financial planning as "analyzing the financial circumstances of another person and providing a plan to meet that other person's financial needs and objectives … whether or not a fee is charged". The licence duty in s.58(1) covers anyone who "carr[ies] on a business" in it. The penalty is up to RM10 million, 10 years, or both (s.58(4)). No Schedule 3 exemption fits Petawang.
- **The two PDPA points from law-firm summaries are still unverified, and the Act doesn't contain them.** s.12B says to notify the Commissioner "as soon as practicable" and the people affected "without unnecessary delay", in the manner the Commissioner determines. s.12A says every data controller "shall appoint" a data protection officer, with no threshold in the Act. The 72 hours, the 7 days and the 10,000-person threshold can only come from the Commissioner's guidelines on pdp.gov.my, which this session can't open. ADR-0002 states both as fact.
- **Three contradictions:**
  - The DSR bands (below 40%, 40 to 60%, 60 to 70%, above 70%) come from CIMB, a bank. That is lender practice, which the product rules forbid as a signal or band.
  - The doc says the 60% DSR line is "Petawang's own benchmark". It isn't: it is BNM's published high-DSR line (FSR 1H 2024 box), which Commitments already cites. It is not a lending cap, though.
  - The SC finfluencer release doesn't "require finfluencers to disclose benefits". That duty is in SC Ad GL para 8.06, and GN para 3.4 expects disclosure of licence status and interests.
- **The EPF-for-your-age table can't be shown as a benchmark yet.** The doc's 2026 by-age figures match `data/epf-basic-savings-by-age.json` exactly. That file's 2026 to 2030 by-age table comes from a fund manager's FAQ (secondary), and kwsp.gov.my is still 403. Only RM270,000 at 60 for 2026 has been read first-hand (KWSP's release via Wayback, 2026-11-05).
- **A new point the doc missed.** The Consumer Credit Act 2025 makes "debt counselling and management" a registered credit service business. Its definition starts with "providing advice in respect of any matters relating to a credit agreement" (Sch 3 para 2(d)(i)). That bears on the doc's "Can I take this loan?" tile and on its next build, a debt payoff planner.

## The proposal in brief

From the earlier doc. Its tile ranking rests on 201 coded public posts (35% raise "nothing left after commitments") and on surveys. Neither is checked here beyond the public-body figures below.

| Rank | Tile (English) | Doc's Malay label | Size | Shows |
|---|---|---|---|---|
| 1 | Left each month | Baki lepas komitmen | Large 2x2 | Left after commitments in RM, a bar of where the money goes (family included), the DSR band |
| 2 | Safety buffer / How long your savings last | Simpanan kecemasan | Medium 2x1 | Months of commitments that cash savings cover |
| 3 | Can I take this loan? | Peluang lulus loan (doc's legal section says rename) | Medium 2x1 | Extra instalment before DSR reaches 60%, what's left after it, a CCRIS note |
| 4 | EPF for your age | Simpanan KWSP ikut umur | Medium 2x1 | Akaun Persaraan against KWSP's 2026 Basic Savings for that age; EPF at 60 as about RM X a month |
| 5 | What you owe | Jumlah hutang | Small | Total owed, biggest loan, last end date |
| 6 | Net worth | Harta bersih | Small | What you own less what you owe, with and without EPF |
| 7 | Tax relief | n/a | Small | Relief used this year, categories unused |
| n/a | About you | n/a | Header line | Age, family status, year of the figures |

DSR band label: "Debt against pay" / *Hutang ikut gaji*. Credit note: "Credit record" / *Rekod CCRIS*. Behind a tap: PCB, SOCSO, EIS, employer cost, zakat, low and high dividend scenarios. Other parts of the proposal: a "hide amounts" switch, and a Share image that shows bands only. It also plans a card sort with 5 to 8 people before build, testing the order and the names.

## Claim-by-claim source check

### Law and regulator guidance

| # | Claim in the doc | Verdict | Source and what it says |
|---|---|---|---|
| 1 | Financial planning = analysing someone's circumstances and giving a plan, "whether or not a fee is charged" | **Verified** | CMSA Sch 2 Pt 2 para 6, p.560: "analyzing the financial circumstances of another person and providing a plan to meet that other person's financial needs and objectives, including any investment plan in securities, whether or not a fee is charged in relation thereto". The doc read this only as the SC quotes it; the Act text is the same. |
| 2 | Financial planning is a licensed (regulated) activity | **Verified** | CMSA Sch 2 Pt 1 item 6, p.558; s.58(1), p.125: no person shall "carry on a business in any regulated activity or hold himself out as carrying on such business" without a Capital Markets Services Licence. The "carrying on a business" condition is in s.58, not in the definition, which is why the doc's open question about a free one-person tool matters. |
| 3 | Up to RM10 million, up to 10 years, or both | **Verified** | CMSA s.58(4), p.125 to 126. The SC finfluencer release (18 Jul 2024) gives the same. |
| 4 | Schedule 3 (who is exempt) | **Verified** | CMSA Sch 3, p.561 to 562. It lists trust companies, lawyers and accountants for whom financial planning is "solely incidental" to practice, valuers, and newspaper proprietors and information services (paras 5 and 6) only for *investment advice*, only where sold "for value", and only with no commission. None fits a free web tool doing financial planning. |
| 5 | "The SC says a disclaimer alone doesn't remove the need for a licence" | **Verified**, for investment advice | SC GN para 2.2, p.2: "Having a disclaimer that states that you are not providing an investment advice, in itself, does not relieve you from the requirement of holding a licence." The SC says this about investment advice. TN 1/2015 doesn't say it about financial planning, though the logic carries over. |
| 6 | TN 1/2015 has "since [been] folded into the Licensing Handbook" | **Unverified** | The TN page (1 Apr 2015) is still live and doesn't say this. The Licensing Handbook wasn't read. |
| 7 | A recommendation likely to make someone buy, sell or hold is a sign of advice; expected benefits (referral, affiliate) count toward "carrying on a business" | **Verified** | SC GN para 2.2 (inducement; pay-for-advice; "expectation of benefits or gratification"), para 3.7 ("referral rewards"), para 3.9 ("affiliate marketing"). |
| 8 | Sharing facts or educating isn't likely to need a licence | **Verified** | SC GN para 3.7: "talking or sharing factual information about an investment product or towards educating the followers (as opposed to advising) would not likely require a licence". |
| 9 | The SC "requires finfluencers to disclose benefits" (finfluencer guidance, 18 Jul 2024) | **Contradicted** | The release says promotion "with expectation of commissions or other rewards will require a licence". It doesn't mention disclosure. Disclosure is in SC Ad GL para 8.06 (row 10) and SC GN para 3.4 (commentators should disclose "whether or not you are licensed" and "any interest"). The high-risk rating for referral links still stands on GN 2.2, 3.7 and 3.9. |
| 10 | SC Ad GL para 8.06 | **Verified** | SC Ad GL para 8.06, p.10: "A voluntary advertiser and any third-party provider engaged by an advertiser, must disclose in the advertisement any direct or indirect benefits they may receive or have received in relation to the advertisement." |
| 11 | Analysing insurance needs or recommending a policy is financial advisory business, which needs BNM approval | **Verified** | FSA s.2, p.31: "financial advisory business" includes "(a) analyzing the financial planning needs of a person relating to an insurance product; (b) recommending an appropriate insurance product". The prohibition is s.8(1)(b), with approval under s.11 (the doc cites only s.2 and s.11). Penalty s.8(3): up to 10 years or RM50 million, or both. |
| 12 | The same for takaful under the IFSA | **Verified** | IFSA s.2: "Islamic financial advisory business" includes "(a) analyzing the financial planning needs of a person relating to a takaful product; (b) recommending an appropriate takaful product". The 2013 text as enacted; later amendments not read. |
| 13 | "Processing" means collecting, recording, holding or storing | **Verified** | PDPA s.4, p.15: "collecting, recording, holding or storing the personal data or carrying out any operation or set of operations on the personal data", including retrieval, use and disclosure by transmission. |
| 14 | On a plain reading, figures kept only in the browser mean Petawang processes none of them | **Unverified** | This is an interpretation. The Act doesn't address code that runs on the user's device, and no Commissioner guidance was reachable (pdp.gov.my not on the allowlist). ADR-0002 already says a lawyer should confirm it. |
| 15 | The Act applies to commercial transactions; whether a free tool is one is open | **Verified** (text); question open | PDPA s.2(1): applies to processing "in respect of commercial transactions". s.4: "any transaction of a commercial nature, whether contractual or not, which includes any matters relating to the supply or exchange of goods or services …". The Act doesn't say whether a free service counts. |
| 16 | The notice must be in Malay and English | **Verified** | PDPA s.7(3), p.20: "in the national and English languages". |
| 17 | Breaking the principles: up to RM1 million, up to 3 years, or both | **Verified** | PDPA s.5(2), p.18. Raised by A1727 s.4, in force 1 Apr 2025 (reprint's note, p.2). |
| 18 | Breach notice to the Commissioner within 72 hours, and to users within 7 days after that | **Unverified** | The Act sets no hours. PDPA s.12B(1): "as soon as practicable, notify the Commissioner in the manner and form as determined by the Commissioner". s.12B(2): the people affected, where significant harm is likely, "without unnecessary delay". s.12B(3): failing (1) carries up to RM250,000, 2 years, or both. In force 1 Jun 2025 (A1727 s.6). The 72 h and 7 days would be in the Commissioner's breach notification guideline, on pdp.gov.my, which isn't reachable. Secondary only (CMS, Chambers). |
| 19 | A data protection officer once you hold financial data on more than 10,000 people | **Unverified** | PDPA s.12A(1): "A data controller shall appoint one or more data protection officers". No threshold in the Act. Any 10,000 threshold would be in the Commissioner's DPO guideline (pdp.gov.my, not reachable). Don't read the threshold as "no DPO needed below it" until the guideline is read. |
| 20 | Data portability | **Verified** | PDPA s.43A, inserted by A1727 s.9, in force 1 Jun 2025. |
| 21 | Transfer rules if servers are abroad | **Verified** | PDPA s.129(2) to (3). Old (1) deleted by A1727 s.12. Transfer is allowed to a place with substantially similar law or adequate protection, or with consent and other listed grounds. |
| 22 | About you shown only on the device is low risk (PDPA s.45(1)) | **Verified** (text); interpretive | PDPA s.45(1) exempts "personal data processed by an individual only for the purposes of that individual's personal, family or household affairs". That is the user's own exemption. It doesn't make Petawang exempt; the stronger reason is row 14. |
| 23 | Commencement of the 2024 amendments (P.U.(B) 522/2024) | **Verified** | Reprint's note (p.2): A1727 in force 1 Jan 2025 (ss.7, 11, 13, 14), 1 Apr 2025 (ss.2 to 5, 8, 10, 12) and 1 Jun 2025 (ss.6, 9). P.U.(B) 522/2024, dated 24 Dec 2024, is listed on LOM as "Appointment of date of coming into operation". |
| 24 | Debt counselling and management is a registered activity under the Consumer Credit Act 2025 | **Verified** | CCA Sch 3 para 1(d), para 2(d): "providing advice in respect of any matters relating to a credit agreement; and … negotiating a debt resolution plan". Sch 4 para 3(c): registered by the Commission. Scope note: limb (i) is broad, so a debt payoff planner or a "room to borrow" figure must stay arithmetic on the person's own figures, never advice about their loans. |
| 25 | In force from 1 June 2026 (MOF release, 2 Mar 2026) | **Unverified** | mof.gov.my isn't on the allowlist. The CCA's commencement order wasn't found in this pass. |
| 26 | Rates fixed by law are outside copyright | **Verified** | Copyright Act s.3, "work" excludes "official texts of the Government or statutory bodies of a legislative or regulatory nature". KWSP's Basic Savings is policy, not law, so this doesn't cover it (the doc says the same). |
| 27 | KWSP's terms reserve all rights and bar impersonation (s.6) | **Unverified** | kwsp.gov.my 403. |
| 28 | DOSM and Open Data Terms of Use 1.0; data.gov.my CC BY 4.0 | **Unverified** | dosm.gov.my and data.gov.my aren't on the allowlist. |

### Benchmarks and DSR, NDI

| # | Claim in the doc | Verdict | Source and what it says |
|---|---|---|---|
| 29 | CCRIS is only one of many things banks look at; eCCRIS is free | **Verified (repo)** | [commitments-source-check.md](commitments-source-check.md) rows 11 to 12 (BNM CCRIS page and eCCRIS FAQ, read 2026-12-10): "only one of the many sources used to assess financing applications"; "does not blacklist any borrower". bnm.gov.my 403 today. |
| 30 | BNM tells banks to use a "prudent" DSR and sets no cap | **Unverified** | The doc's source, BNM's "Measures to promote responsible financing practices", is 403 today. No repo check quotes it. |
| 31 | "The 60% is Petawang's own benchmark" | **Contradicted** | BNM's Financial Stability Review 1H 2024 box "Looking Beyond DSR" calls borrowers with DSR above 60% "high-DSR borrowers", "up to 5.5 times more likely to default" (commitments-source-check.md row 1, read 2026-12-10). `src/commitments/sources.ts` uses it as `BENCHMARKS.dsrHigh`. It is an analytical line, not a lending cap. PIDM DSR (read today) also says "Banks generally, will accept a DSR below 60%", but that is lender practice, not a signal. |
| 32 | DSR and NDI are worked on take-home (net income) | **Verified** | PIDM DSR (today): "The DSR is calculated using your net income … after statutory deductions for EPF, SOCSO and taxes (PCB)". BNM FSR 1H 2024 box (repo row 3): net income is "gross income minus tax and other statutory deductions"; NDI is net income less total monthly loan repayments. |
| 33 | BNM's own definition of DSR and NDI in a Responsible Lending (Responsible Financing) policy document | **Unverified** | bnm.gov.my 403. No such policy document is cited anywhere in the repo; Petawang's definitions rest on the FSR box (row 32). |
| 34 | DSR bands: below 40% excellent, 40 to 60% good, 60 to 70% warning, above 70% critical (CIMB, 2026); used for the share card's DSR band | **Contradicted** (as a benchmark) | CIMB is a commercial bank. CLAUDE.md: "Rules of thumb and lender practice can be mentioned but never shown as a signal". A band labelled on a tile or card is a signal in all but name. The doc's own note under the bands (a percentage of a public figure gives the amount away) doesn't fix the source. The bands Petawang can cite are BNM's 60% line and PIDM's 30% to 40% "advisable" (row 35). cimb.com.my isn't on the allowlist, so the CIMB text itself wasn't read. |
| 35 | PIDM: 30% to 40% "advisable" | **Verified** | PIDM DSR (today): "It is advisable to maintain your DSR between 30 to 40% range at all times." English only (repo row 4). |
| 36 | 61% can't raise RM1,000 in an emergency (BNM survey 2024) | **Verified (repo)** | [what-you-own-source-check.md](what-you-own-source-check.md) row 28, BNM Annual Report 2024 box 4 (read 2026-12-12): "61% reporting difficulty to secure RM1,000 in emergency cash (2021: 47%)". BNM's words are "difficulty to secure", softer than "can't raise". Credit BNM's survey, not Bernama. |
| 37 | Safety buffer: 3 to 6 months (implied by the share card's bands) | **Verified (repo)**, weak | AKPK, "Planning to Buy a Car?" (28 Feb 2022) mentions "3-6 months of emergency savings" in passing (what-you-own-source-check.md row 29). The page still loads today (200). Not a stated AKPK guideline. |
| 38 | Safety buffer bands: under 1, 1 to 3, 3 to 6, 6+ months | **Unverified** | No public body gives these cut-offs. Only "3 to 6" has a weak AKPK mention (row 37). As neutral privacy coarsening they're fine. Labelled as good or bad, they'd break the benchmark rule. |
| 39 | Basic Savings at 60 is RM270,000 in 2026, from 1 January 2026, rising RM30,000 a year to RM390,000 in 2030 | **Verified (repo)** | `data/epf-basic-savings-at-60.json`: KWSP release of 12 Dec 2024 as revised, read first-hand via Wayback captures, checked 2026-11-05. kwsp.gov.my 403 today. |
| 40 | KWSP's 2026 by-age table: 20 RM1,500; 25 RM11,000; 30 RM26,300; 35 RM47,000; 40 RM74,000; 45 RM108,000; 50 RM150,000; 55 RM203,000; 60 RM270,000 (KWSP i-Invest page) | **Unverified** | kwsp.gov.my 403. Every figure matches `data/epf-basic-savings-by-age.json` "2026to2030", whose source is "Hong Leong Asset Management FAQ … (secondary)", with ages 56 to 60 from another secondary site. The repo says that file is "used for nothing here" and isn't the benchmark. Until the i-Invest table is read first-hand, it can't be shown as KWSP's benchmark. |
| 41 | KWSP hasn't published the 2027 by-age table | **Unverified** | kwsp.gov.my 403. |
| 42 | 39.5% of active members reached Basic Savings for their age at end-2025, "measured against the 2030 levels" | **Unverified** | kwsp.gov.my 403 (doc cites KWSP's 2025 dividend release). Secondary: Malay Mail, 28 Feb 2026. "Measured against the 2030 levels" is unusual and needs reading in KWSP's own words. |
| 43 | Some news sites quote RM390,000, but that applies from 2030 | **Verified (repo)** | `data/epf-basic-savings-at-60.json` `basicNote`: "RM390,000 is the 2030 end point … not the figure in force before 2030". |

### Context figures behind the ranking (not shown in the app)

| # | Claim in the doc | Verdict | Source and what it says |
|---|---|---|---|
| 44 | Defaults and pre-commitment help people save (PIDM) | **Verified** | PIDM savings (today): "Smart defaults are an effective policy tool to increase savings"; "pre-commitment to saving in the future". No publication date on the page. |
| 45 | Over 100,000 people sought AKPK's help, January to August 2026, up 15% | **Unverified** | AKPK's media room (opened today) shows no such release. The nearest is a Bernama item of 14 Apr 2025 (100,000 DMP cases in two years), a different figure. Secondary only (The Star, 27 Oct 2026). |
| 46 | Households spend 74.5% of disposable income (DOSM) | **Unverified** | dosm.gov.my isn't on the allowlist. Secondary only (Malay Mail opinion, 29 Sep 2026). |
| 47 | Survey and press figures: RinggitPlus RMFLS 2025, Vodus 2025, NerdWallet, US Fed SHED, Mastercard and GXBank, The Star on bankruptcies and BNPL | **Unverified** | Not Malaysian public bodies, or the owning body (Insolvency Department) isn't on the allowlist. They're fine as background for ranking tiles. None may appear in the app as a benchmark. |

## Where the repo already defines these

| Topic | Repo says | Doc says | Note |
|---|---|---|---|
| DSR line | `src/commitments/sources.ts` `BENCHMARKS.dsrHigh` = 60%, BNM FSR 1H 2024; CONTEXT.md "Signal": "Above BNM's 60% high-DSR line" | "60% is Petawang's own benchmark"; bands from CIMB | Row 31 and row 34. Keep BNM's line, and drop the CIMB bands. |
| NDI | `BENCHMARKS.ndiLow` RM1,000, only paired with DSR > 60%; CONTEXT.md separates *Left after commitments* (all commitments) from NDI (loans and credit only) | Share-card table lists "NDI, what's left (RM)" as one thing | Conflates two measures CONTEXT.md keeps apart. The tile is *Left after commitments*, not NDI. |
| PIDM 30% to 40% | `BENCHMARKS.pidmAdvisable`: a shaded band, "never as a signal" (owner decision 2026-12-07) | Not used | Available for a DSR scale with its source. |
| Basic Savings | `data/epf-basic-savings-at-60.json` is the benchmark; by-age file is secondary and unused; CONTEXT.md: measured in Akaun Persaraan up to 55 | Shows a by-age table as KWSP's | Row 40. |
| Net worth | CONTEXT.md: "carries no signal"; Malay *nilai bersih* | Small tile; Malay *Harta bersih* | Size and no signal agree. The Malay term differs. |
| Left after commitments | CONTEXT.md: Malay *baki selepas komitmen*; avoid *pendapatan boleh guna* | *Baki lepas komitmen*; card sort also tests *Pendapatan boleh guna* | Glossary term differs by one word, and the doc tests a term the glossary bars. |
| What you owe | CONTEXT.md: Malay *jumlah yang anda berhutang*; avoid *hutang* as the word for a commitment | *Jumlah hutang*, *Hutang ikut gaji* | Differs from the glossary. A glossary change is the owner's call. |
| EPF retirement savings | CONTEXT.md: *simpanan persaraan KWSP*; avoid *baki KWSP* | *Simpanan KWSP ikut umur* | Close. The glossary term is more exact. |
| Your map | CONTEXT.md: the overview; "never combines them into an overall rating"; avoid "dashboard", "summary" | "Bento overview", one tile per measure | Agrees, as long as no tile or share card sums the bands into a verdict. |
| Data on device | ADR-0002 states "breach reporting within 72 hours, a data protection officer once financial data covers more than 10,000 users" | Same, from law-firm summaries | Rows 18 and 19: the Act has neither. ADR-0002's wording rests on the same unverified guidelines. |
| MCP server | ADR-0010 already guarantees no storage, no logs, POST only, `no-store` | Medium: "keep no request logs … say in llms.txt what the server receives" | Most of the fix is decided. The live llms.txt wording wasn't checked (site not on the allowlist). |
| Privacy notice | `PRIVACY_LINE` in `src/seo/brand.ts`: "What you enter stays on this device. Petawang doesn't send it anywhere." | "No privacy notice page" | A one-line promise, not a PDPA s.7 notice. The doc's point stands if the Act applies at all. |
| Analytics | No analytics script found in `src/` | "Couldn't see whether the live site loads analytics" | Repo has none; the live site wasn't opened. |
| Prefilled links | `src/prefill/link.ts` reads figures from the address hash | "/go/ links put figures after the #" | Agrees. |

## Legal and privacy items (36)

Risk ratings are the earlier doc's, unchanged: 17 low, 7 medium, 12 high. "Status" adds this check's verdict on the item's source, with the claim row from the tables above.

### Your map tiles

| # | Item | Risk | Doc's source | Status |
|---|---|---|---|---|
| L1 | Left each month, with the family line | Low | CMSA financial planning definition | Verified (row 1) |
| L2 | Safety buffer (months your cash covers) | Low | FSA 2013 s.2 | Verified (row 11). Its bands are separate (rows 37, 38) |
| L3 | Can I take this loan? | **Medium** | SC TN 1/2015; BNM responsible financing | TN Verified (row 1). BNM page Unverified (row 30). "60% is Petawang's own" Contradicted (row 31). CCA Sch 3 advice on credit agreements adds weight (row 24) |
| L4 | EPF for your age (balance against Basic Savings) | Low | KWSP | Unverified: by-age table secondary only (row 40). Low risk holds only once KWSP's table is read |
| L5 | EPF at 60 with dividend scenarios | Low | SC GN para 2.1 | Verified (row 7). EPF isn't a security, so GN 2.1 isn't triggered |
| L6 | What you owe | Low | None needed | n/a |
| L7 | Net worth | Low | None needed | n/a; CONTEXT.md: no signal |
| L8 | Tax relief used | Low | LHDN | Verified (repo): [tax-relief-lhdn-check.md](tax-relief-lhdn-check.md), 2026-12-12 |
| L9 | "Worth checking" nudge | **Medium** | SC GN paras 2.2 and 3.7; FSA s.2 | Verified (rows 7, 8, 11) |
| L10 | Credit record note pointing to eCCRIS | Low | BNM CCRIS page | Verified (repo) (row 29) |
| L11 | About you header | Low | PDPA s.45(1) | Verified text, interpretive (row 22) |

### Not planned for Your map (high risk)

| # | Item | Risk | Doc's source | Status |
|---|---|---|---|---|
| L12 | Plans or steps to reach a target | High | CMSA Sch 2, as quoted in SC TN 1/2015 | Verified in the Act itself (rows 1, 2) |
| L13 | Naming, ranking or linking funds, shares, PRS or ASB | High | SC GN, revised 18 Jul 2024 | Verified (row 7) |
| L14 | Suggesting insurance or takaful, or an amount of cover | High | FSA ss.2 and 11 | Verified (rows 11, 12). Prohibition is FSA s.8(1)(b) |
| L15 | Suggesting a loan, bank, BNPL plan or refinancing, or how to restructure debts | High | CCA 2025; MOF 2 Mar 2026 | Act Verified (row 24). In-force date Unverified (row 25) |
| L16 | A chance of loan approval (*Peluang lulus loan*) | High | BNM CCRIS page | Verified (repo) (row 29). Rename the label either way |
| L17 | Referral, affiliate links or paid placement near tiles | High | SC finfluencer guidance; SC Ad GL para 8.06 | GN Verified (row 7). Ad GL 8.06 Verified (row 10). Release "disclose" Contradicted (row 9) |
| L18 | KWSP, LHDN, PERKESO or DOSM logos, or implied endorsement | High | KWSP T&C; DOSM Terms of Use | Unverified (rows 27, 28) |

### The share card

| # | Item | Risk | Doc's source | Status |
|---|---|---|---|---|
| L19 | DSR band | Low | PDPA ss.4 and 45(1) | PDPA text Verified (rows 13, 22). **But the band edges are CIMB's: Contradicted as a benchmark (row 34).** Use BNM's 60% line, or no band labels |
| L20 | Safety buffer band | Low | PDPA ss.4 and 45(1) | PDPA Verified. Band edges Unverified (row 38) |
| L21 | Retirement band against Basic Savings, no age | Low | Doc's leak rules | Petawang's own reasoning. The at-60 figure is Verified (repo) (row 39). The by-age figures are Unverified (row 40) |
| L22 | Assets bar rounded to 10% | Low | Doc's leak rules | Petawang's own reasoning; no outside source needed |
| L23 | RM amounts, exact percentages, age, family figures, net worth, loan room on the card | High | Doc's leak rules | Petawang's own reasoning |
| L24 | A link, alt text, file name or metadata that carries figures | High | Petawang llms.txt | Repo agrees: figures sit in the address hash (`src/prefill/link.ts`). Live llms.txt not opened |
| L25 | Making or storing the card on a server | High | PDPA s.4 | Verified (row 13) |

### Data handling

| # | Item | Risk | Doc's source | Status |
|---|---|---|---|---|
| L26 | Figures kept only in the browser, as now | Low | PDPA s.4 | Definition Verified (row 13). The reading that this means no processing is Unverified (row 14) |
| L27 | Prefilled /go/ links with figures after the # | Low | Petawang llms.txt | Repo agrees (`src/prefill/link.ts`) |
| L28 | MCP server receiving salary, age and marital status | **Medium** | salary_breakdown call and llms.txt, 18 Dec 2026 | ADR-0010 already bars storage and logs. llms.txt wording not checked. PDPA applicability Unverified (rows 14, 15) |
| L29 | Hosting logs with IP addresses | **Medium** | Chambers guide (secondary) | Unverified: the Act doesn't say whether an IP address alone is personal data. No Commissioner guidance reachable |
| L30 | No privacy notice page | **Medium** | PDPA s.7(3) | Verified (row 16). The repo has a one-line privacy promise only |
| L31 | Page-view analytics with no figures | **Medium** | Chambers; DLA Piper (both secondary) | Unverified. No analytics in the repo |
| L32 | Analytics, error reports or logs that carry entered figures | High | PDPA ss.4 and 7 | Verified (rows 13, 16) |
| L33 | Accounts, cloud sync or saved profiles on a server | High | PDPA ss.5 to 12B, 43A and 129 | Sections Verified (rows 17, 19 to 21). 72 h and 7 days Unverified (row 18). DPO threshold Unverified (row 19) |

### Using public figures

| # | Item | Risk | Doc's source | Status |
|---|---|---|---|---|
| L34 | EPF, SOCSO, EIS and PCB rates, and rules.json under CC BY 4.0 | Low | Copyright Act s.3 (as amended by A775) | Verified (row 26) |
| L35 | DOSM, OpenDOSM and data.gov.my figures | Low | DOSM Terms of Use; data.gov.my FAQ | Unverified (row 28) |
| L36 | KWSP's Basic Savings table and dividend history | **Medium** | KWSP Terms and Conditions s.6 | Unverified (row 27) |

## Open questions for Atif

The seven medium-risk items:

1. **L3, Can I take this loan?** The tile turns BNM's 60% analytical line into a figure for how much more someone could borrow. That is the closest tile to a plan (CMSA), and, under CCA Sch 3, close to "advice in respect of any matters relating to a credit agreement". Keep it, rename it for the figure (for example "Room before BNM's 60% line"), or leave it out? A lawyer's view is worth having before build.
2. **L9, "Worth checking" nudge.** Safe while it only lists unused relief categories and limits. Agree that it never names a product (PRS, SSPN, insurance)?
3. **L28, MCP server.** ADR-0010 settles storage and logs. Is llms.txt's "stays on your device" line still accurate for the MCP path? Check the live file by hand.
4. **L29, hosting logs with IP addresses.** Does the Worker or zone keep any request logs with IPs? Do you want them mentioned in a notice?
5. **L30, privacy notice.** Add a short bilingual notice that meets s.7 (what's processed, why, how to reach you), or rely on there being no processing?
6. **L31, page-view analytics.** None in the repo today. Confirm the live site loads none (Cloudflare Web Analytics included).
7. **L36, KWSP figures.** Ask KWSP for a written OK, or show figures with credit and date only, kept out of the CC BY rules.json?

Contradicted (decide or fix):

8. **DSR bands (row 34, L19).** Drop the CIMB 40/60/70 bands from the tile and share card. Use BNM's 60% line (and PIDM's 30% to 40% as a shaded, unsigned band) as Commitments does.
9. **"Petawang's own 60%" (row 31).** Correct the doc's L3 note: 60% is BNM's published high-DSR line, not a cap and not Petawang's.
10. **Finfluencer disclosure (row 9).** Cite SC Ad GL 8.06 and GN 3.4 for disclosure, not the release.

Unverified (needs a hand check, mostly on blocked hosts):

11. **PDPA 72 h / 7 days and the DPO threshold (rows 18, 19).** Read the Commissioner's breach-notification and DPO guidelines on pdp.gov.my by hand. Then correct ADR-0002's sentence if they differ. The Act alone puts a DPO duty on every data controller.
12. **KWSP 2026 Basic Savings by age (row 40).** Open KWSP's i-Invest page by hand and record the table, with the date read, before EPF for your age ships. Also check whether 2027 is out (row 41) and how KWSP measured the 39.5% (row 42).
13. **BNM responsible financing page and any BNM policy document defining DSR and NDI (rows 30, 33).** bnm.gov.my was 403 today. Earlier checks reached it.
14. **Consumer Credit Act commencement (row 25).** Find the commencement order. This decides whether the debt payoff planner the doc suggests next needs a legal look first.
15. **Is a free one-person tool "carrying on a business" (CMSA s.58) or in "commercial transactions" (PDPA s.2)?** No primary source answers either. This is a lawyer's question.
16. **KWSP and DOSM terms, data.gov.my licence (rows 27, 28).** Hosts blocked or not allowed.
17. **Safety buffer bands (row 38).** Accept them as neutral privacy bands with no good or bad wording, or show months only?
18. **Malay labels.** The doc's labels differ from CONTEXT.md (*baki selepas komitmen*, *nilai bersih*, *jumlah yang anda berhutang*, *simpanan persaraan KWSP*). Should the card sort test the glossary terms, or change the glossary?

## Counts

47 claim rows (row 47 groups the commercial surveys and press):

- **Verified:** 28. Read today: 23 (rows 1 to 5, 7, 8, 10 to 13, 15 to 17, 20 to 24, 26, 32, 35, 44). From earlier repo checks, not re-read because BNM and KWSP blocked this session: 5 (rows 29, 36, 37, 39, 43).
- **Contradicted:** 3 (rows 9, 31, 34).
- **Unverified:** 16 (rows 6, 14, 18, 19, 25, 27, 28, 30, 33, 38, 40, 41, 42, 45, 46, 47).
