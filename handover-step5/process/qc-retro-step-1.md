# Quality check retro: Salary build, step 1

Step 1 is issue #14, the calculator module with no screen. Written by the process facilitator on 6 December 2026, for the owner to review.

**Sources:** the five reports (code review, product, QA, security and release), each with its re-checks and its process feedback; the developer's triage; the developer's account of the round.

## Summary

The process worked. Every reviewer was satisfied, the move of the calculator was proved to change no figure, and about 20 findings were triaged and fixed in one batch. The re-checks were cheap because the triage mapped each finding to its fix.

The cost was high for what was unique. Round 1 took roughly 600k tokens (4 × 130–170k). Much of it went on the same checks done three or four times. The negative take-home was reported by all four reviewers. The test list and the golden file were compared with the last commit by three of them. The bundle was measured three times, with three different results. One fix (the `isYear` guard) was proposed, built and then removed, which added a round.

Most of the friction came from the set-up, not from the reviews: an uncommitted, half-staged working tree; a module nothing imports yet, so a normal build can't measure it; a script that writes into the repo; and tools run on the whole of `src`.

For steps 2 to 4 the main changes are:
- one shared brief;
- a clear list of what each role owns;
- a committed backup of the work in progress, so everyone diffs the same thing;
- a shared way to measure what ships;
- reviewers sized to the step, rather than four full reviews every time.

## What worked: keep and build on

- **Reviewers worked read-only, in parallel, in the scratch folder.** The repo was untouched by all four. Keep this.
- **Each reviewer worked out its method first.** It produced strong, different methods:
  - QA compared old and new over 5.6 million breakdowns, with no mismatches, and showed the golden file was identical byte for byte;
  - product wrote a stand-in for the screen that turns reason codes into the spec's words;
  - security made a separate build of the module to see what would ship.

  Keep the investigation step, but share the set-up it needs (see below).
- **The spec's worked figures made acceptance a matter of fact.** RM 4,268.20, RM 37.15, RM 20,040 and RM 33,996 were checked to the sen by three reviewers. Keep writing specs with worked figures.
- **The triage file.** Each finding has an ID and a one-line fix, and duplicates are grouped (for example "CR-7 / SEC-5 / QA-7"). Code review, QA and security all said this made their re-checks quick and targeted. Keep it, with the additions below.
- **Only re-checking where something was open.** Product had nothing to re-check and wasn't re-run. Keep this.
- **Re-running the same scripts in the re-check.** QA re-ran its sweep with only the renamed fields changed, which made round-to-round comparison trivial. Keep scripts so the next round can re-run them.
- **Separating "this change" from "already there".** Security kept SEC-B1 to B7 (CSP, headers, the `ws` advisory, devtools, the showcase, the host) apart from the step's findings. None of them blocked the step. Keep this.
- **Using the spec to settle disagreements.** When code review and security disagreed on `isYear`, the developer decided from §6 (the year is never saved). Make this the standing rule (see changes).
- **Product's screen-shaped simulation.** It found the spec gaps (PM-1 to PM-5) at the cheapest point, before any screen exists. The script can be reused at step 3 as the expected wording for each case.

## What was problematic: fix

