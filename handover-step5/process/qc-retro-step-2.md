# Quality check retro: steps 1b and 2

Step 1b is the owner's decisions in the calculator (issue #13). Step 2 is the design-system changes (issue #15). Written by the process facilitator on 6 December 2026, for the owner to review.

**Sources:** the step 1b brief and its two reports (code review and QA); the step 2 brief, triage and five reports (code review, QA, product, security and release), with their re-checks and process feedback; the developer's account.

## Summary

Step 1b went as planned. It was a light review with two reviewers, a clear brief and no real findings. Both were satisfied in one round.

Step 2 worked, but it wasn't light. It took two rounds and four reviewers. The valuable part was the part we planned to shrink: product's check at 200% text found the layout bugs nobody else would have. Most of the friction was missing set-up in the brief, a review started while fixes were landing, and carry-forwards that weren't copied from one step to the next.

Step 1's changes mostly paid off. The backup branches, the shared brief and the triage format made re-checks and sign-off quick.

## What worked: keep

- **An exact brief for a small change.** Step 1b's brief gave the commit range, the expected test counts and an export recipe. Both reviewers said this left no room for judgement. Keep briefs this exact.
- **Reviewing from git, not the working tree.** Every reviewer named it as a help. The developer worked on step 2 while 1b was reviewed, and nothing got mixed up.
- **Each role owning its own list.** Security said it never had to wonder whether paste behaviour was its job. Keep the "who owns what" section.
- **A triage that maps each finding to its fix and its test.** Code review said this made the re-check a diff read, not a second review. Keep it.
- **The verdict table, the carry-forward list and a backup branch equal to the working tree.** The release manager said sign-off was mostly confirming, not rebuilding. Keep all three.
- **Product's scratch harness.** Product wired the components the way step 3 will. That found PM-S2-3, where a field controlled by its own live value broke typing. It would have been a step 3 bug.
- **Product's 200% text matrix.** It found PM-S2-1 (the stacked table clipped) and PM-S2-2 (the legend past the card). No other role tests this way.
- **Re-running the same scripts in the re-check.** QA re-ran its harness at two commits with the same results, which made the last fix (CR-12) cheap to confirm.
- **Ports per role.** Assigned for the re-checks (5291 to 5293). No clash after that.

## What didn't work: fix

1. **The lighter review wasn't lighter.** Step 2 changes shared components that step 3 builds on. It needed full reviews, and got them. The label "light" set the wrong budget, not the wrong work. **Change:** size each role by what the step changes in its area, not by the step's number.
2. **Reviews started while fixes were landing.** All three reviews ran against `8cff46f` while code review's fixes were going in. QA then wrote up two bugs that were already being fixed (QA-1 is CR-2, QA-2 is CR-1). The overlap did confirm both findings, but full write-ups of known bugs cost time. **Change:** a short "known findings" file in scratch. The developer adds one line per finding as reports arrive. Reviewers check it before a full write-up, and write a one-line pointer for a match.
3. **Carry-forwards fell through.** Step 1's list wasn't copied into step 2's triage. The SOCSO phases item missed a second step, and security's note on the home-route chunk was lost. **Change:** start each triage from the previous release's carry-forward list. Close each item or move it on.
4. **An amended commit wasn't noted.** The 1b reviewers saw `6db7508`. The release brief named `f1104bd`. The release manager had to find the difference (one comment) alone. **Change:** when a reviewed commit is amended or rebased, the triage says what changed and why no re-check is needed.
5. **The brief was missing set-up that every role had to rediscover.**
   - Playwright is at `/opt/node22/lib/node_modules/playwright`, not in the repo.
   - `console.log` from a test doesn't show in vitest here. Write to a file.
   - The symlinked `node_modules` makes fonts return 403 in Vite. This is the environment only, not a bug. Add `server.fs.allow`, or ignore it.
   - `gh issue view` is blocked. Use `gh api repos/.../issues/N`.
   - Give each role its own dev-server port from the start.

   **Change:** a standing "Environment" section in the brief template, with these lines.
6. **Small search and sizing hints were missing.** Code review in 1b wrote its own search for the removed codes. QA's first sweep was too big and had to be stopped. **Change:** the brief gives the search pattern for anything removed or renamed, and a rough size for any sweep.
7. **Undeclared imports had no owner.** `@internationalized/number` was imported but not declared. Code review and security both found it (CR-3, SEC-S2-1), and it showed only because the brief asked. **Change:** security owns dependencies, including imports not in `package.json`. The brief lists new imports as well as `package.json` changes.
8. **The bundle config was out of date.** It still pointed at `src/breakdown`, so security did a full build of both exports instead. See "drop" below.

## Useful, but not worth the cost: drop

- **The shared library-build config.** It helped in step 1, when nothing imported the module. In step 2 security went around it. From step 3 a route imports the module, so the normal build's chunk sizes before and after are enough.
- **200% text and narrow widths in QA's list.** Step 1's plan gave them to QA. Product's matrix did them better, and QA's own 200% notes were showcase-only and already there before step 2. Product owns layout at 200%. QA keeps behaviour.
- **Product's full matrix on every step.** Light and dark at 100% text found one note (dark contrast at 4.53:1, just above 4.5). The bugs came from the 200% runs. For later steps, run every width at 200% text, and one dark run per width.

Two things looked like waste but should stay:
- **Overlap between QA and code review.** Two findings were shared. With the known-findings file it costs one line, and it confirms the finding.
- **QA re-running at two commits for a one-field fix.** The scripts existed, so it was cheap. The release manager relied on it.

## Proposed for step 3

Each can be accepted or rejected on its own.

1. **Triage starts from the last carry-forward list.** Step 3's triage opens with release's ten carry-forwards, including SOCSO phases. Each is closed or moved on.
2. **Note amended commits.** If a reviewed commit changes before sign-off, the triage says what changed and why no re-check is needed.
3. **An "Environment" section in every brief.** Playwright's path, vitest output to a file, the font 403, `gh api`, and a port per role.
4. **Search patterns and sweep sizes in the brief.** A pattern for every removed or renamed name, and a rough size for any regression sweep.
5. **Security owns dependencies.** The brief lists new imports beside `package.json` changes. Code review only points to it.
6. **A known-findings file during round 1.** One line per finding, added by the developer as reports arrive. Reviewers check it before a full write-up.
7. **Size reviews by what changes.** Drop "light" and "full" as labels. For step 3, all four roles review in full, as planned.
8. **Product's harness and 200% matrix, product only.** Before the build, product wires the components as the screen will and looks for traps like PM-S2-3. After it, product runs the 200% matrix. QA drops 200% text.
9. **Drop the library-build config.** Use the normal build's chunk sizes, before and after.
10. **Reviewers report tokens used.** Next to "left out", so the budgets can be checked. Step 2's reports don't say how much they used.
11. **Optional: a permanent "controlled by live value" row in the showcase.** Product suggested it. It would keep PM-S2-3 covered after step 3. It's a small code change, so it's your call whether it goes into step 3.

## Open questions for the owner

1. **PM-S2-4** (the take-home figure smaller than its label at 200% text on a phone) is still yours. Release suggests deciding it in step 3, when the card is built.
2. **`docs/process/`:** these retros are untracked in the repo. Commit them as a separate `docs:` commit, or keep them out of the repo?
