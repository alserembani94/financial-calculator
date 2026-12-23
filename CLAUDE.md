## Agent skills

### Issue tracker

Issues live in GitHub Issues, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Product rules

Each rule has its reason; use the reason to decide cases the rule doesn't name.

- Pass money as whole sen (integers) and format it only for display, with `formatRinggit`. Floating-point ringgit drift (0.1 + 0.2), and the calculator already works in sen.
- Petawang educates; it never advises. No "you should", no plans, no product names or rankings, no referral links (ADR-0001). Personalised advice can be licensed activity in Malaysia even when free.
- A benchmark must come from a named public body, with its source and date. Rules of thumb and lender practice can be mentioned but never shown as a signal.
- Data stays on the user's device: no analytics, no third-party requests carrying user input, fonts self-hosted (ADR-0002).
- Don't build Budget 2027 or any other change that isn't law yet into a calculation. Proposals can be shown as information, labelled as not law.
- Write components the React Compiler can compile; the build fails if it can't. Never mutate props or values you got from props, even through methods such as `push`; the compiler can't catch that one. `"use no memo"` is allowed only with a comment giving the reason.
- The owner's previous repository is reference only. Don't carry over its assumptions, flows or copy.
- In a new comment, give the reason and cite the issue (`#307`), never a review code such as `CR307-14`. Reviews aren't in the repository, so a reader can't look a code up (#502). Leave existing codes until their code changes.
- Voice and wording follow `docs/brand.md`.
- Tests follow `docs/testing.md`: each behaviour once, at the lowest level that can prove it, and behaviour in English only unless the language changes the code. The December 2026 audit found about 510 tests that only repeated others in Malay.
- Ship every new screen, and every new string, in English and Malay together, with the Malay written from the meaning (brand.md's Malay voice). Malay launched on every page at once (#114) so no page mixes the two languages, and one English-only screen would bring that back.
