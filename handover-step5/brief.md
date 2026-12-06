# SEO step 5: robots.txt and sitemap.xml (#32)

Repository: /home/user/financial-calculator, branch `claude/eloquent-bardeen-g6f6ng`. The change is
uncommitted on top of HEAD 1d72920; `git diff` is the whole change (6 files, no new files). Don't
edit the shared tree, build into its `dist/`, or run servers from it.

## The spec (read word for word)

- **#32:** `gh api repos/alserembani94/financial-calculator/issues/32 --jq .body`. It has no
  comments.
- **#27 §6.4** (robots and sitemap), §8 (privacy) and §9 (testing):
  `gh api repos/alserembani94/financial-calculator/issues/27 --jq .body`.
- Product rules: `CLAUDE.md`. Voice: `docs/brand.md`.

**Out of scope:**
- **Crawler choices** (Cloudflare's AI-training block, PetalBot, AI assistants) are zone settings
  the owner makes in #35, which also adds the live checks of `robots.txt`.
- **`/favicon.ico`** is #34: it still answers 404 by design.
- **`llms.txt` and `rules.json`** are later steps.
- **This step must still get right:**
  - the repo's `robots.txt` lines;
  - the sitemap's contents and shape;
  - both files' status, type and caching;
  - no CSP change.

## What changed

- **`seo-shells.ts`:**
  - `robotsTxt()` returns `User-agent: *`, `Allow: /`, a blank line, and `Sitemap:
    ${ORIGIN}/sitemap.xml`.
  - `sitemapXml(pages)` writes one `<url><loc>` for each entry that has a path and no `noindex`.
    It adds `<lastmod>` only from the entry's `dateModified`, escapes the XML, and throws if no
    page qualifies.
  - The plugin's `writeBundle` writes both files to `dist/`.
- **`public/_headers`:** `/robots.txt` and `/sitemap.xml` get `Cache-Control: no-cache`.
- **Tests:**
  - `tests/seo-shells.test.ts`:
    - the exact `robots.txt`;
    - the exact sitemap for the real registry;
    - a fixture covering noindex, no path and lastmod;
    - `&` escaping;
    - the throw when no page qualifies;
    - the plugin writing both files.
  - `src/seo/pages.test.ts`: a set `dateModified` must be a real `YYYY-MM-DD` day.
  - `e2e/headers.spec.ts` (wrangler block):
    - `/robots.txt` and `/sitemap.xml`: status, type and exact contents;
    - both added to the caching test, which also checks every security header;
    - `/sitemap.xml` removed from the list of 404 paths.
- **`docs/deploy.md` §3:** a note that the live `robots.txt` is Cloudflare's managed block
  followed by the repo's lines, and where the setting is: **Instruct AI bot traffic with
  robots.txt**, Security → Bots. Checked in Cloudflare's docs, 2026-12-06.

## Deliberate decisions

1. **The generators live in the existing build plugin (`seo-shells.ts`)**, next to the head shells,
   because they read the same registry. No new plugin.
2. **The sitemap has one line per element** (`<url>`, `<loc>`, `</url>`), with no `priority` or
   `changefreq`. No entry has `dateModified` today, so there is no `lastmod` yet.
3. **The build throws if the sitemap would be empty**, rather than ship one with no page.
4. **`Content-Type`:** Cloudflare's asset serving decides it: `text/plain; charset=utf-8` for
   `robots.txt`, and `application/xml` with no charset for `sitemap.xml`. The XML declaration
   says UTF-8, so the charset isn't missing. No `_headers` rule sets a type.
5. **Wrong spellings** (`/ROBOTS.TXT`, `/robots.txt/`, `/sitemap`) get the 404 page. Paths
   match files exactly (#31). Seen in the probe below.

## Platform probe, done before the tests (wrangler dev)

```
/robots.txt   nav/raw 200 hdrs=8/8 cc=no-cache ct=text/plain
/sitemap.xml  nav/raw 200 hdrs=8/8 cc=no-cache ct=application/xml
/robots.txt/, /sitemap, /ROBOTS.TXT   404, the not-found page, must-revalidate
```

## Checks already run on this tree

- `tsc -b` and `tsc -p tests`: pass.
- Biome on CI's paths: 130 files, one old info.
- vitest: 442 passed.
- Build: passes.
- Route tree: unchanged.
- `bun audit`: clean.
- Playwright: see below.

## Baseline

`/tmp/claude-0/s/924583582311/scratchpad/s5/baseline-head.txt` is HEAD's `dist/` with hashes
replaced by `-HASH.` and sorted with `LC_ALL=C`. The change adds exactly `./robots.txt` and
`./sitemap.xml`.

## Tested commands (docs/process/tools/README.md)

```bash
T=/home/user/financial-calculator/docs/process/tools
S=/tmp/claude-0/s/924583582311/scratchpad/s5
$T/scratch-copy.sh $S/<role>/repo                  # your own copy (QA)
$T/serve.sh /home/user/financial-calculator $S/<role>/srv <port>   # build + wrangler dev
$T/serve.sh HEAD $S/<role>/head <other port>       # HEAD, for comparison
$T/probe.sh <port> /robots.txt /sitemap.xml        # status, 8 headers, cache, type
$T/stop.sh <port>
node $T/mut.mjs $S/qa/repo <file> '<old>' '<new>'; $T/restore.sh $S/qa/repo   # QA mutations
```

After `serve.sh HEAD`, run `git -C /home/user/financial-calculator worktree remove --force
$S/<role>/head/tree-HEAD`.

**Known noise:** wrangler logs a harmless `Unable to fetch Request.cf` stack trace.

## Working rules

- **Your own scratch folder and your own port only** (given in your prompt). Stop servers only
  with `stop.sh <port>`.
- **Don't re-run the full Playwright suite**; the coordinator runs it. QA runs the e2e files its
  mutations need.
- **Say which claims you tested and which you assumed.**
- **Findings:** ids (CR-n, PM-n, QA-n, SEC-n), a severity (blocker / should-fix / nit),
  evidence, and a suggested fix. Say plainly whether you are satisfied for release once the
  blockers and should-fix items are dealt with.
- **End with "process feedback":** what helped, what wasted time, what to change. This is the
  first round with the shared helpers, so say how they worked.