1. **Uncommitted, half-staged work.** Renames were staged, edits weren't, and three files were untracked. A plain diff missed parts of the change, and a diff of `src/breakdown` showed the moved files as new. Each reviewer had to work out the right diff command for itself, and two exported their own copy of the last commit by hand.
2. **No way to measure what will ship.** Nothing imports the module yet, so the normal build says nothing about it. Code review, security and the developer each built their own measurement. The results differed: code review measured 246 KB going down to 145 KB, security 330 KB going down to 203 KB, and the developer 202 KB. All three agreed on the direction, but nobody could compare the numbers.
3. **A script that writes into the repo.** `generate_golden.py` rewrites `golden.json`, so a harmless QA command was refused. The re-check brief warned about it, and the refusal didn't happen again. That warning belongs in every brief.
4. **Tools run on the whole of `src`, against a wrong baseline.** `biome --write src` reformatted two unrelated files, which then had to be reverted. The brief said Biome had 1 error before this step. In fact the last commit has 4 errors and 1 warning (in `ResultFigure.tsx`, `main.tsx` and `router.tsx`), because nobody recorded the gates before the change. When a gate fails for old reasons, people are tempted to fix it with a broad rewrite.
5. **`git stash` dropped the staged renames.** They had to be re-staged. Stashing a half-staged tree is fragile.
6. **The `isYear` round trip.** Security proposed a guard for a year read from storage. The developer added it, and code review then pointed out that §6 says the year is never saved. It was removed, with its test, after a second round. Nobody checked the proposal against the spec before building it.
7. **The same spec gaps, written up four times.** The negative take-home (below about RM 189.44) came from product, QA, security and code review. The `up-to-rm10` wording, the SOCSO line at 60+ and the EPF joining rule each came from two or three reviewers. Each was a full write-up. They needed the owner either way.
8. **Owner decisions are piling up with no place to go.** There are 5 spec decisions (PM-1 to PM-5) and 7 baseline security items (SEC-B1 to B7). They sit in a scratch triage file. The negative take-home has to be settled before step 3, or the screen will show it to someone typing "3000" slowly.
9. **Uneven re-checks.** Round 2 was confirmed only by code review. Removing `isYear` changed a fix that security had asked for, so security's carry-forward ("the loader must call `isYear`") went out of date. Product never re-checked after the zakat fields were renamed.
10. **The triage missed carry-forwards.** QA's notes on persistence and validation, and security's leftover SOCSO phases, weren't recorded until the release check. The triage now ends with a final-verdict table and a carry-forward list.
11. **Timing at the end of the step.** This retro file was written into the repo while the release manager was verifying the change set, so the set changed under it. That was expected, but the order should be fixed.

## What added little value: drop or shrink

### Who found what

The counts below come from the reports. All four rounds cost about the same, so the difference is in what each reviewer uniquely found.

