# Step 5 (#32): open decisions and chosen fixes (handover)

State: uncommitted on top of 1d72920 (branch claude/eloquent-bardeen-g6f6ng). Nothing committed or
pushed. Owner rule: commit only after the owner says "proceed" following the release manager's report.

## Checks already run on the change as reviewed (before any fix)
tsc -b and tsc -p tests pass; Biome 130 files, one old info (schema version); vitest 442 passed;
build passes; route tree unchanged; bun audit clean; Playwright 74 passed (3.9m).

## Decisions waiting on the owner
- **PM-1 (step 5):** Chrome's built-in XML viewer injects inline styles when a person opens
  /sitemap.xml, giving 2 `style-src-elem` CSP violations and an unstyled tree. Crawlers never run it;
  no report-uri, so nothing is sent. Options: accept and record it as a known artifact (in the step
  notes and #35's live checklist), or change the CSP (#32 says no CSP change). My recommendation:
  accept and record.
- **SEC-1:** two different items carry this id.
  - **Step 4 SEC-1 (carried over):** a typed or navigated /assets/ miss gets the 404 page with the
    one-year immutable cache (ADR-0006 amended, with a rollback caveat). Options: accept as
    documented, or add `run_worker_first` for /assets/* so worker/not-found.js answers every miss.
  - **Step 5 SEC-1 (nit):** sitemapXml escapes markup but passes NUL/VT/newline from a path. Only
    pages.test.ts (path regex /^\/[a-z0-9/-]*$/ and the date check) rejects them, in CI, not in the
    build. Can't inject, can only break well-formedness. Options: accept (registry is repo code,
    CI-gated) or reuse the path regex and date check in the build. I hadn't decided; leaning accept.
- **PM-4 (step 4, carried over):** whether the not-found page gets the footer disclaimer.

## Fixes I had chosen (not applied)
- **CR-1 = SEC-2 = PM-2 (should-fix):** rewrite the docs/deploy.md §3 robots.txt bullet. Cloudflare's
  managed robots.txt page (developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/,
  last updated 2 Nov 2026): the managed lines come from **Bot Preference Sync**: Security → Settings,
  filter **Bot traffic** → **AI Crawler and Agent access policies** → set Training to Disallow →
  **Enable Bot Preference Sync** → Save. Directives and the Content Signals Policy are prepended only
  when Sync is on and at least one of Search, Agent or Training blocks or disallows; otherwise the
  file is served unchanged. Training: Disallow also enables edge blocking. The settings index still
  shows the old name "Instruct AI bot traffic with robots.txt", so naming both or linking the page
  helps. Planned text: the live file is the repo's lines; with Bot Preference Sync on and a policy
  blocking, Cloudflare puts its own lines (AI-crawler rules and Content Signals) above them; the
  choices are made there, and #35 sets and checks them.
- **PM-3 (nit):** the same bullet, in short sentences (docs/brand.md), and explain "managed".
- **CR-2 (nit):** rename the e2e caching test title so it mentions robots.txt and the sitemap.
- **CR-3 (nit):** a comment that `'` isn't escaped in <loc> because the registry test limits paths.
- **CR-4 (nit):** `public/_headers` comment to "Generated at build (#32)"; the escape of
  dateModified is redundant but harmless (keep or drop).
- **CR-5 (nit):** add `/robots.txt/` (or `/sitemap`) to the e2e 404 list in the wrangler block.
- **QA-1 (should-fix, from QA's report, arrived after the above):** the path filter in sitemapXml has
  no test (mutation M2b, `absolute(page.path ?? "/")`, survives unit, tsc, build and e2e), because the
  fixture's only path-less entry is also noindex. Fix: add an indexable path-less entry to the fixture,
  e.g. `{ ...byId("salary"), id: "d", path: undefined, file: "d.html" }`. QA checked it catches M2b.
  I'd fix this.
- **QA-2 / QA-3 / QA-4 (nits):** the empty-sitemap throw is in writeBundle, so a failed build leaves a
  half-built dist/ (move the check to generateBundle); an invalid dateModified reaches <lastmod> (throw
  in sitemapXml); `'`, non-ASCII and spaces in <loc> aren't escaped or percent-encoded. QA notes CI
  doesn't gate the deploy (Workers Builds runs only `bun run build`), so unit-only rules aren't deploy
  gates. That strengthens step 5 SEC-1, QA-3 and QA-4 together. A cheap combined fix: check the
  registry's safe-path pattern and the real-day date in the plugin's generateBundle, which also covers
  QA-2. Not decided; I'd lean towards that one small guard over accepting.
- After the fixes: a since-review diff with the changed files listed at the top, re-checks by each
  role, then the release manager, then the facilitator retro (docs/process/qc-retro-seo-step-5.md)
  and checklist update.

## Process feedback gathered so far (for the retro)
- serve.sh/probe.sh/stop.sh worked first time for every role.
- serve.sh names the HEAD worktree `tree-HEAD-` (tr -c turns echo's newline into "-"); the brief's
  clean-up command says `tree-HEAD`. Fix the script (printf) or the brief.
- Servers listen on 127.0.0.1; `curl localhost:` can fail. Add to known traps.
- sitemaps.org is blocked by the proxy; CR and PM each transcribed the XSD. Vendor one sitemap.xsd
  into docs/process/tools/.
- Add `serve.sh --site-only <dir> <port>` for header positive controls on an existing site/.
- Tools README: `_headers` blocks with the exact same path replace each other; overlapping patterns
  merge (Cache-Control joined with a comma, headers repeated).
- Briefs citing docs must give the URL and its "Last updated" date (the brief's Cloudflare claim was
  wrong because it didn't).
- Checklist: open any new non-HTML file in a real browser under the CSP (that's how PM-1 surfaced).
- A "run a repo function" recipe (throwaway vitest file) would help.

## Scratch locations in the old container (not reachable from yours)
/tmp/claude-0/s/924583582311/scratchpad/s5/ : brief.md, baseline-head.txt (LC_ALL=C, hashes as
-HASH.), e2e.log, cr/ pm/ qa/ sec/ evidence.
