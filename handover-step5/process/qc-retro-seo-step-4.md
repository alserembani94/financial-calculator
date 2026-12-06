# Quality check retro: SEO step 4

SEO step 4 (issue #31) makes unknown addresses real 404s. `wrangler.jsonc` switches to `not_found_handling: "404-page"`, `dist/index.html` is no longer shipped, and a build guard in `seo-shells.ts` fails the build when a route and the registry disagree. The not-found page itself (#25, a blocker that was still open) was built in the same round, as its own commit, with `caseSensitive: true` from a #31 comment. Written by the process facilitator on 6 December 2026, for the owner to review.

**Sources:** the coordinator's account of the round, the brief (`<scratchpad>/s4/brief.md`), and the process feedback from code review, product (PM), QA and security, from the first review and the re-check.

This is the first round run on `qc-checklist.md`.

## Summary

The first round in the SEO series with real should-fixes, and the first real re-check.

How the round went:
- **Before building, the coordinator found the open blocker.** It read #31, its comments and #25, and built #25 in the round rather than stopping.
- **It tested the risky premise first.** It tried `404-page` in `wrangler dev` before writing code, and the premise held. The same probe surfaced two consequences #31 hadn't named: `/index.html` becomes a 404, and `/404` stays at 200. Both are now deliberate decisions, pinned by tests.
- **It ran a vacuity check and a positive control.** It read TanStack's `caseSensitive` in its source. With `caseSensitive: false`, the case tests failed, as they should. A stray route made the build guard fail, as it should.
- **Four reviews in parallel, then one fix pass.** There were six should-fixes and a dozen nits or notes. Every one was fixed, documented, or sent to the owner, in one pass. The fixes went out as one diff keyed to the finding ids. All four re-checks were satisfied quickly. SEC-5, a new guard bypass found on the re-check, was fixed.

The lesson of this round: **a check written from imagined cases misses the real ones.** The guard's fixtures, the ADR's acceptance text and the out-of-scope note were each written from what the coordinator expected, not from what was in the repo or what was tested.
- The guard's fixtures were invented. They missed a route shape the repo already has (QA-2).
- The ADR claimed a cost that nobody had tested, and it was wrong (SEC-1).
- The out-of-scope note was broad enough to hide a bug this change introduced (PM-1).

## What worked: keep

- **The checklist-driven brief.** All four roles named the deliberate-decisions list as the most useful part. Three named the out-of-scope list. PM said the exact working rules meant set-up worked first time. No role rediscovered a decision. No server was killed by another role, and nothing collided in the tree.
- **Probing the platform first, and recording every consequence.** The `wrangler dev` probe confirmed the premise and turned two surprises into decisions before review. Nobody had to rediscover them.
- **A vacuity check and a positive control by the coordinator before review,** not left for the reviewers to do.
- **Reviewers tested claims rather than assuming them.** Security tested the ADR's "only that address in that browser" and showed it was wrong (SEC-1). QA's pristine-diff check caught its own tooling bug before it could pollute a finding.
- **A re-check diff keyed to finding ids.** All four called it the reason re-checks were fast.
- **Pointing at the generator source** (code review), so the parser could be judged against what TanStack actually emits.

## What didn't work: fix

1. **The tab title was wrong after following the not-found link (PM-1, QA-1).** After the link to `/salary`, the tab still said "Page not found". The app sets no head tags on client navigation, and the new link created exactly such a navigation. **Root cause:** the out-of-scope line said "#38 owns the tab title", which was broad enough to cover a bug this change introduced. Nobody checked the head after the new navigation. PM-5 is the case #38 does own: an in-app navigation to an unknown address. **Change:** out-of-scope lines name the exact behaviour a later issue owns, and say what this change must still get right. After any in-app navigation the change creates, check the tab title and head.
2. **Stale docs and a self-contradicting ADR (PM-2, CR-1, QA-3, SEC-3).** Three reviewers independently found the same stale ADR sentence. **Root cause:** the ADR was amended by adding text, and nobody grepped for sentences the change made false. Examples: "single-page", "fallback", "/index.html". **Change:** before review, grep the repo, ADRs included, for phrases the change makes false. Reread an amended ADR end to end.
3. **The guard's fixtures missed a route shape the repo already has (QA-2, CR-2).** A layout plus index route has a trailing-slash twin (`/guides/`). The guard wrongly failed on it, though `/showcase` already has that shape. There was also no unit test on the real generated route tree. **Root cause:** the fixtures were invented from expected shapes, not taken from the generated file. **Change:** a parser of generated code gets fixtures for every shape already in the repo, plus one test on the real generated file. The brief quotes the relevant generated lines.
4. **The guard could be bypassed (SEC-2, CR-3, then SEC-5).** The bypasses:
   - an entry file that didn't match its path;
   - a `200` rewrite counted as a redirect;
   - a double-quoted member silently dropped;
   - on the re-check, a `_redirects` rule with no destination, or one redirecting to itself.

   **Root cause:** the positive control only proved the guard can fail. Nobody listed the ways it could wrongly pass. **Change:** for any guard, list the ways it could wrongly pass and test each one. A positive control alone isn't enough.
5. **ADR acceptance text understated a cost (SEC-1).** A typed `/assets/` miss is cached as a 404 for a year, which breaks that file after a rollback. The ADR's "only that address in that browser" was reasoned, not tested. The fix is with the owner, and the risk is now documented. **Change:** an ADR's acceptance text states only what was tested, and says how. Reviewers say which claims they tested and which they assumed.
6. **Removing `index.html` broke local tooling mid-build.** `vite preview` stopped serving `/` and unknown paths. Playwright's readiness URL was `/`. The browser tests for `/` and unknown paths moved to `wrangler dev`, and two preview-only tests were removed. **Root cause:** the `wrangler dev` probe covered Cloudflare's behaviour but not the local tools that relied on the removed file. **Change:** when a change removes or renames an output file or address, grep the tests, config and docs for it before building. This is the same grep as fix 2, run earlier.
7. **Set-up friction the brief could have prevented.**
   - The brief assumed `rsync`, which isn't installed. The copy was made with `tar`.
   - QA's own backup-name encoding mangled `__root.tsx`. Its pristine-diff check caught it, but the helper was untested.
   - A HEAD-equivalent server had to be built by hand for the comparison.
   - Small, known traps cost time:
     - `sort` order needs `LC_ALL=C`;
     - axe in the browser needs `bypassCSP`;
     - the lazy chunk's wait briefly looked like a failure;
     - wrangler's `Request.cf` stack trace is harmless but alarming.
   - The brief didn't say whether reviewers should re-run Playwright.

   **Change:** the coordinator keeps tested helpers and pastes their exact commands into the brief:
   - the scratch copy: `tar` plus a `node_modules` symlink;
   - a HEAD-equivalent serve recipe;
   - a `probe.sh` that prints the status, the 8 security headers, `Cache-Control` and `Location`;
   - a mutation helper with its pristine-diff check.

   The brief also lists known harmless noise, and says whether reviewers re-run Playwright.
8. **The re-check diff was hard to scan.** It had no `diff --git` lines, so reviewers couldn't see which files had changed. **Change:** the re-check diff lists the changed files at the top and gives the exact rebuild and `wrangler dev` commands.
9. **Overlap.** Three reviewers found the stale ADR sentence. Two found the tab-title bug. Three gave the same note about a future page at `/`. It cost little, and agreement is confirmation. But all three overlaps came from things a pre-review grep or a check of the head after navigating would have caught. Fixes 1 and 2 cover it. No separate change.

QA-4 (a failed guard left a half-built `dist/`) was a nit and was fixed. It needs no process change.

## Earlier actions: did they hold?

| Earlier action (SEO step 3) | Held? | Notes |
|---|---|---|
| Read tool output, not exit codes (1) | Yes | The brief reported "130 files" and the test counts. No silent skips were found. |
| One port per role, stop by port or PID (2) | Yes | Kill by port was in the brief. No collisions, no `pkill`. |
| Per-page criteria on every page, at unit level (3) | Mostly | The not-found page was unit-tested at four addresses, and QA's mutations were all caught. But the guard had no unit test on the real generated tree (CR-2). |
| Issue comments named as requirements (4) | Yes | `/404` and `caseSensitive` from #31's comments were in the brief and tested. Reading #25 found the open blocker. |
| Mutation runner on a copy (5) | Partly | It ran on a copy, but QA's ad-hoc backup naming had a bug. The helper needs to be shared and tested (fix 7). |
| HEAD baseline, scratch folders, absolute imports (6) | Yes | All used, no problems. |
| Hostile-registry build (7) | Not applicable | No registry values reached generated HTML in a new way. |
| Test risky behaviour in `wrangler dev` first (8) | Yes | It also surfaced two consequences ahead of review. |
| Re-checks send a diff (carried since SEO step 1) | Yes | The first real use. It worked, and the format improvements are in fix 8. |
| Routing specifics: `routeId`, width (SEO step 2) | Yes | The not-found test asserts `routeId` after the link. The brief had a width note. |
| `_redirects` curl probes (SEO step 2) | Not reported | `_redirects` itself didn't change, but the guard now reads it. Security's bypass tests (SEC-2, SEC-5) covered the parsing. |

## Did the checklist help?

Yes. It got the round past every set-up failure of earlier rounds:
- no scratch collisions;
- no killed servers;
- no writes into the shared `dist/`;
- the spec, the comments and the decisions all in the brief.

Every reviewer's "what helped" names lines that came from it.

It had two gaps:
- **No rule on stale docs, on guards and parsers, or on untested claims.** Those caused every should-fix this round.
- **One rule was followed in a way that caused harm.** "Name the later issues that own out-of-scope work" produced a note broad enough to hide PM-1. The rule needs to say *exactly what* is out of scope, and not just *who* owns it.

Nothing on the checklist proved useless. Several rules weren't exercised this round: the hostile-registry build, approved-copy wording tests and reading back posted issues. They stay. Not using a rule in one round isn't a reason to drop it.

## Checklist changes made

- **Header:** now covers SEO step 4.
- **Not merged:** the release manager's rule on e2e re-runs and the new brief rule "say whether reviewers re-run Playwright" look alike, but they apply at different times, so both stay.
- **Before building:** "read the whole requirement" now includes the issues it's blocked by. "Test risky platform behaviour" now says to record every consequence the probe shows, not only whether the premise holds. New rule: list what the change removes or renames, and grep the tests, config and docs for each item.
- **While building:**
  - New rule: before review, grep for phrases the change makes false, and reread an amended ADR end to end.
  - New rule for build guards and parsers of generated code: fixtures for every shape already in the repo, one test on the real generated file, a positive control, and a test for each way it could wrongly pass.
  - New rule: ADR acceptance text states only what was tested.
  - The routing rule now also says to check the tab title and head after any in-app navigation the change creates.
- **Briefs:**
  - The out-of-scope rule is reworded to name the exact behaviour, and what this change must still get right.
  - New: quote the relevant generated-code lines and the generator's source.
  - New: paste tested helper commands (scratch copy without `rsync`, HEAD serve, `probe.sh`, mutation helper), list known harmless noise and traps, and say whether reviewers re-run Playwright.
  - The baseline rule now says to sort with `LC_ALL=C`.
- **Roles:**
  - All roles: say which claims were tested and which were assumed.
  - Security: test for bypasses, not only positive controls.
  - QA: use the shared mutation helper, and check the tree is pristine afterwards.
- **After review:** the re-check rule now spells out the format: one fix pass, a diff keyed to finding ids, the changed files listed at the top, and the exact rebuild and `wrangler dev` commands.
- **Dropped:** nothing.

## Actions for the owner

Each is marked **keep**, **improve** or **drop**, with an owner role, and can be accepted or rejected on its own.

1. **Improve, coordinator: grep for what the change makes false, before building and before review.** Grep for the removed files and addresses, and for phrases such as "single-page", "fallback" and "/index.html". Reread an amended ADR end to end.
2. **Improve, coordinator: out-of-scope lines name the exact behaviour, not a topic.** After any in-app navigation the change creates, check the tab title and head.
3. **Improve, coordinator and security: guards and parsers of generated code.** They need:
   - fixtures for every shape already in the repo;
   - one test on the real generated file;
   - a positive control;
   - a test for each way they could wrongly pass.
4. **Improve, coordinator and all reviewers: claims are tested, not reasoned.** ADR acceptance text says what was tested. Reviewers report which claims they tested and which they assumed.
5. **Improve, coordinator: keep tested helpers and paste their commands into the brief.**
   - the scratch copy: `tar` plus a `node_modules` symlink;
   - HEAD serve;
   - `probe.sh`;
   - a mutation helper with its pristine-diff check.

   Since `docs/process` is git-ignored, the helpers could live there. They are build work for the coordinator before the next round, and aren't written yet.
6. **Improve, coordinator: the re-check diff format.** Changed files at the top, keyed to finding ids, with the exact rebuild and `wrangler dev` commands. Say whether reviewers re-run Playwright.
7. **Keep, coordinator: the deliberate-decisions list, the out-of-scope list and the exact working rules in every brief.**
8. **Keep, coordinator: the `wrangler dev` probe first, with a vacuity check and a positive control before review.**

The product items from this round aren't process actions, and the release manager's report carries them: the SEC-1 asset-cache fix and PM-4 (no footer disclaimer on the not-found page).
