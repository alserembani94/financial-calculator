# Commitments form and the take-home comparison (proposal)

Written 2026-12-10 for the owner to react to. **Proposal only: nothing here is decided or built.** It builds on three research notes and doesn't repeat them:

* [commitments.md](commitments.md): how each kind of loan works in Malaysia.
* [commitments-calculation.md](commitments-calculation.md): how commitments are counted against income (DSR, NDI, credit cards).
* [commitment-types.md](commitment-types.md): the picker (§7), the inputs per choice (§7b), how commitments fit with What you own (§7a), and the data model sketch (§8).

Mockups (phone and desktop in English, phone in Malay) are in the project files under `commitments-form/`: `phone-en.png` (page, picker, car loan form), `phone-ms.png`, `desktop-en.png`, `forms-en.png` (the form for each of the ten choices, details opened), and the throwaway `mock.html` they were drawn from. They use the app's tokens but aren't the design system's components.

The worked figures are the README's example: RM 5,000.00 gross, single, age 30, 2026 rules, take-home **RM 4,268.20**.

> Planning continues on the Wayfinder map [#189](https://github.com/alserembani94/financial-calculator/issues/189) (2026-12-10). Open questions in §6 moved to its tickets.

## 1. Where it lives

* A **Commitments** page at `/commitments` and `/ms/commitments`, in the header between Salary and Your map (as `docs/brand.md` lists the sections).
* It reads take-home from the saved Salary details. With no salary saved, it asks for the salary first, the way Your map does ("Your map starts from your salary").
* Your map gains two measures from it: DSR and NDI, each with its own signal. Salary gains one short card, like "What this adds up to by 60": "RM 1,154.83 a month goes to loans and credit. See your commitments."
* Everything stays in the browser (ADR-0002), saved with the Salary details under the same "Clear saved details".

## 2. The form

### 2.1 Two groups, ten choices

"Add a commitment" opens a picker (mockup 2) with the ten choices from [commitment-types §7](commitment-types.md#7-proposed-v1-set-and-other), in two groups whose headings say whether they count in DSR:

| Loans and credit (counted in DSR) | Other monthly payments (not in DSR) |
|---|---|
| House loan · Car or motorbike loan · Personal loan · Credit card · Buy now, pay later · PTPTN or study loan · Other loan | Rent · Insurance or takaful · Other regular payment |

The four most common by value come first. Each has a one-line example so nobody has to know the finance term. Islamic or conventional, and who lends, are fields inside the form, not separate choices.

`CONTEXT.md` defines **Commitment** as a regular repayment the user owes, so strictly only the first group are commitments. The page title "Your commitments" covers both groups as everyday language; whether the glossary should widen, or the second group keeps its own name, is open question Q1.

### 2.2 One form shape for every choice

Every choice uses the same two steps (mockup 3):

1. **One required number** that gives the monthly amount straight away: the instalment, or for a card the amount owed on the latest statement, or for BNPL the amount per payment and payments left, or for the other payments an amount and how often.
2. **"Add loan details (optional)"**, closed by default. The details unlock months left, the end month, the balance owed (for What you own later) and, for flat rates, the true yearly rate. If the person gives both, the amount they typed is the one used, and the form says so.

Plus an optional **name** ("Myvi"), only for the person. The form never asks for the lender.

The fields per choice are the table in [commitment-types §7b](commitment-types.md#7b-inputs-per-picker-choice-proposal-2026-12-07). Two rules worth showing in the form itself:

* **Car or motorbike loan:** "How is interest charged?" is an explicit choice, **defaulting to "On the balance"**, the current rule (owner, 2026-12-10). Old loans must stay enterable, so "Flat rate" is always there. If the agreement month is before June 2026 and "On the balance" is still chosen, a hint appears: "Loans signed before June 2026 were usually flat rate. Your agreement or Product Disclosure Sheet says which." The choice is never switched for the person. There's no separate Rule of 78 option: on a flat rate the instalment is the same, and the Rule of 78 only sets the early-settlement rebate, so it comes with "Flat rate". For Islamic contracts (AITAB) the rebate is ibra' instead ([commitments.md §4](commitments.md#4-hire-purchase-car-loans)).
* **Explaining the choice** (the owner asked for this, since the terms are technical). Each option carries one plain line, and a "What's the difference?" disclosure gives a worked example and links to an article:

  | | English | Malay |
  |---|---|---|
  | On the balance | Interest only on what you still owe, so it shrinks as you pay. The rule for new car loans since June 2026. | Faedah dikira hanya atas jumlah yang belum dibayar, jadi ia berkurang apabila anda membayar. Peraturan bagi pinjaman kereta baharu sejak Jun 2026. |
  | Flat rate | Interest worked out once on the full amount, for the whole loan. Most car loans signed before June 2026. | Faedah dikira sekali atas jumlah penuh, untuk seluruh tempoh pinjaman. Kebanyakan pinjaman kereta yang ditandatangani sebelum Jun 2026. |
  | What's the difference? | On RM 50,000.00 over 7 years, a 3.00% flat rate charges RM 10,500.00 of interest, which is about 5.57% a year on the balance. Paying off early: a flat-rate loan gives a rebate worked out by the Rule of 78, so you save less than on the balance. | Bagi RM 50,000.00 selama 7 tahun, kadar rata 3.00% mengenakan faedah RM 10,500.00, iaitu kira-kira 5.57% setahun atas baki. Jika dijelaskan awal, pinjaman kadar rata memberi rebat yang dikira dengan Peraturan 78, jadi jimatnya kurang berbanding pinjaman atas baki. |

  The example is BNM-style arithmetic (RM 50,000 × 3% × 7 = RM 10,500; the yearly rate on the balance solves the annuity formula). A short article, "How loan interest works" / "Cara faedah pinjaman dikira", in the Articles section would carry the longer explanation, from [commitments.md §4.3](commitments.md#43-calculation-the-old-method-agreements-before-1-june-2026-or-with-lenders-not-yet-switched). Malay wording is for the owner's review.
* **Personal loan:** the same Flat / On the balance choice, defaulting to "On the balance", with the same two explanation lines and a hint that new bank loans can't be flat from January 2027, while cooperatives and moneylenders aren't covered by that BNM rule ([commitments.md §5](commitments.md#5-personal-loans-and-personal-financing)).
* **Credit card:** one entry per card; counted as the minimum payment, 5% of the balance or RM 50.00, whichever is higher. The 5%-of-limit view some lenders are reported to use can sit behind a "How lenders may count this" disclosure, never as the main figure ([calc §7.2](commitments-calculation.md#72-worked-example-rm5000-gross-single-age-30)).

Saving a house or car loan later offers "Add this property (or vehicle) to What you own?" once that section exists. Not in the first release.

## 3. The comparison with take-home

Order on the page, top to bottom on phones, list left and results right on desktop (mockups 1 and 5):

### 3.1 Hero: what's left, with take-home split three ways

The hero is **what's left**, not take-home (revised 2026-12-10 after the owner asked). Take-home is the answer on Salary; repeating it here makes the page look like Salary again, while "how much of my pay is left after all this?" is the question people bring to Commitments and the one figure they can't easily work out themselves. A DSR hero was ruled out because a percentage at the top reads like a score.

* Label: "Left after commitments a month" / "Baki selepas komitmen sebulan".
* Figure: **RM 2,113.37**.
* Under it: "From RM 4,268.20 take-home, after RM 2,154.83 of commitments" / "Daripada gaji bersih RM 4,268.20, selepas komitmen RM 2,154.83".

Below, in the same teal card, one stacked bar and a three-line legend:

| | Monthly | Share of take-home |
|---|---:|---:|
| Loans and credit | RM 1,154.83 | 27.1% |
| Other monthly payments | RM 1,000.00 | 23.4% |
| **Left after these** | **RM 2,113.37** | **49.5%** |

It mirrors "Where your salary goes" on Salary, so the page reads as the next step from take-home. "Left after these" is plain arithmetic, not a measure, and has no signal. It isn't called NDI, which keeps BNM's meaning (take-home minus loans and credit only), so the RM 1,000 finding still applies ([commitment-types §7a](commitment-types.md#7a-how-commitments-fit-with-the-other-sections-structure-agreed-in-discussion-2026-12-07)). Saving and investing join this bar later, from What you own.

### 3.2 Two measures, each with its own signal

* **Debt service ratio (DSR)**, 27.06% = RM 1,154.83 ÷ RM 4,268.20. A 0–100% scale with BNM's 60% marker and PIDM's 30–40% shaded. Signal from BNM's marker: "Below BNM's 60% high-leverage marker" (or "Above …" on the concern side). Under it, PIDM's range in PIDM's words, per the owner's copy rule: "PIDM, Malaysia's deposit insurer, calls a DSR of 30% to 40% "advisable". It isn't a lending limit; lenders set their own." No signal comes from the PIDM band.
* **Net disposable income (NDI)**, RM 3,113.37 = take-home − loans and credit. Signal from BNM's analysis: "Above the RM 1,000 level in BNM's analysis". BNM's finding is about borrowers with NDI at or under RM 1,000 *and* DSR above 60%, so the copy for the concern side has to say both (open question Q4).

Each measure names its source and date. Neither is combined into a score (`docs/brand.md`).

### 3.3 The lists

"Loans and credit" and "Other monthly payments" as two cards, each line showing its name, a short fact (end month, "Minimum: 5% of RM 3,000.00", "4 payments left", "RM 1,200.00 a year, counted as RM 100.00 a month") and the monthly amount, with a total per group. Tapping a line edits it.

### 3.4 Editing and removing (added 2026-12-10)

* **Edit:** tapping a line opens the same form with its values filled in, ending with "Save changes" / "Simpan perubahan". The type is fixed; changing it means removing the line and adding a new one, because the fields differ.
* **Remove:** "Remove this commitment" / "Buang komitmen ini" at the bottom of the edit form, confirmed inline ("Remove Car or motorbike loan (Myvi)?" with Remove and Keep), not in a dialog or a timed undo toast, which is hard to catch with a screen reader or at 200% text.
* **Credit card balance:** the line shows when it was last updated ("Statement balance, updated 3 Dec").
* **Ended loans and BNPL plans:** once the end month passes, the line stays, marked "Ended Nov 2033", drops out of the totals and offers Remove. Nothing is deleted without the person doing it.
* **Clear saved details** clears commitments too; they're saved with the Salary details.
* **Prefilled links** never merge with the saved list; saving a link's commitments replaces the whole list (#181's rule for details).
* The owner kept "Net disposable income" as the card's label and the bar without an NDI marker (2026-12-10).

### 3.5 Where to learn more (owner: "that works", 2026-12-10)

The owner floated linking to reputable sources on managing commitments. The shape discussed:

* One "Where to learn more" card at the bottom of the page, shown to everyone, always. Not triggered by a concern signal, which would read as a verdict.
* Public bodies only: AKPK (free counselling, debt management programme), BNM eCCRIS (your own credit record), PIDM's financial-literacy pages, and BNM's consumer channels and FMOS for disputes. No lenders, no debt-consolidation services, no referral links (ADR-0001).
* Each line describes what the body offers ("AKPK, set up by Bank Negara Malaysia, offers free counselling on managing debt"), never "you should".
* Links carry nothing the person entered (ADR-0002). Malay pages link to each body's Malay page. URLs kept in one data file with a "checked on" date, like Salary's sources.
* 50:30:20 is left out: no Malaysian public body publishes it, so it can't be a benchmark (owner, 2026-12-10).

### 3.6 Telling people about CCRIS (option, 2026-12-10)

The owner asked about informing people about CCRIS. Proposed, light to deep, all from [commitments.md §11.2](commitments.md#112-ccris-and-credit-reports):

1. **A line where loans are listed** (empty page and under the picker): "Not sure what you owe? Your CCRIS report from Bank Negara Malaysia lists the loans banks have on record. It's free on eCCRIS. It may not show buy now, pay later, cooperative or family loans." / "Tidak pasti apa yang anda berhutang? Laporan CCRIS daripada Bank Negara Malaysia menyenaraikan pinjaman yang direkodkan oleh bank, dan boleh disemak secara percuma di eCCRIS. Ia mungkin tidak menunjukkan beli sekarang bayar kemudian, pinjaman koperasi atau pinjaman keluarga."
2. **eCCRIS in the "Where to learn more" card** (§3.5).
3. **An article, "What CCRIS is, and isn't"**, in both languages: BNM's record of loans and the last 12 months of repayments; not a blacklist (BNM gives no rating and blacklists no one); settled arrears show from that month but missed payments stay visible for 12 months; it lists loans the person has guaranteed; CTOS, Experian and others are separate private bureaus; checking is free.

**Awareness inside the section, not just links** (owner asked, 2026-12-10; mockup `ccris-en.png`):

* **A tag on each list line, by type:** "Shows in CCRIS" for house, car and personal loans, cards and PTPTN (reported since 2013); "May not show in CCRIS" for BNPL (bank plans are reported; others may report only to private bureaus); "Not in CCRIS" for family loans. Tapping a tag explains it in one line. Cooperative and moneylender loans need checking before they get a tag ([commitments-calculation.md](commitments-calculation.md) couldn't confirm their reporting).
* **A summary under the list:** "3 of your 4 loans and credit are the kind lenders see in your CCRIS report from Bank Negara Malaysia, with the last 12 months of repayments. Check it free on eCCRIS."
* **On the DSR card:** "Lenders usually work this out from the loans in your CCRIS report." (CIMB's own article says banks start from CCRIS; lender practice, worded as "usually".)
* **One question at the end of the list:** "Have you guaranteed a loan for someone else?" If yes: "A loan you guarantee shows in your CCRIS report too, though you don't pay it. It isn't counted here." Stored as yes or no only.
* Never anything that implies the state of the person's record ("your CCRIS is clean"): Petawang never sees it.

**On laptops and wider** (owner asked, 2026-12-10; mockup `ccris-desktop-en.png`): the tags stay on each list line, and the summary line and guarantor question move out of the list into the right column, under the DSR and NDI cards, as one card, "What lenders can see in CCRIS". It names the person's own entries, grouped by type: "Shows in CCRIS, with 12 months of repayments" (e.g. Car or motorbike loan, PTPTN, Credit card), "May not show" (BNPL, with why), and "Not part of CCRIS" (rent, insurance: they aren't loans). Its subtitle says "Petawang doesn't see your report" and links to eCCRIS. The grouping is by kind of loan, never a claim about what the person's report actually holds. Phones keep the summary line and tags from the list above, so the same facts reach both.

**"What is CCRIS?" explainer** (owner asked, 2026-12-10; mockup `ccris-explainer.png`): many readers won't know the term, so every place that first names CCRIS (the summary line on phones, the desktop card's title, each tag) links to one short explainer, opened in a sheet on phones and inline in the card on wider screens. Draft copy:

| English | Malay |
|---|---|
| What is CCRIS? | Apa itu CCRIS? |
| CCRIS (Central Credit Reference Information System) is Bank Negara Malaysia's record of the loans and credit people have with banks and some other lenders. For each one it keeps the amount, what's left to pay, and whether each of the last 12 monthly repayments was on time. | CCRIS (Sistem Maklumat Rujukan Kredit Pusat) ialah rekod Bank Negara Malaysia tentang pinjaman dan kredit yang diambil daripada bank dan beberapa pemberi pinjaman lain. Bagi setiap satu, rekod ini menyimpan jumlah pinjaman, baki yang belum dibayar, dan sama ada setiap bayaran bulanan dalam 12 bulan lepas dibuat tepat pada masanya. |
| It's a record, not a blacklist and not a score. It doesn't approve or turn down anyone: each lender makes its own decision. | Ia hanya rekod, bukan senarai hitam dan bukan skor. CCRIS tidak meluluskan atau menolak sesiapa. Setiap pemberi pinjaman membuat keputusan sendiri. |
| Lenders look at it when someone applies for a loan or a credit card. | Pemberi pinjaman menyemaknya apabila seseorang memohon pinjaman atau kad kredit. |
| Anyone can see their own report for free on eCCRIS, Bank Negara Malaysia's website. | Sesiapa sahaja boleh melihat laporan sendiri secara percuma di eCCRIS, laman web Bank Negara Malaysia. |
| A wrong entry is corrected by the lender that reported it. | Maklumat yang salah dibetulkan oleh pemberi pinjaman yang melaporkannya. |
| Petawang never sees your report. It only shows which kinds of loan usually appear there. | Petawang tidak pernah melihat laporan anda. Petawang hanya menunjukkan jenis pinjaman yang biasanya tersenarai di situ. |

Facts follow [commitments.md](commitments.md) (BNM's CCRIS pages, read from search extracts because the proxy blocks bnm.gov.my); check the BNM wording by hand before building. A longer education page on CCRIS, beside the EPF/SOCSO/EIS/PCB ones, could come later.

Not proposed: uploading or pasting a CCRIS report. It's sensitive personal data, and reading it for the person would drift into advice.

## 4. Prefilled links

The link format (#181) ignores unknown keys, so commitment keys can be added later without changing `v`. A shape that maps one-to-one onto the form, one repeated key per group, the required number first and the optional details after:

```
#v=1&gross=5000&age=30
 &loan=car:706.70:60        type : monthly : months left (optional)
 &loan=ptptn:178.13
 &card=3000:10000           balance : limit (optional)
 &bnpl=120:4                amount per payment : payments left
 &pay=rent:900              type : amount
 &pay=insurance:1200:y      type : amount : y = yearly (optional)
```

`loan` types: `house`, `car`, `personal`, `ptptn`, `other`. `pay` types: `rent`, `insurance`, `other`. Money is plain ringgit up to 2 decimals, as #130 decided. A link carries "months left" rather than tenure and start month, because that's what an AI can read off a statement. Lender and name never go in a link.

## 5. Malay

Malay copy is written from the meaning, not translated line by line (owner's rule). Proposed terms, for the owner's review:

| English | Malay |
|---|---|
| Your commitments | Komitmen anda |
| Left after commitments a month | Baki selepas komitmen sebulan |
| Loans and credit | Pinjaman dan kredit |
| Other monthly payments | Bayaran bulanan lain |
| Left after these | Baki selepas semua ini |
| Debt service ratio (DSR) | Nisbah khidmat hutang (DSR) |
| Net disposable income | Pendapatan boleh guna bersih |
| House loan · Car or motorbike loan · Personal loan | Pinjaman rumah · Pinjaman kereta atau motosikal · Pinjaman peribadi |
| Credit card · Buy now, pay later · PTPTN or study loan · Other loan | Kad kredit · Beli sekarang, bayar kemudian · PTPTN atau pinjaman pendidikan · Pinjaman lain |
| Rent · Insurance or takaful · Other regular payment | Sewa · Insurans atau takaful · Bayaran tetap lain |
| Add a commitment | Tambah komitmen |
| Below BNM's 60% high-leverage marker | Di bawah paras 60% yang BNM anggap berhutang tinggi |

PIDM's range in Malay must quote PIDM's own Malay page; the mockup's "adalah dinasihatkan" is a placeholder until it's checked.

## 6. Open questions for the owner

1. **The word "commitment".** Keep the glossary's debt-only meaning and call the page "Your commitments" anyway, widen the glossary to cover both groups, or give the second group its own term? ([commitment-types §9 Q2](commitment-types.md#9-open-questions-for-the-owner))
2. **Other monthly payments in the first release**, or loans and credit only?
3. **Where the comparison lives**: on the Commitments page only (as mocked), or also as a third block on Salary under "Where your salary goes"?
4. **NDI's concern side**: BNM's finding pairs NDI ≤ RM 1,000 with DSR > 60%. Signal NDI only when both hold, or show NDI with no signal of its own and mention the finding?
5. **Primary-source check** before any figure is coded (as in the research notes): BNM's FSR box, PIDM's English and Malay pages.
