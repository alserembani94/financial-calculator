# Quality check retro: SEO step 3

SEO step 3 (issue #30) adds a build-time Vite plugin that writes a per-page HTML head shell with JSON-LD. `YEARS` and `LATEST_YEAR` moved to `src/breakdown/years.ts` so the build config can import the registry. Written by the process facilitator on 6 December 2026, for the owner to review.

**Sources:** the process feedback from code review, product (PM), QA and security; the coordinator's account of the round.

## Summary

Another first-pass round: all four reviews passed in round one. Code review's verdict was "approve pending 4 should-fixes".

How the round went:
- **The coordinator checked how `wrangler dev` behaves before writing e2e tests.** It built a HEAD dist baseline (a file listing with hashes stripped) for PM, and gave each role its own scratch folder. QA worked in a copy of the repo.
- Code review, PM, QA and security ran in parallel. **All four passed in round one.**
- All should-fixes and most nits went in afterwards. Full CI ran again and passed: 417 unit, 70 e2e.

The lesson of this round: **read the tool's output, not its exit code.** The coordinator added `seo-shells.ts` to the CI Biome path list but not to `files.includes` in `biome.json`. Biome 2 ignores paths that aren't in `includes` and still exits 0. So "Biome passes" checked nothing for that file, and the file in fact failed `organizeImports`. Code review caught it by reading Biome's output.

## What worked: keep

- **The HEAD baseline listing.** It made PM's "only these files changed" check instant (step-2 fix 5).
- **Per-role scratch folders and the repo copy.** No file collisions in the tree (step-2 fix 4).
- **The mutation runner, with a guard that each mutation matches exactly once.** It made 8 mutations cheap (about 20 s each) and showed which layer catches what: unit or e2e.
- **A build with a hostile registry.** It checked escaping end to end, from registry to shell.
- **Library behaviour checked in `node_modules`.** Code review read Vite's plugin order and its preview fallback rather than assuming them.
- **Checking `wrangler dev` behaviour before writing e2e tests.**

## What didn't work: fix

1. **A lint pass covered nothing.** See the lesson above. **Change:** check what the tool reports ("Checked N files", ignored paths), not only that it exits 0. A new root-level file goes in both `files.includes` in `biome.json` and the CI path list.
2. **The plugin did nothing, silently, when `index.html` was missing.** It now throws. **Change:** build plugins fail loudly when an input they need is missing.
3. **Some acceptance criteria were tested on one shell only.** For example, the title count was checked on Salary alone. QA found two mutations that only e2e caught: M5 (`index.html` not written) and M8 (inline script). Unit tests were added for both. **Change:** a per-page criterion is tested on every shell, and each acceptance criterion has a unit test where one is possible.
4. **Security's cleanup broke PM's server.** Security ran `pkill -f workerd` across the machine and probably killed PM's `wrangler`. PM had two restarts, one with "runtime crashed". Security also rebuilt the shared `dist/`. PM learned to kill by port. **Change:** each role gets its own port, and stops only its own process, by port or PID. A role reviewing in parallel builds into its own scratch `--outDir`.
5. **A comment from #29's review on #30 was easy to miss.** It said other spellings shouldn't get a canonical. Code review asked for issue comments to be named in the implementer's requirements as well. It is now locked by an e2e test. **Change:** briefs list the issue's comments that are requirements, not just the issue body.
6. **Copying a script into the repo root was blocked** by the auto-mode classifier. The workaround works: import `@playwright/test` by absolute path from the scratchpad. **Change:** briefs give that pattern, so no role tries to write into the repo.

## Earlier actions: did they hold?

| Earlier action (SEO step 2) | Held? | Notes |
|---|---|---|
| Test the risky precondition in `wrangler dev` first (1) | Yes | Probed before the e2e tests were written. |
| A test that passes with and without the change is vacuous; check library source (2) | Yes | Code review confirmed no vacuous tests and read Vite's source. |
| One scratch folder per role (3) | Yes | No collisions. |
| Baseline for "unchanged output" checks (4) | Yes | PM's check was instant. |
| Routing specifics: rename and regenerate, `routeId`, width (5) | Not tested | No routing changes this round. |
| Security curl probes when `_redirects` changes (6) | Not tested | Not reported this round. |
| Mutate on a copy (7) | Yes | QA worked in a repo copy. |
| Drop the backup-branch commit (8) | Yes | Not needed; no role asked for a SHA. |
| Re-checks send a diff (9) | Not tested | No re-review needed. Carry forward. |
| Separate ports per role | Partly | Ports were assigned, but no rule said to stop processes by port only, so the `pkill` collision happened. |

## Actions for the owner

Each is marked **keep**, **improve** or **drop**, with an owner role, and can be accepted or rejected on its own.

1. **Improve, all roles (coordinator first): read the tool's output, not its exit code.** Look for "Checked N files" and ignored paths. Checklist for a new root-level file: `files.includes` in `biome.json`, plus the CI path list.
2. **Improve, coordinator (brief) and all roles: one port per role, stop processes only by port or PID.** Never use `pkill -f`. A role reviewing in parallel builds into its own scratch `--outDir`, never the shared `dist/`.
3. **Improve, coordinator and QA: test each per-page criterion on every page, and at unit level where possible.** Don't leave a mutation for e2e alone to catch. Build plugins throw on missing inputs.
4. **Improve, coordinator: name relevant issue comments (including those from other issues' reviews) in the implementer's requirements,** and lock each with a test.
5. **Keep, QA: the mutation runner with the exactly-one-match guard,** run on a copy.
6. **Keep, coordinator: the HEAD dist baseline and per-role scratch folders.** Add to briefs: import `@playwright/test` by absolute path from the scratchpad instead of copying scripts into the repo.
7. **Keep, security: a hostile-registry build** whenever registry values reach generated HTML.
8. **Keep, coordinator: test risky runtime behaviour in `wrangler dev` before writing tests.** Carry forward: re-checks send a diff (untested again); routing specifics and `_redirects` probes apply when those files change.
