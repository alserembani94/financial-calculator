# Layout audit at the wider page width

Atif's question (2026-12-23): now that pages go up to 80rem, how should Salary and each tool be laid out so the figures use the width well and each concern is separate?

**Research only.** Nothing here is built. The mock-ups are the real pages' own cards moved about in a browser, in English, at 1440px and 1280px.

## Short answer

Widening the pages (#416) and splitting them in two (#417, #418) gave every page the same 50/50 frame, but only one column has enough to fill it. The other is mostly blank: 37% to 46% of the area under the two columns has nothing in it. The long column is still phone-shaped, with cards stacked in one 592px strip.

The fix isn't another width. It's a different layout for each page, following three rules:

1. **Two columns only where both have work to do.** Everything after that goes in full-width rows.
2. **Uneven columns.** The wider one goes to the part with the most to read (7/5, 5/7 or 4/8, not 6/6).
3. **One card, one concern.** Repeated items with the same facts become a table with column headings, not a stack of paragraphs.

In the mock-ups that makes the pages 21% to 43% shorter at 1440px.

## How it was measured

- Production build of `c554f40`, in Chromium, at 1280×800, 1440×900, 1920×1080 and 390×844, plus Malay at 1440×900.
- One made-up person: RM 8,500 a month, 34, married, one child; four loans and cards, three other payments, eight things owned, three reliefs typed in. The first-visit state of each page was looked at too, at 1440×900.
- *Blank* is the share of the two-column area no column's content reaches. A sticky column still counts as blank below its content, because a person sees a gap there at every scroll position.

| Page | Left column | Right column | Blank | Page now | Mock-up | Change |
|---|---|---|---|---|---|---|
| Salary | 3,823px | 301px | 46% | 4,228px | 2,894px | -32% |
| Commitments | 3,596px | 293px | 46% | 4,001px | 2,288px | -43% |
| Tax relief | 3,710px | 980px | 37% | 4,115px | 3,251px | -21% |
| What you own | 2,939px | 550px | 41% | 3,344px | 2,393px | -28% |
| Simulator | 804px | 3,448px | 38% | 4,025px | 2,507px | -38% |

The mock-ups leave out some small notes the real pages must keep (listed under each page), so built pages would be somewhat longer. Malay was measured on today's pages only (1% to 6% longer than English), not on the mock-ups. A longer Malay heading could change a table's column widths.

## What published guidance says

- **Column split.** Google gives equal panes at medium width only. At expanded width it says "give 70% of the space to the main content, 30% to the supporting content" ([Android, canonical layouts](https://developer.android.com/develop/ui/compose/layouts/adaptive/canonical-layouts)). GOV.UK recommends "either a 'two-thirds' or a 'two-thirds and one-third' layout" ([Layout](https://design-system.service.gov.uk/styles/layout/)). No source read recommends 50/50 for a wide page, and none forbids it.
- **Public calculators with a result beside the form.** The closest match to Salary is Moneysmart's income tax calculator, from the Australian Government. At 1440px its form takes about 43% and the result panel 57%, the panel holds the whole breakdown, and the disclaimers and assumptions fold away full width below ([page](https://moneysmart.gov.au/work-and-tax/income-tax-calculator), opened 23 December 2026). CFPB's college cost tool uses 70/30, and only one figure sticks, not the breakdown ([source](https://github.com/cfpb/consumerfinance.gov/blob/main/cfgov/unprocessed/apps/paying-for-college/css/college-costs/college-costs.scss)). CFPB's was read as source code, not seen running.
- **Tables.** Use a table "to let users compare information in rows and columns", with numbers right-aligned ([GOV.UK, Table](https://design-system.service.gov.uk/components/table/)). "Consider giving your data table the most width on the page" ([Carbon, Data table](https://carbondesignsystem.com/components/data-table/usage/)).
- **Fields.** "Present fields in a single column layout", and text fields "should be about the same size as the expected input" ([Nielsen Norman Group, 2016](https://www.nngroup.com/articles/web-form-design/)). "Keep your form blocks in a vertical pattern" ([USWDS, Form](https://designsystem.digital.gov/components/form/)). A field's length also hints at how much to write ([USWDS, Text input](https://designsystem.digital.gov/components/text-input/)). So the form gets the narrower column, and stays one column of fields.
- **Folding things away.** "Do not use the details component to hide information that the majority of your users will need" ([GOV.UK, Details](https://design-system.service.gov.uk/components/details/)). Method notes can fold; figures, signals, sources and caveats that change the answer can't.
- **Order.** Reading order should match what's seen ([WCAG 1.3.2](https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence.html), [2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html)). "Don't control element order with CSS" ([USWDS, Form](https://designsystem.digital.gov/components/form/)).

**Not found:** no source gives a maximum distance between a label and its value, or says when a result panel should stick. Those two calls below are our judgement. Baymard, Material 3's own site, MoneyHelper and KWSP's calculators weren't read, so nothing is claimed about them.

## Page by page

### Salary

**Concerns on the page:** your details; the answer (take-home, and where the rest goes); zakat; what the employer pays; other pages; method and sources.

**What's wrong**

- The answer is split. Take-home is at the top right, but "Where your salary goes", which explains it, starts at 975px, below the first screen. Change the salary and the deductions move out of sight.
- Below take-home the right column is blank for about 3,500px (#433).
- Seven unrelated cards follow in one strip, all with the same weight.

**Proposed**

| Row | Left | Right |
|---|---|---|
| 1 (5/7) | Your details, staying in view while it fits | Take-home, notes, Where your salary goes |
| 2 (6/6) | Zakat | What your employer pays |
| 3 (6/6) | Your commitments | What this adds up to by 60 |
| 4 (5/7) | How this is worked out | Sources |

This answers #433: the breakdown goes in the right column. It was ruled out because it's too tall to stick, but beside the form it doesn't need to: the short form sticks instead. The form is 833px, so it sticks from about a 900px-high window and scrolls with the page on shorter ones.

Rows 3 and 4 move "How this is worked out" after the two link cards, on phones too.

### Commitments

**Concerns:** what you pay; what's left; how that compares with public benchmarks (DSR, NDI); what lenders can see; where to get help.

**What's wrong**

- DSR and NDI are results of the list, but sit under it in the inputs' column, from 1,633px down. The result column beside the list is blank from 386px.
- "Add a commitment" is at 1,407px, below every line already added, and moves further down with each one.
- Each loan takes about 125px for one amount: its kind, end date and "Shows in CCRIS" each get a line. The CCRIS card below then lists the same loans again.

**Proposed**

| Row | Left | Right |
|---|---|---|
| Title | Title and intro | Add a commitment |
| 1 (7/5) | Loans and credit, Other monthly payments | Left after commitments, DSR, NDI |
| 2 (7/5) | What lenders can see in CCRIS | Where to learn more |

- DSR and NDI keep the figure, signal, scale and dated source in view. Only "How this is worked out" folds, as it already does on Tax relief.
- Put a loan's kind, end date and CCRIS tag on one line under its name (not in the mock-up). That should save roughly 40px a loan.
- The right column (about 1,180px here) is too tall to stick at 900px. It ends about level with the list, so it doesn't need to.
- **Must stay, though not in the mock-up:** the line linking to Tax relief.

### Tax relief

**Concerns:** which year; what counts (from Salary, Commitments, What you own, and typed in here); how the tax was already paid (Form TP1, zakat); the refund and limits; reference notes.

**What's wrong**

- "Add a relief", the main thing to do here, is at 2,935px: more than three screens down, under two questions about payroll.
- The four places reliefs come from are split up by those two questions.
- Each Commitments line stacks a name, sum, label and menu. Four lines take about 650px.
- The refund card has four paragraphs of notes. With Limits used it's 980px, too tall to stay in view at 1440×900, so the refund scrolls away while the person answers.

**Proposed**

| Row | Left | Right |
|---|---|---|
| Title (7/5) | Title and intro | Financial year |
| 1 (7/5) | **What counts for 2026:** Paid in 2026, From Commitments (table), From What you own, From Salary. **How your tax was paid:** Form TP1, zakat | Refund, Limits used |
| 2 (5/7) | Good to know | Sources |

- "Add a relief" comes up to about 740px.
- The refund card keeps "This is an estimate" and "You could still owe tax". Two notes, on payslip differences and on Salary's take-home, move to Good to know.
- Even so, the right column is about 940px here, so it still won't stick on a 900px window. Sticking the refund card alone, with Limits used scrolling, would keep the figure in view.
- **Must stay, though not in the mock-up:** "3 lines to check", "Change the figure for 2026", the life policy rider note, and the list of payments with no relief.

### What you own

**Concerns:** net worth now; when the money can be used; the list; what's owed; what it could be at 60; how it compares.

**What's wrong**

- Each row mixes two times: what it's worth now, and what it might be at 60, in up to six lines of small text. Six savings can't be compared without reading six paragraphs.
- The list is 1,486px for eight items, in half the page, beside blank space.
- Adding and editing happen in a dialog, so the fields are never beside the result. The reason for a form-and-result split doesn't apply here.

**Proposed**

| Row | Content |
|---|---|
| 1 (5/7) | Net worth; By when you can use it |
| 2 (full width) | What you own, as a table: name, as at, now, at 60 in today's money, Edit. Things get "Yours after the loan" in place of "at 60". "Add what you own" sits in the heading |
| 3 (6/6) | What you owe; Against your commitments |

- This is the page's phone order already (net worth first), so it could drop the code that moves the result by width.
- "Against your commitments" holds three concerns: months covered, households overall, and left after saving and investing. Splitting it in three would even out row 3. The mock-up doesn't show this.
- Below `lg` the table goes back to today's stacked rows.
- **Must stay, though not in the mock-up:** the latest dividend lines (such as ASB's 2026 distribution), the full "falls in today's money" sentence, and the line on retirement age and price rises. The first two can go in a row's own details.

### Simulator

**Concerns:** settings; the answer and its chart; which savings are counted; EPF's benchmarks; figures by age.

**What's wrong**

- The proportions are the wrong way round. Four short numbers get 592px, and so does the chart, whose labels then take about a third of its width.
- "Projection to 60" is one 1,320px card with four concerns in it: chart, how to read it, EPF's benchmarks, and the by-age table.
- The boxes that choose what's counted are inputs, but start at 1,947px, about two screens below the figure they change.
- "What's in it" is 1,863px for eight items. "Edit on What you own" appears eight times and "Try other numbers here" six.

**Proposed**

| Row | Left | Right |
|---|---|---|
| 1 (4/8) | Your settings, staying in view | The figure, the chart, What's in it (table: counted, now, at 60, try other numbers) |
| 2 (5/7) | EPF's benchmarks at 60 | By age |

- The boxes come up to about 1,200px, straight after the chart they change. One "Edit on What you own" link serves the table.
- The settings are taller in a narrow column. The two DOSM source notes need to fold for the card to fit a 900px window without a scroll bar of its own.
- The by-age table needs the 7/12 column. In a narrower one it was cut off, which would make #480 worse.

### Your map

Not part of the ask, and it uses the width best. One thing to look at: rows share a height, so at 1440px Net worth and Tax relief this year are 546px tall with about half of that blank, because the EPF tile beside them holds long assumptions. Shortening that tile's text would fix all three.

## Earlier decisions this changes

These were settled on 2026-12-20 and 21, before the pages could be seen with full data:

- Columns are 1:1 on every page (#408, layout B).
- The right column on Salary and Commitments holds the result only.
- Inputs come before the result from `lg` on every page. What you own would go back to result first.

Not changed: the 80rem width, the 1160px and 1360px steps, one sticky column at most, and phone layouts, apart from the order changes in decision 2.

## Decided (Atif, 2026-12-23)

All five suggestions were taken:

1. A layout for each page replaces the 50/50 frame. This replaces the 1:1 columns of #408.
2. The order changes on phones too, so every width has one reading order: Salary's method goes to the end, and Tax relief's entries come before the Form TP1 and zakat questions.
3. What you own and the Simulator's list are tables from `lg`.
4. "How this is worked out" folds on DSR and NDI. The signal and source stay in view.
5. Two of the refund card's notes move to Good to know. The estimate and "could still owe" lines stay on the card.

## Notes for the spec

Suggested order, each its own ticket:

1. A row layout in the design system beside `TwoColumnPage`, with the 5/7, 7/5, 4/8 and 6/6 splits.
2. Salary, which also closes #433.
3. Commitments.
4. The table pattern, on What you own, then the Simulator (with #480).
5. Tax relief, which moves the most.

New headings ("What counts for 2026", "How your tax was paid", "On your other pages") and the table headings need Malay written alongside. `e2e/two-column-pages.spec.ts` and `e2e/salary-columns.spec.ts` check today's columns and would change. So would the "Two columns" rule in `docs/brand.md`. `AmountTable` holds amounts in sen only, so the two lists need a table that also takes text, links, boxes and an amount range. Each page still needs checking at 320px, at 200% text and in Malay.