| Reviewer | Findings | Unique and acted on | Shared with others | Notes |
|---|---|---|---|---|
| Code review | CR-1 to CR-10, plus 6 spec gaps | CR-1 (ages written twice), CR-2 (dead helpers), CR-4 (reasons tested for 2026 only), CR-5, CR-6, CR-8 (names that don't match the spec), CR-9, the CONTEXT.md entry. Also caught `isYear` on re-check | CR-3 with SEC-4 (bundle), CR-7 with SEC-5 and QA-7 (shared values could be changed), CR-10 with PM-8, and all its spec gaps with product | Most code fixes came from here |
| Product | PM-1 to PM-8 | No code fixes. PM-6 (monthly zakat ×12 is a few sen off) and PM-7 (PCB under RM10) were unique, and both were accepted as risks | PM-1 to PM-5 with QA and code review, PM-8 with CR-10 | Gave the clearest framing of the owner decisions, and a reusable simulation |
| QA | QA-1 to QA-8 | QA-5 (a hidden children count blocks a Single), fixed. QA-6, accepted. The regression proof itself | QA-1 to QA-3 and QA-8 with product, QA-4 with SEC-1, QA-7 with CR-7 | The strongest evidence that nothing changed |
| Security | SEC-1 to SEC-5, plus SEC-B1 to B7 | SEC-1 (an unknown status passes as valid), shared with QA-4 but the sharper version. The third-party links in the bundle (part of SEC-4). The 7 baseline items | SEC-3 with everyone, SEC-4 with CR-3, SEC-5 with CR-7 | SEC-2 (`isYear`) was built and then removed. The baseline items are worth having once, not every step |

### Checks done more than once

- **The test list and the golden file compared with the last commit:** code review, QA and product (product only counted). QA's version was the most thorough, so the others can drop it.
- **The spec's worked figures:** code review, QA and product. One owner is enough.
- **The bundle:** code review, security and the developer.
- **Spec gaps:** all four.
- **Exporting the last commit to compare against:** code review and QA, by hand.

### What to drop or shrink

- Spec gaps should be written up by product only. Others add a one-line pointer ("for product: …") if they find one.
- Comparing tests with the last commit should be done by QA only.
- `bun run build` as a signal while no route imports the new code: code review and release both said it can't see the module. Keep it as a gate, and use the shared library build to measure the module.
- The full baseline security audit every step. Keep SEC-B1 to B7 as a standing list and only check what the step changes.
- A full product review on steps with no screen. Product suggested capping it at about an hour, focused on what the screen will need from the module.

## Changes for steps 2 to 4

### 1. One shared brief per step, written by the developer

Every reviewer gets the same brief. Most of the "what got in the way" feedback was missing set-up, so the template covers it:

- **Scope:** the issue, the spec sections that apply, and what is out of scope for this step.
- **What to diff:** the backup branch and the exact command, for example `git diff <base>..<backup> -M`. List every changed file, including new ones.
- **Baseline at the last commit:** every gate's result (tsc, full Biome output, tests, build), recorded before the change.
- **Before and after:** test counts (all tests and the calc project), golden case count, and the saved test list from the last commit, so nobody re-runs the old tests to compare.
- **Shared files in the scratch folder:**
  - a copy of the spec;
  - one export of the last commit;
  - the bundle measuring config (see 3).
- **Commands and expected results:** tsc for both projects, biome on the changed files only, the test commands with their counts, and the build.
- **Traps:**
  - the golden generator writes into the repo, so run it on a copy;
  - don't run biome with `--write`, or on the whole of `src`;
  - don't stash.
- **Known baseline problems**, so nobody reports them again: the `ResultFigure.tsx` biome error, the `router.tsx` formatting, and SEC-B1 to B7.
- **Open owner decisions**, so nobody reports them again.
- **The developer's judgement calls:** what was added that the spec doesn't name, and which unclear points in the spec were settled and how (as with `up-to-rm10`).
- **Report format:** finding IDs with the role's prefix, severity, a suggested fix, the spec section the finding relies on, and process feedback at the end.

### 2. Commit before review

Before round 1, the developer commits the whole working tree, new files included. Where files move, make two commits: the move, then the change, so reviewers can use `git show -M` and see real renames. Keep a backup branch such as `qc/step-2-wip`; the release manager found it useful for proving the tree and testing the commit plan. Fixes go on as further commits, so each re-check diffs only the fixes. This also removes the need to stash. The owner can still squash before pushing.

### 3. One shared way to measure what ships

Keep one config in the scratch folder, starting from security's `libbuild/vite.config.mjs`. Everyone uses it, and the result is reported as a single figure: minified and gzipped size, plus a search of the output for URLs, `$comment` and `provenance`. Security owns the measurement. Others quote its number.

From step 3 the module is imported by a route. Then the normal build's chunk sizes, before and after, are enough, and the config can go.

### 4. What each role owns

Each reviewer checks only its own list. If one spots something on another's list, it writes one line pointing to that role, not a full finding.

| Role | Owns | Doesn't do |
|---|---|---|
| Developer | The brief, triage, fixes, the backup branch, gates on changed files | Reformatting files outside the step |
| Code review | Simplicity, naming against the spec and CONTEXT.md, dead code, duplicated rules, whether tests still mean what they meant, types | Regression sweeps, spec gaps, bundle measuring |
| Product | Acceptance against the spec, screen by screen; **all spec gaps and owner decisions**; wording; simulations | Arithmetic, golden parity, code style |
| QA | Running the tests, the golden path, regression against the last commit (test list, golden file, old against new), edge cases, invalid input, including input restored from storage | Spec gaps, beyond one pointer to product |
| Security | Data leaving the device, injection, dependencies, CSP and headers, **what ships (size and content)**, the baseline list | Correctness questions, such as the negative take-home |
| Release manager | Collecting the verdicts, the final gates, the list of files to commit (untracked included), the owner-decision and carry-forward lists | Re-reviewing |
| Facilitator | The retro, and updating this brief template | — |

### 5. When to run each reviewer

| | Step 2: design-system changes (§9) | Step 3: the screen | Step 4: stress test (§11) |
|---|---|---|---|
| Code review | Full | Full | Light: the test script only |
| Product | Short: each §9 item against the showcase, and whether step 3 can use it as the spec needs | **Full**, screen by screen. Also run a short spec-gap pass **before** the build starts | Check the plan against §11's list before the run, then the failures after |
| QA | Full: component tests, the existing showcase, 200% text and narrow widths | Full, including what is restored from storage | Owns the run and its results |
| Security | Light: new dependencies (for example `@internationalized/number`, which isn't in `package.json` yet), new injection risks, nothing new requested at run time | **Full:** storage, the loader's guards (`isMaritalStatus`), what ships, CSP if the host is decided | Skip, unless the stress test adds a dependency beyond development |
| Release manager | Yes | Yes | Yes |

Product's spec-gap pass is better done before a step than after it. At step 1 it found the negative take-home after the module was built. At step 3, gaps found mid-build are dearer to settle.

### 6. Rules for triage

- **Add three lines to every triage:**
  - **Renamed public fields** (for example `rebateAtFiling` → `rebate`), so reviewers' scripts break where expected rather than silently;
  - **Test counts** before → after, for all tests and the calc project, so "nothing removed" needs no re-run;
  - **Types whose meaning changed** (for example `DetailsInput.status` now holds unchecked values), because that's where the next step's bugs come from.
- **Check every proposed guard or export against the spec before building it.** Ask which section needs it. If no section does, record it as "not needed under §x" and don't build it. That would have stopped `isYear` in round 1.
- **The spec settles disagreements.** If the spec is silent, the question goes to the owner, not to another round.
- **Merge duplicates in triage**, as now, and say which reviewer re-checks each item: the role that owns it.
- **If a later round changes a fix that another reviewer asked for**, get a one-line confirmation from that reviewer, or write "no re-check needed because …" in the triage.
- **End the triage with a final-verdict table and a carry-forward list** (as step 1's now does). The release manager checks that table, not four long reports.

### 7. Owner decisions go to the spec, not to scratch

After triage, the developer or product adds open owner decisions to issue #13 (or a comment on it). Before step 3 that means PM-1 to PM-5. The baseline security items go to an issue of their own. The release manager lists them in its report as "waiting on the owner".

### 8. Make the biome gate pass, or narrow it

Either fix the 4 old Biome errors and 1 warning (`ResultFigure.tsx`, `main.tsx`, `router.tsx`) as a small separate change, or run the gate on changed files only and record the old results in the brief. The release manager's carry-forward plans the fix for step 2.

### 9. Order the end of each step

Reviewers, the developer and the release manager write only to the scratch folder until the owner decides what goes into the repo. The release manager runs first. The retro comes after, and only then does any file go into the repo.

## Open questions for the owner

1. **The negative take-home and the other spec gaps (PM-1 to PM-5).** These need your decision before step 3 starts. Should the minimum salary go up, or should the screen explain deductions larger than the salary?
2. **Commits and backup branches:** is committing before review (move, then change) acceptable on the work branch? Should backup branches stay local only, or be pushed to GitHub? Pushing makes them survive a lost session, but adds branches to the repo.
3. **Shared tools in the repo?** The bundle measuring config and the brief template could live in the scratch folder (as proposed) or be committed, for example under `docs/process/`. Committing them makes them reusable on later projects.
4. **Security's baseline items (SEC-B1 to B7):** do you want them as a GitHub issue now? Choosing a host (SEC-B6) has to come before CSP (SEC-B1).
5. **Lighter reviews for steps 2 and 4.** Are you comfortable with a short product review and a light security check on the design-system step, and no security review on the stress test, as in the table above?
6. **A budget per reviewer.** Would a rough cap per reviewer (for example 80k tokens on light reviews) be useful, with the reviewer saying what it left out?
7. **A retro after every step, or only after step 4?** If steps 2 and 3 go smoothly, one short note per step may be enough.
