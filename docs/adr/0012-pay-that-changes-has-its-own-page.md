# Pay that changes in the year has its own page, and never feeds the others

Salary shows one usual month and takes it as the same all year. Commitments, Your map, What you own, the Simulator and Tax relief all read that month. Real pay often changes: a raise in July, a new employer, months without pay, a bonus. The owner asked for a way to see that (#575).

**Pay changes** (`/pay-changes`) is a page of its own. It takes today's pay from Salary and keeps only what was different, for one calendar year, in a record of its own. It works the year out month by month, as LHDN's method for PCB does.

- **One rule says where pay goes:** if next January's payslip will still have it, it's on Salary. If not, it's on Pay changes. A raise that has happened is a new salary on Salary and an earlier salary here.
- **It never feeds another page.** Nothing entered here changes a figure anywhere else. The other pages answer "what does a usual month look like?", and a year with a bonus or two months without pay isn't a usual month.
- **It only reads.** Salary's details are read as every page reads them, and Tax relief's saved reliefs will be read for the year's refund. It writes only its own record, which Salary's "Clear saved details" clears too (ADR-0002).
- **It explains differences and stops there** (ADR-0001, ADR-0011). It shows what changed on the payslip and why. It doesn't work out what someone would need to earn, compare job offers, or say whether a move is a good one.

## Considered options

- Months on Salary itself: every person would meet a harder form for something most don't need, and every other page would have to decide which month to read.
- A month picker for the whole app: the pages that describe a usual month would show unusual ones, such as a debt service ratio for a bonus month.
- Several salaries saved side by side: this compares jobs, not a year, and PCB can't be worked out without knowing what came before.

## Consequences

- Tax relief's possible refund takes Salary's pay as the same all year, so it can differ from the refund here. Both pages have to say so.
- When Salary's salary is edited, this page can't tell a raise from a corrected typing mistake, so it asks (#585).
- A new kind of pay that changes goes here, not on Salary.
