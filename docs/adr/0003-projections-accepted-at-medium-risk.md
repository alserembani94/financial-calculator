# Projections are in scope, accepted as medium risk

The app will project values over time (for example, a user's accumulated EPF after a number of years), even though projections with assumed returns are the riskiest feature still on the education side: research rates them medium, because a chosen return can read as a promise or a recommendation. They're kept because a projection compared with a published benchmark is the core of an insight, and they stay acceptable only with these guardrails:

- **Scenarios, not one number.** Show a range (for example low, middle and high rates), or let the user set the rate. Never a single promised figure.
- **Every assumption visible.** Rates, inflation, years and contribution levels are stated next to the result.
- **Today's money.** Show results adjusted for inflation, as well as the nominal amount.
- **Published history, not product picks.** Rates come from public, dated history (for example EPF's own dividend record for EPF balances), labelled "past returns don't promise future ones". Never tie a rate to a named investment product.
- **Compare, don't advise.** A projection is set against a published benchmark in the same money terms ("EPF's Basic Savings for your age is RM Y in today's ringgit"), never turned into an instruction.

## Consequences

- Investment projections beyond EPF need the same guardrails and a fresh check against ADR-0001 before they're built.
- A Malaysian lawyer should confirm these guardrails before launch.

## Amendment, 2026-12-12: a scheme's own record, and the person's own rate

Decided on the Wayfinder ticket "Which rates may drive a projection?" (#278).

- **A public scheme's own published record counts as published history for that scheme.** ASNB's fixed-price funds (PNB's declared distribution plus bonus, without limited-unit special bonuses), Tabung Haji's profit distribution after zakat (2019 onward, when it replaced hibah), and SSPN's dividend each set the starting range for that entry only, as EPF's dividend record does for EPF. Bank savings use BNM's yearly average savings rates. These are schemes run or published by public bodies, not products Petawang picked, and their rates are never shown side by side or compared.
- **Low, median and high** of the last 10 declared years (Tabung Haji: the years since 2019), worked in today's money with DOSM's inflation average, future ringgit shown too.
- **The person's own rate** may replace any range with one line, labelled as theirs, with a way back to the published record. Where no public body publishes a record (unit trusts, PRS, shares, ETFs, REITs, gold, other investments), there's no projection until the person types a rate, and Petawang never suggests one.
- **Bounds are typing guards, not advice:** market items −50.00% to +50.00% a year; deposits and schemes 0.00% or more, with EPF Konvensional's 2.50% legal minimum shown as a fact when a lower rate is typed.
