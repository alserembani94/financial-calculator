# Quality check retro: SEO step 1

SEO step 1 is the page registry: `src/seo/pages.ts` and its tests, data only (issue #28). Written by the process facilitator on 6 December 2026, for the owner to review.

**Sources:** the process feedback from code review, product (PM), QA and security; the coordinator's account of the round. The release manager is still running; its feedback goes in the placeholder below.

## Summary

The process worked: two roles caught a real bug before release, and the fixes were re-checked quickly.

How the round went:
- The coordinator built it. Code review, PM, QA and security ran in parallel.
- **Code review and PM: not satisfied.** Two findings, found by both:
  - the not-found page's `og:title` resolved to "Petawang", but the spec says "Page not found";
  - the 2027 check rejected the brand's own "not yet law" wording, so it would have blocked copy the product rules allow.
- **QA: satisfied,** with test gaps found by mutation testing.
- **Security: satisfied.** Its only real finding wasn't in the code: #30's issue body had lost an escape sequence while it was drafted (`\u003c` rendered as `<`). The coordinator then found the same in #27.
- Fixes went in. Code review was satisfied and PM accepted on re-check. Release is doing the final check.

The lesson of this round: **a test that checks the raw data, or checks a rule against made-up inputs, can pass while the real output is wrong.** Both blocking findings had green tests. The not-found title was right in the entry and wrong once resolved. The 2027 check was tested against bad wording, never against wording the brand already approves.

## What worked: keep

- **A brief that names the spec sections, the risky tests and the deliberate decisions up front.** Code review said it knew where to look and what not to flag.
- **Exact strings in the issue, with §12's wording confirmed.** PM could check criterion by criterion against tests that were written the same way.
- **A mutation list taken from the issue.** QA hashed the files first and used a copy-back harness, so the code was restored exactly after each run.
- **A scoped security brief that named the later steps and the CSP.** The review stayed short, and reading #30 turned up the one real finding.
- **A re-check request that maps each change to its finding.** Code review said it made the re-check fast.
- **Release starting after the re-checks** (step 5's proposal 13): it's working on a frozen candidate.

## What didn't work: fix

1. **Tests checked raw entries, not resolved output.** The "holds §X's strings" tests read the registry entries directly, so the not-found fallback to "Petawang" was invisible to them. **Change:** a test that says it holds a spec string checks what the page actually gets (`cardFor(...)`), not the entry.
2. **A wording rule was tested only against wording it should reject.** The 2027 check blocked "not yet law", which is the brand's own label for proposals (CLAUDE.md, `docs/brand.md`). **Change:** every wording rule gets a positive control made from copy the spec or brand already approves. Keep one shared fixture of tricky wording (approved and rejected), and run the brand's samples against the test helpers as a standing check.
3. **Issue bodies lost an escape sequence when they were posted.** #30 and #27 both turned `\u003c` into `<`. The text is a spec, so a lost escape changes what the spec asks for. **Change:** after posting a drafted issue, read it back (`gh api repos/.../issues/N`) and compare it with the draft. #30's security review confirms the `</script>` test exists.
4. **QA moved `src/seo` aside while other roles were reading it.** No harm was seen, but a reviewer could have read a mutated or missing file. It happened because `src/seo` is untracked, so step 5's commit-based mutation runner (proposal 4) couldn't be used. **Change:** mutations run on a copy, never in the shared working tree. If the candidate isn't committed, the coordinator commits it to the backup branch first, so every role can build from a SHA.
5. **Some mutations didn't test what they claimed.** Mutating a pinned string makes the pinned test fail, but that proves nothing about the generic checks beside it. **Change:** a mutation for a generic check changes input the pinned tests don't cover.
6. **Lost runs on tooling.**
   - QA lost two runs to perl expanding `${}` inside mutation patterns.
   - PM's suggested `bunx tsx -e` route failed, because `src/breakdown` needs the json-pick Vite plugin.
   - vitest hides `console.log` unless run with `--silent=false`. Step 2 already noted this; it didn't reach this brief.

   **Change:** write mutations as small Node scripts, not perl one-liners. For data steps, the coordinator provides a ready `scripts/print-seo.ts` (run through vitest or Vite, not tsx) or a snapshot, so reviewers can see the resolved output. Add the vitest line back to the brief's Environment section.
7. **The spec's location was unclear, and its context was too long.** "Spec #27" meant the issue, not `docs/research/seo-strategy.md`; QA had to work that out. #27's whole body is long, and code review didn't know #33 covers the cards. **Change:** the brief names the spec by file or issue and section, and lists which later issues own what's out of scope.
8. **Re-checks were sent whole files.** **Change:** send a diff since the last reviewed commit, with the finding-to-change map.

## Earlier actions: did they hold?

Step 5's proposals aren't recorded as approved yet; this marks what was used anyway.

| Earlier action | Held? | Notes |
|---|---|---|
| Should-fail mutation per check (step 4, 1) | Partly | QA ran it and found gaps. Mutations on pinned strings didn't test the generic checks (fix 5). |
| Positive control per "never happens" check (step 4, 1) | No | The 2027 check had no control from approved copy (fix 2). |
| Re-check requests name only the delta (step 5, keep) | Partly | The finding map held. Whole files were sent instead of a diff (fix 8). |
| One shared mutation runner from a commit (step 5, 4) | No | `src/seo` was untracked, so QA edited the working tree (fix 4). |
| Mutation scripts are strict (step 5, 11) | No | Perl expansion cost two runs (fix 6). |
| Environment section in every brief (step 2, 3) | Partly | The vitest output line was missing (fix 6). |
| Search patterns and exact briefs (step 2, 4) | Mostly | Spec sections and strings were exact; the spec's location wasn't (fix 7). |
| Release starts on a frozen candidate (step 5, 13) | Yes | |
| Size reviews by what changes (step 2, 7) | Yes | Security was scoped short; PM ran because copy changes. |

## Actions for the owner

Each is marked **keep**, **improve** or **drop**, with an owner role, and can be accepted or rejected on its own.

1. **Improve, coordinator: "holds §X" tests check resolved output** (`cardFor`), and the implementer lists each spec-table row next to the test that holds it.
2. **Improve, QA (fixture) and code review (standing check): wording rules get approved-copy controls.** A shared fixture of tricky wording, approved and rejected, from the spec and `docs/brand.md`. Brand samples run against the test helpers each step.
3. **Improve, coordinator: read back every posted issue** and compare it with the draft, for lost escapes. Security confirms the `</script>` test in #30's review.
4. **Improve, QA: mutate on a copy, never the shared tree.** The coordinator commits the candidate to the backup branch before review, so every role builds from a SHA (step 5's proposal 4). Mutations are small Node scripts, and a generic check's mutation avoids the pinned strings.
5. **Improve, coordinator: a better brief for data steps.** Name the spec by file and section, list the later issues that own out-of-scope parts (such as #33 for cards), add the vitest `--silent=false` line, and ship a ready print script or snapshot of the resolved output.
6. **Improve, coordinator: re-checks send a diff since the last review,** with the finding-to-change map.
7. **Keep: briefs that name spec sections, risky tests and deliberate decisions;** exact strings in the issue; the mutation list from the issue; hashing before mutating; scoped security briefs.

## Release manager

*Placeholder: the release manager's feedback goes here when it arrives. Check:*
- *whether the final commit matches the re-checked candidate;*
- *whether the fixes for the not-found title and the 2027 check are in;*
- *any carry-forwards, including the #27 and #30 issue-body fixes.*
