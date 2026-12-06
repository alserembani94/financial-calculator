# Quality check retro: SEO step 2

SEO step 2 moves the Salary screen to `/salary` (issue #29). `/` answers 302 to `/salary` through `public/_redirects`, with an in-app `beforeLoad` redirect behind it. Written by the process facilitator on 6 December 2026, for the owner to review.

**Sources:** the process feedback from code review, product (PM), QA and security; the coordinator's account of the round.

## Summary

The cleanest round so far: all four roles were satisfied on the first pass, with no blockers.

How the round went:
- **The coordinator checked the risky precondition first.** In `wrangler dev`, the `_redirects` rule beats the SPA fallback. Only then did it build and run full CI (65 e2e).
- Code review, PM, QA and security ran in parallel. **All four: satisfied, first round.**
- Should-fix and optional items went in afterwards. Full CI ran again (66 e2e). No re-review was needed.

The lesson of this round: **"it passes with or without the change" means the test is vacuous, not that the change is optional.** The coordinator's "leaving no `/` to go back to" test went back from history index 0, so it passed either way. The coordinator noticed this, but used it to argue for keeping `replace: true` rather than doubting the test. Code review read TanStack's source: redirects always replace.

## What worked: keep

- **Check the risky precondition before building.** PM called the wrangler-first gate the thing that made the round safe to review.
- **QA worked on a copy of the repo.** No collision in the shared tree (step-1 fix 4).
- **Briefs named the spec location and the owners of out-of-scope work.** Spec is GitHub issue #27, not `docs/research` (step-1 fix 7).
- **A concrete simulation route for PM:** `wrangler dev` plus Playwright. It worked.
- **Clear change summaries for reviewers.**
- **Security's e2e header spec already holds the invariants,** so the review was confirmation. `_redirects` is now pinned the same way as `_headers`.
- **Curl probes against `wrangler dev`** for encoded `//`, `\` and tab variants. About a minute; worth repeating whenever `_redirects` changes.

## What didn't work: fix

1. **A vacuous test was defended instead of suspected.** See the lesson above. **Change:** if a test passes with and without the change, the test is wrong until shown otherwise. Before library behaviour becomes a design argument, check it in the library's source.
2. **The brief's route mutation was a no-op.** "Change the route path" does nothing unless the file is renamed and the route tree regenerated. QA found this. **Change:** route mutations in the brief say "rename the file and regenerate routes".
3. **A unit test checked only the pathname.** It didn't check which route matched. QA added a `routeId` assertion. **Change:** routing tests assert the matched route, not just the URL.
4. **Scratch files collided or landed in the repo.**
   - Reviewers wrote at the scratchpad's top level and may have overwritten each other's files (QA's `mut.mjs`, `s27.md`).
   - Code review briefly created a scratch test inside `src/`, then deleted it.

   **Change:** one scratch folder per role (`<scratchpad>/<role>/`), never inside the repo.
5. **"No build output changes except X" was hard to judge.** Hashed file names change every build. PM built HEAD in scratch and diffed. **Change:** the coordinator supplies a baseline: a dist listing of HEAD with hashes stripped.
6. **The Salary screen differs by width.** Phone shows the summary card; desktop shows the fields. Acceptance scripts must handle both. **Change:** e2e helpers say which width they assume, and briefs mention width-dependent UI.
7. **Overlapping findings.** Code review and PM both found ADR-0006's stale clause. Minor; it cost little, and two finds confirm it. No change.

## Earlier actions: did they hold?

| Earlier action (SEO step 1) | Held? | Notes |
|---|---|---|
| Mutate on a copy, never the shared tree (4) | Yes | QA used a copy; no collision. |
| Commit the candidate to the backup branch first (4) | No | Not done. The copy approach replaced it. Drop unless a role needs a SHA. |
| Brief names spec location and later issues owning out-of-scope work (5) | Yes | #27 named as the spec. |
| Concrete route for PM to see output (5) | Yes | `wrangler dev` plus Playwright worked. |
| Re-checks send a diff (6) | Not tested | No re-review was needed. Carry forward. |
| Briefs name spec sections, risky tests, decisions; clear change summaries (7) | Yes | |
| "Holds §X" tests check resolved output (1) | Not tested | No registry work this round. |
| Approved-copy controls for wording rules (2) | Not tested | No wording rules changed. |
| Read back posted issues (3) | Not tested | No new issues posted. |

## Actions for the owner

Each is marked **keep**, **improve** or **drop**, with an owner role, and can be accepted or rejected on its own.

1. **Keep, coordinator: test the risky precondition in `wrangler dev` before building.** Name it in the brief.
2. **Improve, all roles (coordinator first): a test that passes with and without the change is vacuous.** Fix the test before arguing from it, and check library behaviour in its source.
3. **Improve, coordinator: brief one scratch folder per role** (`<scratchpad>/<role>/`), nothing inside the repo.
4. **Improve, coordinator: give a baseline for "unchanged output" checks.** A hash-stripped dist listing of HEAD.
5. **Improve, coordinator (brief) and QA (tests): routing specifics.** Route mutations mean "rename the file and regenerate routes"; routing tests assert `routeId`; briefs and e2e helpers note width-dependent UI such as the Salary screen.
6. **Keep, security: curl probes for encoded `//`, `\` and tab against `wrangler dev`** whenever `_redirects` changes; `_redirects` stays pinned in the e2e spec like `_headers`.
7. **Keep, QA: mutate on a copy.**
8. **Drop, coordinator: committing the candidate to a backup branch before review.** The copy replaced it. Bring it back only if a role needs a SHA.
9. **Keep, coordinator: re-checks send a diff** (carried forward, untested this round).
