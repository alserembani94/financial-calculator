# QC checklist

The standing rules for each build step, merged from the retros in this folder (steps 1–5 and SEO steps 1–4). The coordinator reads this at the start of every round and puts the relevant lines into each brief. A retro that changes a rule changes it here too.

## Before building

- **Read the whole requirement:** the issue, its comments (including notes left by other issues' reviews), the issues it's blocked by, and the spec sections it names. Every comment that asks for something becomes a line in the brief and a test.
- **Test risky platform behaviour first:** when a step depends on Cloudflare or another third-party platform, try it in `wrangler dev` (or read the current docs) before writing the code or the tests. If the premise fails, stop and say so on the issue. Record every consequence the probe shows, not only whether the premise holds. Each one becomes a deliberate decision and a test.
- **Check library behaviour in the library's source** (`node_modules`), not from memory, before it becomes a design argument.
- **List what the change removes or renames** (files, build outputs, addresses), and grep the tests, config (e.g. Playwright's readiness URL) and docs for each one.

## While building

- **New root-level file:** add it to `files.includes` in `biome.json` *and* to the CI lint path list in `.github/workflows/checks.yml`.
- **Read a tool's output, not only its exit code:** "Checked N files", "ignored paths", the test count. A green run that skipped the file proves nothing.
- **A build plugin throws on a missing input** rather than quietly doing nothing.
- **A guard or a parser of generated code needs:**
  - fixtures for every shape already in the repo, taken from the generated file rather than invented;
  - one test on the real generated file;
  - a positive control (show it fails);
  - a test for each way it could wrongly pass.
- **Test each per-page requirement on every page,** at unit level where possible, so no mutation is left for e2e alone to catch.
- **Tests check the resolved output a person or crawler gets,** not the raw data.
- **Wording rules are also tested on copy the spec or brand already approves,** not only on hand-made bad examples.
- **A test that passes with and without the change is vacuous.** Fix the test before arguing from it.
- **Routing tests assert the matched route (`routeId`),** not only the pathname. After any in-app navigation the change creates, check the tab title and head too.
- **ADR acceptance text states only what was tested,** and how. A cost that was only reasoned about is labelled as such.
- **Before review, grep for what the change makes false:** phrases such as "single-page" and "fallback", removed file names and addresses, in docs, ADRs and comments. Reread an amended ADR end to end.
- **After posting or editing an issue, read it back** (`gh api … --jq .body`) to catch lost escapes and backslashes.
- Run the full CI set (types for root and `tests`, biome with CI's paths, vitest, build, route tree, `bun audit`, Playwright) before review, and again after the fixes, before release.

## Briefs for the reviewers

- **Name the spec's location exactly** (the GitHub issue, not the research doc) and the sections that matter.
- **Out of scope:** name the later issue and the exact behaviour it owns, and say what this change must still get right. A topic ("#38 owns titles") can hide a bug the change itself introduces.
- **Give the change summary and any deliberate decisions,** so reviewers judge them instead of rediscovering them. When the change parses generated code, quote the relevant generated lines and point to the generator's source.
- **One scratch folder per role** (`<scratchpad>/<step>/<role>/`). Nothing goes inside the repository.
- **One port per role.** Stop only your own server, by port or PID. Never `pkill -f`. Wait for the first successful fetch after "Ready on", not only the log line.
- **Reviewing in parallel never changes the shared tree:** QA mutates in its own copy of the repository, and a role that needs a build writes it to its own `--outDir`, never the shared `dist/`.
- **Paste tested commands, not instructions to improvise:** the helpers in `docs/process/tools/` (see its README), which cover:
  - the scratch copy (`tar` plus a `node_modules` symlink; there is no `rsync`);
  - the `wrangler dev` set-up;
  - a HEAD-equivalent server for comparisons;
  - `probe.sh` (status, the 8 security headers, `Cache-Control`, `Location`);
  - QA's mutation helper.
- **List the known harmless noise and the known traps.** For example:
  - wrangler's `Request.cf` stack trace;
  - waiting for a lazy chunk;
  - axe needs `bypassCSP` under the CSP;
  - sort with `LC_ALL=C`.
- **Say whether reviewers re-run Playwright** or rely on the coordinator's run.
- **Give a baseline for "nothing else changed":** build HEAD in a worktree, and hand over its `dist/` listing with hashes stripped, sorted with `LC_ALL=C`.
- **Say when the UI differs by width** (the Salary screen shows a summary card on phones and fields on desktop).
- Import `@playwright/test` and other packages by absolute path from the scratchpad; never copy scripts into the repository.

## Roles

- **All reviewers:** say which claims in the issue, ADR or brief you tested and which you assumed.
- **Code review:** correctness against the issue, leanness, test quality (vacuous tests, single-page checks), and whether earlier work is touched.
- **PM:** acceptance against the real thing (`wrangler dev` plus Playwright, screen by screen, both widths, and the tab title after in-app navigation), word for word against the spec.
- **QA:** golden path operating every control, edge cases, mutations, regression. Mutations:
  - use the shared helper: a plain string replace that must match exactly once, with a check that the tree is pristine afterwards;
  - a route mutation renames the file and regenerates the route tree;
  - each mutation tests one protection at a time;
  - say which test layer caught each one.
- **Security:** proportionate to the change.
  - Positive controls for "never happens" checks (show the check fires), and bypass attempts for any guard (show it can't wrongly pass).
  - A hostile-input build whenever registry values reach generated HTML.
  - Curl probes of encoded `//`, `\` and tabs whenever `_redirects` changes.
  - CI changes: ask whether CI gates the deploy.
- **Release manager:** starts on a frozen candidate, verifies the checks itself, and says why any e2e re-run is skipped. The report ends with one numbered list of owner items.
- **Process facilitator:** writes the retro, says which earlier actions held, and updates this checklist.

## After review

- Fix what the reviews ask in one pass, or record why a finding is accepted as a risk.
- Send re-checks as one diff since the last review, laid out like this:
  - the changed files at the top;
  - each hunk keyed to its finding id;
  - the exact rebuild and `wrangler dev` commands.
- The owner does a quick check after the release manager's report. Nothing is committed or pushed before that.
