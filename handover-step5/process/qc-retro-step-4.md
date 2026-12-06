# Quality check retro: step 4

Step 4 is the stress test and the browser accessibility checks (issue #17). Written by the process facilitator on 6 December 2026, for the owner to review.

**Sources:** the step 4 brief, triage and known-findings table; the three reports (code review, product and QA), with their re-checks and process feedback; the developer's account. Security was skipped by the step 3 rule, because only a devDependency was added. The release report is still being written, so it isn't in here. Neither is code review's focused re-check of 287eed2, the docs-only delta.

## Summary

The process worked, and the step's main risk showed up where it should: in review, not after release. The developer's suite passed 2,240 renders and 19 accessibility checks on the first run. Code review and QA then proved, each on its own, that two of those checks couldn't fail:
- the focus walk counted a ring on React Aria's hidden inputs (CR4-1 = QA4-1);
- the less-motion GSAP test ran with the drawing below the fold, so GSAP never loaded with any setting (CR4-2 = QA4-2).

Product found that the 320px / 200% exception was wider than §8 (PM4-1, also CR4-5). Once it was encoded as §8 words it, the test found a real layout bug, which was fixed in the design system.

How the rounds went:
- **Round 1** was on a61298c. All three roles were satisfied if fixed.
- **Round 2** was 34473c0, then ac7389e, which landed mid-check. All three were satisfied with ac7389e.
- **287eed2**, a docs-only delta (CR4-13's tidy-ups), is with code review for a focused re-check.

Nobody was stuck in an unsatisfied loop.

Step 3's proposals were all approved and applied. The shared helper, one named final commit, `timeout` on every run and a port per role all worked. There were no timeout stalls and no port clashes. That cost was gone this step.

The lesson of this step is about checks that pass for the wrong reason. A check that says "X never happens" needs a run where X does happen. A mutation only proves something if it changes what the check measures. Those two rules would have caught both big holes before review. They're proposed below as brief rules.

Tokens, from the reports:
- code review about 190k;
- product about 155k, not counting its last re-check;
- QA about 190k.

That's about 535k, against about 465k at step 3. Most of the rise went on mutations and repeated full suite runs (see "shrink").

## What worked: keep

- **Mutation testing by the reviewers.** It found every serious finding of the step:
  - code review's M1 to M5 and probe B;
  - QA's M1 to M10;
  - product's own measuring at the exempt widths.

  Each finding came with a mutation that stayed green when it should have failed, so there was nothing to argue about.
- **Keeping the mutation exports.** Code review kept `cr/mut*` and QA kept `qa-mut*`. In round 2 they re-ran the same mutations against the fix, and each one now failed. Both said that made the re-check fast.
- **Re-check requests that list finding IDs and the mutations to re-run.** QA said this made its pass quick. Keep it in the template.
- **The step 3 tooling and rules.** `lib/pw.cjs`, with `pick`, real text size, `focusWalk` and offsite logging, was used by every role. `timeout` stopped any runaway. `E2E_PORT` ended the port clashes. The developer and all three reviewers used them without complaint.
- **Encoding the spec's exceptions narrowly.** The developer's first answer to PM4-1 was to encode §8 exactly as it's worded. That showed the EPF note's RM 20,000.00 running 30px past its card at 320/200. The fix went into the design system (`--padding-inset`, InlineAlert stacking). A wide exception had been hiding it.
- **Result files as data, with exemptions recorded.** After PM4-2, product's re-check was a matter of reading 2,260 lines: 0 problems, 0 exemptions used. Product didn't need to re-measure.
- **A precondition asserted before the run.** The zakat-above-tax case checks that "Not refunded" is above zero before it measures, so it can't quietly stop testing that branch. Product named this as a help.
- **The /showcase check after a design-system change.** QA compared the showcase at a61298c and ac7389e. That found QA4-7, an amount dropping under its label at 320px with 100% text. The stress test can't flag that, because the drop is allowed.
- **Carry-forwards closed with tests.** QA-S3-6 became an e2e test that fails without the fix. The screen-reader items went to #19 for a manual pass. Nothing fell through.
- **Skipping security.** The step 3 rule applied, and release checks that the dependency is a devDependency, pinned exactly. Nothing was missed.

## What didn't work: fix

1. **The developer's mutation proved one check, not the negative ones.** The brief's only mutation broke an expected figure, and 109 of 112 cases failed. That shows the figure check works. It says nothing about the walk, the GSAP tests or the exemptions. Code review put it this way: the mutations broke the target, not the test's blind spots. The developer's own check of the table pushed past its card needed a new check (`boxesPast`) before it failed. **Change:** two brief rules, in proposal 1:
   - every check gets a should-fail mutation;
   - every "never happens" check gets a positive control.
2. **A mutation can test nothing.** Two of code review's first tries at transparent rings (through `focusRing`, and a rule in `styles.css`) didn't change the computed colour in the build. They "passed" without testing anything. Code review caught it only because it looked. **Change:** before a mutation's result counts, measure the value it targets (the computed style, the box, the request) and confirm it changed. Record that in the mutation table. Part of proposal 1.
3. **Step 3's "read computed values" rule was applied to the wrong element.** The walk did read computed outlines, as step 3 asked, but on the hidden 13×13 input React Aria focuses, not on the circle or track the user sees. Reading computed values isn't enough. The value has to be on what the user sees, and the check has to be proved able to fail. **Change:** covered by proposal 1. The walk now looks for a coloured ring on a visible box in the label.
4. **The developer's probe skipped the exemption that was doing the work.** "The probe flagged nothing at 375/200" was true, but the blanket exemption was at 320/200, which the probe didn't look at. **Change:** when a test encodes an exception, the developer's probe runs every combination the exception covers, and the result files record each use (now done, PM4-2).
5. **A delta followed quickly after round 2 started.** 34473c0 went to code review and product while QA was still on a61298c. QA's report then needed a second delta (ac7389e). The fixes were small and e2e-only, and the reviewers judged the final commit fine. But code review and product re-checked twice, and QA re-ran its mutations on the next delta. **Change:** hold the first fix delta until every round 1 report is in. See proposal 4.
6. **The developer pre-filled "fixed" in the known-findings table.** Rows went to "fixed" with a commit before any reviewer had checked them. Product said moving a row to "fixed" is the reviewer's job. The brief said "updated in place" but not who sets which column. **Change:** split the columns between the developer and the reviewers, in proposal 2.
7. **Re-check requests didn't say up front whether `src` changed.** Product had to work out that ac7389e was e2e-only before it knew its judgement by eye still stood. **Change:** open every re-check request with two lines, `src changed: yes or no` and `design system changed: yes or no`. The second one triggers the /showcase check. Proposal 3.
8. **The stop hook asked to commit about four times.** The brief now says to decline, and the developer did, backing up to `backup/step-4-stress`. It's still noise, but there's no risk. **Change:** none. The brief line is enough unless you want the hook quiet during QC.

## Useful, but not worth the cost: shrink

- **Full suite runs by every role.** Code review ran the full suite twice (6.4 and 8.3 min). Product ran it three times (4.5, 7.6 and 8.4 min). QA ran it twice in each round. That's about eight full runs a round, against one owner of the run. **Shrink:** QA owns full runs and flake checks. Code review and product read QA's result files, and run only the parts their mutations or judgements need, with `--workers=1`. The brief already hinted at this ("keep to the parts they need"). Make it a rule.
- **Two mutation programs over the same checks.** Code review and QA each built a mutation set, and found CR4-1/QA4-1 and CR4-2/QA4-2 independently. The overlap confirmed the two worst findings, which is worth something. But each wrote them up in full, and they ran in parallel, so the known-findings table couldn't head off the duplicate. **Shrink:** a shared mutation log in scratch, with these columns: ID, what it changes, target confirmed changed, result per commit. Each role checks it before building a mutation, and adds its own as it goes. Code review keeps mutations of the test's logic; QA keeps mutations of the app. Proposal 5.

Nothing should be dropped outright. Security's skip was already the shrink.

## Step 3's proposals: status

All were approved by the owner on 6 December 2026.

| # | Proposal | Applied? | Did it help? |
|---|---|---|---|
| 1 | A shared Playwright helper | Yes, `lib/pw.cjs` | Yes. No timeout stalls; `pick` and the real text size were used by every role. CDP `setFontSizes` replaced the Preferences file, which doesn't work headless. |
| 2 | One named final commit per re-check | Yes | Yes. Fixes ready mid-check waited. One extra delta came because QA's round 1 report arrived after 34473c0 (fix 5). |
| 3 | A time limit on script runs | Yes, `timeout 300` and `1200` | Yes. No runaway runs were reported. |
| 4 | A focused review for fixes that add global state | Not needed | No fix added global state. The idea was reused for 287eed2's docs-only delta. |
| 5 | The stop hook: a brief line | Yes | Partly. The prompt still came about four times, and was declined each time. |
| Fix 4 | A computed-value browser pass | Yes, in `a11y.spec.ts` | Partly. It read the wrong element (fix 3 above). |
| Fix 5 | The known-findings table, updated in place | Yes | Yes, with the column question (fix 6 above). Duplicates were marked in "same as" as they arrived. |
| Fix 8 | Changed files in re-check requests | Yes | Yes. Product wants "src changed" first (fix 7 above). |
| Step 4 | A sized run, results as data, G1 settled, named carry-forwards | Yes | Yes. The full run took 3.6 to 8.4 min, far under the estimate. The results file had to add exemptions (PM4-2). |

## Proposals for the owner

Each is marked **keep**, **change** or **drop**, and can be accepted or rejected on its own.

1. **Change: two mutation rules in the brief.** You asked whether these should be brief rules. Yes. For every check in an acceptance test (e2e and a11y, not every unit test), the developer:
   - writes at least one **should-fail mutation**, and confirms, by measuring, that the mutation changed its target (the computed value, the box or the request) before its result counts;
   - gives every **"never happens" check a positive control**: the same steps where the thing does happen, which must be seen (for example, full motion loads `ambient-*.js`);
   - lists them in the triage as a table (check, mutation, target confirmed changed, result), with the mutation exports kept in scratch.

   Reviewers re-run their own kept mutations, and the developer's, on each re-check. This would have caught CR4-1/QA4-1 and CR4-2/QA4-2 before review.
2. **Change: who sets which column in the known-findings table.** You asked whether reviewers should set "fixed". Yes.
   - **The developer** adds rows and sets "same as". It sets status to open, **fix ready**, accepted as a risk by the developer, with the owner, or moved to step N. It also fills "fixed in" with the commit.
   - **The reviewer who owns the finding** moves "fix ready" to "fixed" and fills "re-checked by" with the commit it checked.
   - **The owner's answer** is the only way to "accepted by the owner (date)". The developer records it, quoting where the owner said it.

   "Fix ready" is a new status, so the table never says "fixed" before anyone has checked.
3. **Change: re-check requests open with `src changed: yes or no`.** You asked whether they should. Yes, with a second line, `design system changed: yes or no`. A "no" for `src` tells product and code review their judgement by eye still stands. A "yes" for the design system triggers QA's /showcase comparison, which found QA4-7. The rest of the template stays: range, final commit, changed files, finding IDs, mutations to re-run.
4. **Change: hold the first fix delta until all round 1 reports are in.** Then one delta answers everyone, and nobody re-checks twice. If one report is much later than the others, the developer can send the delta and say a second one will follow.
5. **Change: a shared mutation log.** One file in scratch, with these columns: ID, what it changes, target confirmed changed, result per commit. Code review mutates the test's logic. QA mutates the app. Each checks the log first. It keeps the overlap that confirms findings, and drops the duplicate write-ups.
6. **Change: QA owns full suite runs.** Code review and product run only the parts they need and read QA's results.
7. **Keep: the step 3 tooling** (`lib/pw.cjs`, `timeout`, ports per role) and one named final commit. Copy them into the brief for the next build unchanged.
8. **Keep: encoding spec exceptions exactly as worded, and recording each use** in the results. A wider exception hid a real bug at 320/200.
9. **Keep: the /showcase check after any design-system change.**
10. **Keep: skipping security when a step adds only a pinned devDependency**, with release confirming it.
11. **Drop: nothing.**

## Open questions for the owner

1. **QA4-7** (low, design call): at 320px with 100% text, the stacked employer table's padding went from 12px to 16px, so at RM 100,000 "Your employer RM 12,000.00" drops under its label. It's the designed fallback, with no split or overflow. Keep 12px on narrow phones at 100% text, or accept the drop?
2. **"RM5,000"** in §2's wife-deduction help, against §4.6's `formatRinggit` everywhere (PM4-4). The test now allows that one string. Is the wording right?
3. **§8, links inside a sentence:** add "Links inside a sentence are exempt (WCAG 2.5.8's inline exception)" at the next spec edit (DEV-4-1).
4. **What a person still has to check,** beyond #19's screen-reader items. Product lists:
   - forced colours (headless emulation proves nothing);
   - real phones at their largest text;
   - the on-screen keyboard over the take-home line and the sticky header;
   - ring contrast against both themes;
   - how the motion feels.

   Add them to #19, or a sibling issue?

## Carry-forwards

- QA4-7 and the "RM5,000" wording: with the owner.
- CR4-7, CR4-8 (the legend and the per-case set), CR4-12 and QA4-5: accepted as risks by the developer, with reasons in the table.
- CR4-13: in 287eed2, with code review for a focused re-check.
- #19: the manual screen-reader pass, plus question 4 if you agree.
- #18: unchanged, before any public deploy.
- The home-route chunk (+31 kB gzip) and the `ResultFigure` surface slot: noted, with no step.

## Addendum: release and the final re-check
- Code review re-checked 287eed2 (docs-only CR4-13 delta): satisfied, about 5k tokens.
- Release: ready, about 55k tokens. Security skip confirmed: `dist` is byte-identical with and without the e2e files. Each of the three planned commits passes the gates on its own.
- Release's process feedback:
  - **Change:** write the `dist` diff into the "devDependency only" rule as its proof.
  - **Change:** update a known-findings row when its verdict lands; CR4-13 lagged once. This matches proposal 2 (reviewers set "fixed").

## The owner's answers (6 Dec 2026)
"As suggested" on all items:
- QA4-7: the 16px inset padding is accepted.
- "RM5,000" stays as §2 writes it.
- The person-only checks are added to #19.
- All the retro's proposals are approved; they go into the next step's brief.
Committed as e62f5f9, eb7fdd6 and fc0970c (tree equals 287eed2), and pushed.
