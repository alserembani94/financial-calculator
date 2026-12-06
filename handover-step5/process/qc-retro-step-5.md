# Quality check retro: step 5

Step 5 is the security headers and hosting on Cloudflare Pages (issue #18). Written by the process facilitator on 6 December 2026, for the owner to review.

**Sources:** the step 5 brief, triage and known-findings table; the three reports (code review, security and QA), with their re-checks, mutation tables and process feedback; the developer's account. Product was skipped, because nothing visible changes. The release manager is still running; its feedback goes in the placeholder below.

## Summary

The process worked, and the role split caught a blocker the suite couldn't see.

In round 1, security recommended Trusted Types (SEC5-2). Its evidence was 31 of 32 tests passing under the new directives, then 55 of 55 under Pages emulation in round 2. QA's golden-path walk in round 2 then found that Trusted Types took the whole Salary screen down when Children was stepped. React Aria's announcer clears itself with `innerHTML = ''`, and no test steps that field (QA5-4). Trusted Types was dropped. A stepper test now holds the case: it fails with Trusted Types put back. The ADR records a way to revisit it.

How the rounds went:
- **Code review:** four rounds (2de5a51, 4d40e20, 675c1ac, d7290ab), each satisfied or satisfied if fixed with low findings after round 1.
- **Security:** three rounds, satisfied at 675c1ac.
- **QA:** three rounds: satisfied, then not satisfied (QA5-4), then satisfied at 675c1ac.
- **The CI round:** the owner answered DEV-5-1 by asking for CI that only checks. That added code review rounds 5 and 6, security rounds 4 and 5, and QA round 4, all satisfied on 859ab8e, with Actions green. 55d5a29 is docs-only after that. See "The CI round" below.
- **The final rounds:** the hosting moved from Pages to Workers after research. Code review rounds 7 and 8, security rounds 6 and 7, and QA rounds 5 and 6 followed. See "The final rounds" below.

Each re-check named only its delta, so the later rounds were small. Code review's round 4 was one test file.

Step 4's rules all held:
- a should-fail mutation per check, confirmed to change its target;
- a positive control per "never happens" check;
- only the reviewer sets "fixed";
- re-check requests open with "src changed / design system changed";
- the first delta waits for every round 1 report;
- QA owns full runs.

The mutation rule earned its place again. Code review's `guard-only` showed the "no devtools" check couldn't see the DEV guard (CR5-2). `keys-noop` showed the new stepper test didn't check four of its five keys (CR5-9). Reading the code wouldn't have shown either.

The lesson of this step is about policies. "The suite passes" proves only that what the suite exercises still works. A tightening, such as a new CSP directive, blocks whatever path the suite doesn't walk. It needs a list of what it would block and a walk that operates every control, before it counts as fixed.

Tokens, from the developer, before the CI round: code review about 140k, security about 170k and QA about 215k, about 525k in all. Release reported about 95k. Step 4 used about 535k with product in it. QA's share rose with the extra walks; security's with Pages emulation and three rounds.

## What worked: keep

- **QA's golden-path walk under the enforced policy.** It ran 8 combinations: two widths, light and dark, and motion on and off. It had its own violation, page-error and offsite-request listeners, and a positive control for each check. It found QA5-4, which 55 passing tests, a sink search and an emulation run had all missed. Security named it "the role split working as intended".
- **Mutations confirmed to change their target, kept and re-run each round.** Code review re-ran its `cr/mut` copies in minutes per round. Security made its copies with `mk.sh`, run per commit. Every finding came with a mutation that stayed green when it should have failed:
  - CR5-1: a violation on a test's last step was missed;
  - CR5-2: the DEV guard;
  - SEC5-3: a header test that checked the file against itself;
  - SEC5-9: a second `/*` rule;
  - QA5-1: blocked storage;
  - CR5-8: a folder name;
  - CR5-9: the stepper keys.
- **A should-fail mutation on a new test.** CR5-9 came from mutating the test written to fix QA5-4. A fix's own test gets the same rule as any other check.
- **`wrangler pages dev` as a local stand-in for Pages.** Security served `dist/` through it. It showed things `vite preview` can't:
  - a `/assets/` miss served `index.html` with a one-year immutable cache (SEC5-4);
  - two rules joining `Referrer-Policy` into `no-referrer, unsafe-url` (SEC5-3);
  - the SPA fallback and the `/index.html` 308.

  The live edge is still DEV-5-4's `curl -I` at the first deploy.
- **QA's Pages-like cache server.** It tested the stale `preferences.js` case, with a `max-age=3600` control that ran the stale file. The suite can't see caching, because `vite preview` adds `no-cache` to everything (QA5-2).
- **Re-check requests that name only the delta, with the finding IDs and the mutations to re-run.** All three roles said it made re-checks mechanical.
- **Column ownership in the known-findings table.** Reviewers set "fixed", and the developer used "fix ready". No row said "fixed" before it was checked. Where a row went from "fix ready" to "fixed", it kept the note on what was fixed, which helped the next reader.
- **Waiting for every round 1 report before the first delta.** The developer said it helped. One delta answered all three roles in round 1.
- **Skipping product when nothing visible changes.** Nothing was missed. QA covered "every route works", and release confirms there's no visible change.

## What didn't work: fix

1. **A tightening was judged safe because the suite passed.** SEC5-2's evidence was the suite under Trusted Types, plus a sink search of `dist/`. The search listed React's internals but missed React Aria's announcer (`innerHTML = ''`), and no test steps Children. Security named its own error: "the suite passes" isn't evidence that a policy is safe to tighten. **Change:** a recommendation to tighten a policy (CSP directives, Permissions-Policy, sandboxing) comes with a **sink inventory**. That's every place in the built bundle the new rule would block, with its caller, and how to reach that caller in the app. The fix counts only once QA's every-control walk passes under it. See proposal 1.
2. **The golden path didn't operate every control.** QA's round 1 walk filled fields, opened terms and changed the year, but never stepped Children, used the wheel or pressed keys in the spin buttons. QA only went looking because Trusted Types was the stated risk. **Change:** the golden path operates every control, as a standing item:
   - salary and age by keys and the wheel;
   - every radio and switch;
   - Children by both buttons, every key and the wheel.

   It costs about a minute per combination. QA's `golden3.cjs` is the starting point. See proposal 2.
3. **The developer's mutation removed two protections at once.** The developer's `devtools` mutation removed both the DEV guard and the devtools plugin, so the check failed. That proved nothing about the guard on its own. Code review's `guard-only` passed the check; `plugin-only` gave a byte-identical `dist`. **Change:** a mutation removes one protection. Where two protections cover the same thing, mutate each on its own. Part of proposal 3.
4. **A guard check was defeated by repeating the rule.** SEC5-3's fix pinned the expected headers, but a second `/*` rule still got through (SEC5-9). Pages joins repeated rules, so the live header would have been weakened with every test green. **Change:** for any guard on a file or a list, try "the same thing twice" as a standard mutation. Part of proposal 3.
5. **The shared mutation runner copied the working tree.** `mut18/run.sh` copied the working tree, not the candidate, so a mutation could include work in progress. Code review built its own from `git archive 2de5a51`. Security's `mk.sh` took a commit from round 2. **Change:** one shared runner that takes a commit: `C=<sha> D=<folder> mk.sh <name>`. Proposal 4.
6. **A mutation folder's name matched the check.** The "no devtools in dist" check matched its needles against absolute paths. A no-mutation control in a folder named `devtools-path` failed falsely (CR5-8). It was loud, not silent, but it cost a round. **Change:**
   - mutation folders get neutral names, such as `m01`, with the name and description in the mutation table;
   - checks that search file names match relative paths only;
   - each mutation set includes one control run with no mutation, which must pass.

   Part of proposal 4.
7. **The shared helper and the cache tests had traps.** QA asked for `pw.cjs`'s init script to be guarded, so it can't throw where the page under test has blocked or broken storage. QA also found that Playwright's `context.route` turns off the browser cache, so a stale-cache test built on it passes for the wrong reason. **Change:** guard the init script in `pw.cjs`, and add a line to the helper's notes and the brief: don't use `context.route` in cache tests; serve the files instead, as `stale.cjs` does. Proposal 5.
8. **Each role built its own way to check the host.** Security couldn't reach `developers.cloudflare.com` (DNS blocked), so it read Cloudflare's docs from their GitHub source. QA wrote a Pages-like cache server. Security set up `wrangler pages dev`. **Change:** for hosting steps, one shared emulation script in scratch (`wrangler pages dev` on the role's port, plus the Playwright config pointing at it). Whether to allow `developers.cloudflare.com` is a network change, so it's your call. Proposal 6.
9. **The round 2 delta pulled two ways.** Round 1's reports arrived together, as planned, and the developer adopted security's Trusted Types in the same delta as everything else. The change was security's recommendation, but its risk was QA's to find. So the delta that fixed eight security rows also broke the screen. **Change:** covered by item 1. A policy tightening isn't "fixed" until QA's walk has passed under it. Add a line to the re-check request: **"policy changed: yes or no"**, so QA knows to run the full walk.

## Useful, but not worth the cost: drop or shrink

- **Drop: the shared mutation log (step 4 proposal 5).** It wasn't set up. Each role kept its own folder and table instead, and nothing was lost. The one overlap (CR5-3 with SEC5-7, the `FinancePatterns` needle) was marked "same as" in the known-findings table at one line's cost. Each role's own mutation table in its report is enough.
- **Shrink: security's full-suite run under emulation.** Security ran the full suite under `wrangler pages dev` (55 tests, 7.1 min) while QA owns full runs. It was worth doing once, because emulation is a different server from `vite preview`. **Shrink:** one full run under emulation per hosting change, by QA, using the shared emulation script. Security runs the parts its mutations need.

Two things looked like waste but should stay:
- **Code review's fourth round for one low finding (CR5-9).** It was one test file and two mutations, and it made the stepper test check what its name says.
- **QA's two full runs per round.** They found no flakes this step, but they're the only flake check, and they took about 4 min each.

## Step 4's proposals: status

All were approved by the owner on 6 December 2026.

| # | Proposal | Applied? | Did it help? |
|---|---|---|---|
| 1 | A should-fail mutation per check, confirmed; a positive control per "never happens" check | Yes | Yes. It found CR5-1, CR5-2, CR5-9, SEC5-3, SEC5-9 and QA5-1. The developer's mutations didn't isolate one protection each (fix 3). |
| 2 | Only the reviewer sets "fixed" | Yes | Yes. No row was marked fixed before a reviewer checked it. |
| 3 | Re-check requests open with "src changed" and "design system changed" | Yes | Yes. Each role knew at once what still stood. Adding "policy changed" would have flagged Trusted Types for QA (fix 9). |
| 4 | The first delta waits for every round 1 report | Yes | Yes. One delta in round 1. It couldn't stop a recommendation from breaking behaviour (fix 1). |
| 5 | A shared mutation log | No | Not missed. Proposed to drop. |
| 6 | QA owns full runs | Yes | Mostly. Code review once used `--workers=2` by mistake. Security ran a full emulated run (see "shrink"). |
| 7 | Keep the step 3 tooling | Yes | Yes. QA asks for one guard in `pw.cjs` (fix 7). |
| 8 | Encode spec exceptions exactly | Not needed | No spec exceptions in this step. The pinned `EXPECTED` headers map is the same idea, and it worked. |
| 9 | The /showcase check after design-system changes | Not needed | Comments only in the design system. |
| 10 | Skip security for a devDependency-only step | Not needed | Security owned this step. |

## Proposals for the owner

Each is marked **keep**, **improve** or **drop**, and can be accepted or rejected on its own.

1. **Improve: tightening a policy needs a sink inventory and QA's walk.**
   - A recommendation to tighten a policy lists every place in `dist/` the new rule would block, with its caller and how to reach it in the app.
   - QA searches the bundle for the same sinks: `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `srcdoc`, `parseFromString`, `createContextualFragment`, `Function`, `eval` and workers.
   - The fix is "fix ready" until QA's every-control walk (proposal 2) passes under the new policy.
   - Re-check requests add a third line, **"policy changed: yes or no"**.
2. **Improve: the golden path operates every control, every step with a screen.** Keys, steppers, the wheel, every radio and switch. That's about a minute per combination. QA's `golden3.cjs` goes into the shared helper, so every role can run it.
3. **Improve: two mutation rules.**
   - Each mutation removes **one protection**. Where two cover the same thing, mutate each on its own.
   - Every guard on a file or list gets a **"same thing twice"** mutation.
4. **Improve: one shared mutation runner.** It builds from a commit (`git archive <sha>`), not the working tree, into neutral folders (`m01`, `m02`, …). Each set includes one control run with no mutation. Checks that search file names match relative paths only.
5. **Improve: `pw.cjs`.** Guard its init script so it can't throw on the page under test, and note that `context.route` turns off the cache, so it isn't used in cache tests.
6. **Improve: hosting steps get one shared emulation script.** `wrangler pages dev` on the role's port, with a Playwright config for it. QA does one full run under it per hosting change. **Your call:** allow `developers.cloudflare.com` in the session's network for hosting steps, or keep reading the docs from Cloudflare's GitHub source, as security did. Since the move to Workers, this means `wrangler dev` (proposal 23).
7. **Keep: step 4's rules.** That means:
   - should-fail mutations and positive controls;
   - reviewer-set "fixed";
   - the "src changed" and "design system changed" lines;
   - the first delta waits for all round 1 reports;
   - QA owns full runs.
8. **Keep: kept mutation copies, re-run every round, and a should-fail mutation on each fix's own test.**
9. **Keep: skip product when nothing visible changes,** with release confirming it.
10. **Drop: the shared mutation log** (step 4 proposal 5). Each role's mutation table is enough.

From the CI round:

11. **Improve: CI steps and gates get should-fail mutations.** Each is run exactly as Actions runs it (`bash -e -o pipefail`). Mutation and gate scripts start with `set -euo pipefail` and use no `&&` chains.
12. **Improve: ask whether CI gates the deploy.** Whenever CI is added or changed, the brief asks it, and security checks the answer against the host and the branch rules.
13. **Improve: release starts on a frozen candidate.** If the scope changes mid-review, release waits for the reviewers' verdicts on the new delta, instead of reading it first.
14. **Improve: reflow sweeps cover the empty first visit and a fonts-blocked state,** with a wide fallback forced. Both are cheap, and both found something here.
15. **Drop: literal text diffs of minified JS in release.** Compare phrase runs and spot-check instead.
16. **Keep: push each candidate to the backup branch for a real CI run, and read the run, not only the workflow file.**
17. **Keep: check owner-side setup on the live host as soon as it exists,** plus one read-only check of the real settings and one live `curl` per hosting change. These found the Worker drift and the plain-http answer. That needs a network allow for the host. Approve it per step, or keep a personal environment for hosting steps?

From the final rounds:

18. **Improve: research first when a step depends on a third-party platform.** A short note against the current docs and tools, listing each assumption with a source or an experiment, before planning. It would have caught "Pages can still be created".
19. **Improve: tests are checked against the research, and against the wire.** Tests cite the research experiments their premise rests on. A test that sets headers driving server behaviour proves what reaches the server through an echo server. A test named for a request type gets a mutation only that type catches.
20. **Improve: safer servers and scripts.**
    - A suite that starts its own server checks the server is its own.
    - Role ports step by 10 or more.
    - Scripts that build or write need an explicit folder argument.
21. **Improve: keep build files out of backups.** Ignore `*.tsbuildinfo` in the next change that touches `.gitignore`, or build the backup commit's file list from an allowlist instead of copying untracked files. The first is simpler.
22. **Improve: one owner checklist.** When a step needs owner actions, release's report ends with one numbered list the owner can follow alone.
23. **Changed: proposal 6's emulation script** now means `wrangler dev` for the Worker, not `wrangler pages dev`. It has the self-check from proposal 20.

## Open questions for the owner

1. **Trusted Types: revisit later, as its own issue?** Security showed a `default` policy that passes only `''` lets the stepper work (`tt-default`). The ADR says to revisit with a full sink inventory of React, React Aria and GSAP, and the full suite under the policy. A separate issue would keep it from being lost.
2. **SEC5-11: make Checks gate the deploy.** CI now checks, but Pages deploys every push to `main` whatever Checks says, and `main` has no ruleset. `docs/deploy.md` describes the ruleset; applying it is yours, before the first deploy.
3. **QA5-3: a styled not-found page.** Unknown paths and production `/showcase` show TanStack's bare "Not Found", with status 200 and no way back. It isn't new, and it's outside #18.
4. **DEV-5-4: the first deploy.** HSTS on the final domain, and a `curl -I` of `/`, `/preferences.js` and an `/assets/` file, to confirm what Pages adds on the live edge.
5. **DEV-5-6 and QA5-5,** proposed as their own issues, outside #18: the fallback-font sideways scroll at 320px/200% (about half a day with a test), and the first-visit MapSketch overflow at 320px/200% (tiny, from step 3).
6. **DEV-5-5:** `tailwindcss` and `@tailwindcss/vite` are build-only but sit in `dependencies`. Move them in a small hygiene change?

## Carry-forwards

- DEV-5-4: the first deploy's checks.
- DEV-5-1: closed by the checks-only CI (cb6ec1d to 859ab8e).
- SEC5-11, the ruleset that makes Checks gate the deploy: with the owner, before the first deploy.
- QA5-3, QA5-5 and DEV-5-6: with the owner, outside #18.
- DEV-5-2 (no Report-Only period, since there's no report endpoint) and DEV-5-3 (tests with their own browser context aren't under the CSP fixture): accepted as risks by the developer.
- Trusted Types: question 1.
- DEV-5-5: open, outside #18.
- From step 4: QA4-7 and the "RM5,000" wording, with the owner if still open; #19, the manual screen-reader pass.

## The CI round

Mid-review, the owner answered DEV-5-1 by asking for CI that only checks. The candidate became cb6ec1d, adding `.github/workflows/checks.yml`, `docs/deploy.md` and one ADR bullet. Code review (rounds 5 and 6), security (rounds 4 and 5) and QA (round 4) reviewed it. Release read it in a first pass. All were satisfied on 859ab8e, and Actions run 47643032290 was green (e2e 56/56).

The findings that mattered:
- **SEC5-11:** Pages deploys every push to `main`, whatever Checks says, so a red commit would go live. It's fixed in the guide and the ADR. Setting the ruleset is the owner's.
- **CR5-10:** the "Route tree committed" step could never fail, because `vite build` writes the tree elsewhere. Release found the same, as RM5-1.
- **CR5-12:** the first real Actions run was red: 2px sideways at 320px/200%, a runner-only font-timing failure. The stress test now waits for `document.fonts.ready`.

QA's sweep then found DEV-5-6 (wide fallback fonts) and QA5-5 (the first visit's MapSketch, from step 3).

### What worked: keep

- **Pushing each candidate to the backup branch.** Every push ran real CI for free. The first run found a failure no local run could: this container's fallback fonts are narrower than the runner's.
- **Reading the real Actions run, not only the workflow file.** It found CR5-12.
- **Exact SHAs in the triage.** The triage gave the commits and the developer's own `git ls-remote` check for SEC5-10's action pins, so security's re-check was a direct comparison.
- **Checking the live host as soon as it existed.** The owner had created a Worker, not a Pages project, because Cloudflare's default flow leads there. A check right away caught the drift before anything was deployed, and the guide now warns about it. It needed a network allow, which the owner approved in a personal environment.
- **A control for the font wait.** QA's `widewordmark` mutation still fails after the wait, so the wait doesn't hide a too-wide Wordmark in the app's own fonts.
- **One production-build diff for release.** It answered the devDependency, devtools/showcase and product-skip questions together.

### What didn't work: fix

1. **A CI step that couldn't fail.** CR5-10 and RM5-1 are the same finding: a step whose comment describes old build behaviour. **Change:** every CI step and gate gets a should-fail mutation, like any test. It's run exactly as Actions runs it (`bash -e -o pipefail`). Proposal 11.
2. **Mutation gate scripts that report passes that never ran.** Code review found that a gate script without `set -o pipefail`, or with `&&` chains, reports a pass when an earlier command failed. **Change:** mutation and gate scripts start with `set -euo pipefail` and run one command per line. Part of proposal 11.
3. **CI was added without asking whether it gates the deploy.** It didn't (SEC5-11), and that was the finding that mattered most. **Change:** when CI is added or changed, the brief asks "does it gate the deploy, and how?" Proposal 12.
4. **The scope changed while release was running.** Release had finished d7290ab, then did a first-pass read of cb6ec1d that duplicated code review and security (RM5-1 = CR5-10, RM5-2 = SEC5-11). **Change:** release starts only once the candidate is frozen. If the scope changes, release waits for the reviewers' verdicts on the new delta. Proposal 13.
5. **Reflow sweeps missed two states.** The empty first visit and the fonts-blocked state each found something: QA5-5 and DEV-5-6. Both are cheap. The font wait means the stress test now measures only the loaded fonts, so the fallback is untested. **Change:** the 200% reflow check includes the empty first visit, and one pass with web fonts blocked and a wide fallback forced (DejaVu, as QA did). Forcing the font also gets around this container's narrower fallback. Proposal 14.
6. **Text diffs of minified JS were noisy.** One misled release, and a character diff of 300 kB ran too long. **Change:** drop them. Compare phrase runs and spot checks, as release ended up doing. Proposal 15.
7. **Briefs that need SHAs from other repos didn't say how.** `gh api` on other repos is refused, but plain `git ls-remote` works through the proxy. **Change:** one line in the brief's Environment section.

## The final rounds: the move to Workers

**What happened.** The hosting moved from Pages to Workers. The developer had assumed a Pages project could still be created. The owner's screenshot showed it can't. The owner then asked for research first. The research doc, run against Cloudflare's current docs, the Cloudflare MCP and its skills, caught several wrong beliefs, including that SPA mode 404s missing assets.

Then came the final rounds: code review 7 and 8, security 6 and 7, and QA 5 and 6. Their findings:
- **Not real navigations.** Code review and security each found that the e2e "navigate" requests weren't navigations: Node's fetch rewrites `Sec-Fetch-Mode`. The research doc's experiment E7 already said so. Nobody checked the tests against the research until review.
- **A wrangler start that didn't check its server.** Code review, security and QA all found that starting `wrangler dev` didn't check the server answering was its own, and that its port collided with the role port map.
- **Plain http on the live site.** Security found the live site still answered plain http. Only a probe of the real domain could show that.

### What worked: keep

- **Research before a platform change.** The owner asked for it, and it corrected beliefs that would otherwise have become tests or guide steps.
- **One live read-only check of the real Worker settings, and one live `curl`.** Each found facts no local test could, including the plain-http answer.
- **Independent findings again.** Three roles reaching the same port and server problem confirmed it at once. With the known-findings table it cost a line each.

### What didn't work: fix

1. **An unchecked assumption about the platform.** That Pages could still be created was never checked, and it cost a re-plan. **Change:** when a step depends on a third-party platform, the brief's first task is a short research note against the platform's current docs and tools. It lists each assumption the plan rests on, with a source or an experiment. Proposal 18.
2. **Tests weren't cross-checked against the research.** E7 had already shown that Node's fetch rewrites `Sec-Fetch-Mode`, yet the "navigate" tests relied on it. **Change:** two parts, proposal 19.
   - Where the research doc names an experiment, the tests cite it, and the developer checks that each test's premise matches the result.
   - A test that sends headers which drive server behaviour must show what actually reaches the server, through an echo server. A test whose title names a request type gets a mutation that only that request type catches.
3. **A suite's own server collided with role ports and wasn't checked.** **Change:** two parts, proposal 20.
   - A suite that starts its own server checks the answer is its own, for example with a token in a response header, and refuses to run otherwise.
   - Role ports step by 10 or more (5410, 5420, …), so a suite's extra ports never land on another role's.
4. **A build script ran in the wrong folder.** A `node -e require()` slip ran a build script. **Change:** scripts that build or write refuse to run without an explicit folder argument. Part of proposal 20.
5. **`tsconfig.tsbuildinfo` slipped into backup commits twice.** It isn't git-ignored, and the developer copied untracked files. **Change:** proposal 21.
6. **The owner's Cloudflare steps were scattered.** The owner asked for one ordered list. **Change:** when a step needs owner actions, the release manager's report ends with one numbered checklist the owner can follow alone, from start to finish. Proposal 22.

## Release manager

Round 1 (from release's report):
- **Helped:** a single known-findings table with "re-checked by" made the verdict table a reconciliation, not an investigation. One production-build diff answered the devDependency, devtools/showcase and product-skip questions together.
- **Wasted:** literal text diffs of minified JS (proposal 15).
- **Suggested:** start release once the candidate is frozen (proposal 13), and give every CI step a should-fail mutation (proposal 11).

*Placeholder: the release manager's final feedback goes here when it arrives. Check:*
- *whether the verdict table and final commit matched the working tree;*
- *whether the `dist` diff method confirmed the devDependency moves;*
- *any carry-forwards the release adds to the list above.*
