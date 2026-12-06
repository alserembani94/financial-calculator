# QA report: SEO step 5 (#32): robots.txt and sitemap.xml

**Verdict:** I'm satisfied for release once QA-1 (should-fix) is dealt with. Nothing is a blocker. Both files are served correctly, the Salary screen is byte-identical to HEAD, and every mutation is caught by at least one layer except one: dropping the path filter.

**Where I worked:** only in the copy at `/tmp/claude-0/s/924583582311/scratchpad/s5/qa/repo`, on ports 4420, 4500 and 4600. The shared tree is untouched (`git status` shows the same 6 modified files). At the end `restore.sh` printed **PRISTINE** and nothing was listening on any of my ports.

**How I tested:**
- `curl` against `wrangler dev` for what Cloudflare actually serves.
- `xmllint` for well-formedness and the schema.
- Calling `sitemapXml` and `robotsTxt` directly with registry fixtures.
- Real builds in the copy with extra routes and registry entries.
- One mutation at a time. For each: the full vitest suite, `tsc -b`, a vite build, then `E2E_PORT=4500 bunx playwright test e2e/headers.spec.ts`, then `restore.sh`.

The runner is `/tmp/claude-0/s/924583582311/scratchpad/s5/qa/scripts/muts.mjs`, and its log is `/tmp/claude-0/s/924583582311/scratchpad/s5/mutations.log`.

## 1. Golden path (tested)

- **`/robots.txt`:** 200, `text/plain; charset=utf-8`, `no-cache`, 8 of 8 security headers, both as a navigation and as a plain request. The body is exactly `User-agent: *\nAllow: /\n\nSitemap: https://finance.alserembani.com/sitemap.xml\n`.
- **`/sitemap.xml`:** 200, `application/xml`, `no-cache`, 8 of 8 headers. It lists one `<url><loc>`, `https://finance.alserembani.com/salary`, in the 0.9 namespace.
  - `xmllint` says it is well-formed.
  - It validates against a sitemap 0.9 schema I reconstructed: sitemaps.org is blocked by the proxy, so the real XSD couldn't be fetched.
- **CSP:** unchanged. `dist/_headers` differs from HEAD only by the two new `no-cache` rules.
- **Salary screen unaffected:**
  - `salary.html`, `404.html`, `_redirects` and `preferences.js` are byte-identical to HEAD's `dist/`.
  - The asset file names, hashes included, are identical, so their contents are too.
  - The headers spec's browser tests ("/ lands on the Salary screen under the policy" and the not-found pages) pass.
- **Dist listing against the baseline:** the only difference is the two added files, `./robots.txt` and `./sitemap.xml`.

## 2. Edge cases

**Fixtures (calling the functions directly):**

| Case | Result |
|---|---|
| Three indexable pages, one with `dateModified`, a noindex page with a path, the not-found page | 3 URLs; `<lastmod>` only on the dated one. Correct. |
| Only noindex pages, an empty list, or `[not-found]` | Throws "no page for the sitemap". Correct. |
| Invalid `dateModified` (`2026-02-30`, `06/12/2026`) | Written into `<lastmod>` as given. Only the registry unit test rejects it (QA-3). |
| `dateModified: ""` | No lastmod. |
| Path `"/"`, or the same entry twice | Both are listed. Uniqueness is the registry test's job. |
| `&`, `<`, `>`, `"` in a path | Entity-escaped. |
| `'` in a path | Not escaped (QA-4). |
| Non-ASCII (`é`, `日本`) or a space in a path | Written raw, not percent-encoded (QA-4). |

**Real builds in the copy:**

- **Two indexable pages, one dated, plus a noindex page with a path** (`/about`, `/hidden`, salary dated `2026-11-01`):
  - The sitemap is `/salary` with its `lastmod`, then `/about`; `/hidden` is left out.
  - It validates against the schema.
  - `/about` and `/hidden` are served with 200.
- **No indexable page** (salary set to noindex): the build fails with `seo-shells: no page for the sitemap`, exit code 1. However, `dist/` is left half-built (QA-2).
- **Paths `/a&b` and `/gaji-é`:**
  - The build passes; the registry's path rule is unit-only.
  - The sitemap lists `/a&amp;b` and the raw `/gaji-é`.
  - Cloudflare answers `/a&b` with a **307 to `/a%26b`**, and serves `/gaji-é` only as `/gaji-%C3%A9`.
  - So both sitemap URLs would be non-canonical. This is latent; see QA-4.
- **A path with `'`:** I couldn't test it in a build. TanStack's route generator fails on a file named `it's.tsx` before our code runs.

**What the protocol requires (my recollection; I couldn't fetch sitemaps.org):**
- Values are entity-escaped for `&`, `'`, `"`, `>` and `<`.
- URLs are percent-encoded per RFC 3986.

**Spellings and methods (curl on wrangler):**

| Request | Result |
|---|---|
| HEAD on either file | 200, same headers |
| POST, PUT, DELETE, OPTIONS | 405 |
| `?x=1` and `?a=b&c` | 200, same file |
| If-None-Match | 304 with `no-cache` |
| `Accept-Encoding: gzip` | Served gzipped |
| `/robots.txt/`, `/sitemap.xml/`, `/ROBOTS.TXT`, `/Sitemap.xml`, `/sitemap`, `/robots`, `/robots.txt%20`, `/sitemap.xml.gz`, `/sitemap_index.xml` | 404, the not-found page, `must-revalidate`, 8 of 8 headers |
| `/%72obots.txt` | 307 to `/robots.txt` |

This matches deliberate decision 5 in the brief.

## 3. Mutations

Each mutation was applied with `mut.mjs`, then `restore.sh` printed PRISTINE after it. "e2e" means `e2e/headers.spec.ts`.

| # | Mutation | Unit | tsc | Build | e2e | Caught by |
|---|---|---|---|---|---|---|
| M1 | Drop the noindex filter | FAIL (fixture test) | pass | pass | pass | unit only (the real noindex entry has no path) |
| M2a | Drop the path filter (`loc === undefined` removed) | **pass** | FAIL (TS2345) | pass | pass | tsc only |
| M2b | Drop the path filter, type-safe (`absolute(page.path ?? "/")`) | **pass** | pass | pass | pass | **nothing: survives (QA-1)** |
| M3 | Always add lastmod (build date) | FAIL (2 tests) | pass | pass | pass | unit only |
| M4 | Drop the escaping in `<loc>` | FAIL (`&` test) | pass | pass | pass | unit only |
| M5a | `Sitemap: /sitemap.xml` (relative) | FAIL | FAIL (unused import) | pass | FAIL (robots test) | unit, tsc, e2e |
| M5b | Add `Disallow: /assets/` | FAIL | pass | pass | FAIL (robots test) | unit, e2e |
| M6a | Stop writing `robots.txt` | FAIL (plugin test) | pass | pass | FAIL (caching test) | unit, e2e |
| M6b | Stop writing `sitemap.xml` | FAIL (plugin test) | pass | pass | FAIL (caching test) | unit, e2e |
| M7a | Drop the `_headers` rule for `/robots.txt` | pass | pass | pass | FAIL (caching test) | e2e only |
| M7b | Drop the `_headers` rule for `/sitemap.xml` | pass | pass | pass | FAIL (caching test) | e2e only |
| M8 | Sitemap `Cache-Control: public, max-age=86400` | pass | pass | pass | FAIL (caching test) | e2e only |
| M9 | Namespace 0.9 changed to 0.8 | FAIL | pass | pass | FAIL (sitemap test) | unit, e2e |
| M10 | Salary `dateModified: "2026-02-30"` (control for the new real-day test) | FAIL (4, incl. "salary dates its last change as a real day") | pass | pass | pass | unit only |
| M11 | Add `Content-Type: text/html` to the sitemap's `_headers` rule | pass | pass | pass | FAIL (`_headers` exactness, sitemap type) | e2e only |

On reading the e2e column: the wrangler block runs serially, so after its first failure the rest of the block is skipped. The test named is the first one that caught the mutation, not every test that would have.

## Findings

**QA-1 (should-fix): the path filter has no test.**
- **Evidence:** M2b passes unit, tsc, build and e2e. The fixture's only page without a path is `byId("not-found")`, which is also noindex, so the noindex filter removes it whatever the path filter does. The same holds for the throw test (`[not-found]`). #32 asks for a unit test showing path-less entries are left out, and this test doesn't show it.
- **Fix:** add an indexable entry with no path to the fixture, such as `{ ...byId("salary"), id: "d", path: undefined, file: "d.html" }`.
- **Checked:** with M2b applied, that fixture produces `<loc>https://finance.alserembani.com/</loc>`, so this fix would catch it (`/tmp/claude-0/s/924583582311/scratchpad/s5/qa/scripts/pathless.ts`).

**QA-2 (nit): an empty sitemap fails the build only after the files are written.**
- **Evidence:** with no indexable page the build exits 1, but its output folder still holds the assets, `salary.html`, `404.html`, `robots.txt` and Vite's `index.html`, and no sitemap. The plugin's own comment says checks run in `generateBundle` "so a failed check leaves no half-built dist/". This throw is in `writeBundle`.
- **Impact:** low. Workers Builds stops when the build fails.
- **Fix:** check that at least one page qualifies (or build the sitemap) in `generateBundle`.

**QA-3 (nit): an invalid `dateModified` doesn't fail the build.**
- **Evidence:** `sitemapXml` writes any string into `<lastmod>`; only `src/seo/pages.test.ts` rejects a bad date. CI's checks don't gate the deploy: Workers Builds runs only `bun run build` (`docs/deploy.md`, ADR-0006).
- **Today:** the new real-day test is vacuous on the real registry, because no entry has a `dateModified`. M10 confirms it does fire when one does.
- **Fix:** have `sitemapXml` throw on a `dateModified` that isn't a real `YYYY-MM-DD`, matching the plugin's habit of throwing on bad input.

**QA-4 (nit, latent): `<loc>` isn't fully protocol-safe for unusual paths.**
- **Evidence:**
  - `'` isn't entity-escaped. That is legal XML; `xmllint` validates it.
  - Non-ASCII characters and spaces aren't percent-encoded.
  - In a real build, `/a&b` is listed but Cloudflare answers it with a 307 to `/a%26b`; `/gaji-é` is listed raw.
- **Why it's latent:** these paths are excluded only by the registry unit test (`/^\/[a-z0-9/-]*$/`). The build accepted them.
- **Fix (optional):** assert the same safe-path pattern in the plugin, or encode the URL (`new URL(loc).href`) and also escape `'`. Otherwise, accept the risk with a comment.

**Small observation, out of scope:** a new page such as `/about` gets `public, max-age=0, must-revalidate` rather than `no-cache`, because `_headers` has rules only for `/salary`. The effect is equivalent. Worth remembering for #38.

## 4. Regression

- **Full unit suite in the copy:** 442 passed, the same count as the brief.
- **`e2e/headers.spec.ts` and `e2e/address.spec.ts` once, unmutated:** 29 passed (28 headers, 1 address), including the new robots and sitemap tests. The run built fresh into the copy's `dist/`.
- **Dist listing against the baseline:** only `./robots.txt` and `./sitemap.xml` added.

## Tested and assumed

**Tested:**
- Every row above.
- Status, type, caching and the 8 security headers for both files.
- Exact contents of both files.
- Schema shape, against the reconstructed XSD.
- No CSP change.
- Byte-identical shells and assets.

**Assumed:**
- **The real sitemaps.org XSD:** blocked by the proxy (403); the XSD I used is from memory and labelled as such.
- **The protocol's escaping rules:** from memory, not re-read.
- **The `docs/deploy.md` claim** about **Instruct AI bot traffic with robots.txt** under Security → Bots: Cloudflare's docs search returned nothing.
- **Live production behaviour,** including Cloudflare's prepended block: that is #35.

## Process feedback

**What helped:**
- `scratch-copy.sh`, `mut.mjs` and `restore.sh` worked well. The exactly-once match made every mutation unambiguous.
- Restoring after each mutation, with a PRISTINE check, gave confidence.
- The pristine check also caught a mistake of mine: after removing route files I had added by hand, `src/routeTree.gen.ts` was still regenerated with them, and `restore.sh` reported NOT PRISTINE.
- `serve.sh` and `probe.sh` were fast and their output was easy to read.
- The baseline listing made "nothing else changed" a one-line diff.

**What to change:**
- **Adding a file:** the helpers can mutate or rename a file but not add one. Edge-case builds need new route files, which I created and deleted by hand, then regenerated routes. Add `mut.mjs --add <file> <content>`, with `restore.sh` deleting added files and regenerating routes whenever anything under `src/routes` changed.
- **README note:** `serve.sh` builds to `<dir>/dist`, but the Playwright webServer always builds into the copy's own `dist/`. Fine inside a copy, but worth a line.
- **Serial e2e block:** the wrangler block stops at its first failure, so a mutation table's e2e column shows only the first test that caught it. Worth stating in the brief.
- **Schema check:** sitemaps.org is blocked by the proxy. If a schema check is wanted, keep a vetted copy of `sitemap.xsd` with the tools.

**What wasted time:**
- TanStack's route generator crashes on a route file name containing `'`, so that case can't be built.
- Otherwise none. The full mutation loop (unit, tsc, build, e2e) took about 50 s per mutation.

## Possible memory note

From this session (`docs/deploy.md` and ADR-0006): CI's checks don't gate the deploy. Workers Builds runs only `bun run build`, so anything enforced only by unit tests isn't a deploy gate. This bears on how findings are graded in future QA rounds.

## Files

- Mutation runner: `/tmp/claude-0/s/924583582311/scratchpad/s5/qa/scripts/muts.mjs`
- Mutation log: `/tmp/claude-0/s/924583582311/scratchpad/s5/mutations.log`
- Fixture script: `/tmp/claude-0/s/924583582311/scratchpad/s5/qa/scripts/fixtures.ts`
- Path-less fixture check: `/tmp/claude-0/s/924583582311/scratchpad/s5/qa/scripts/pathless.ts`
- Unmutated e2e log: `/tmp/claude-0/s/924583582311/scratchpad/s5/qa/e2e-baseline.log`
- Reconstructed schema: `/tmp/claude-0/s/924583582311/scratchpad/s5/qa/xsd/sitemap-reconstructed.xsd`
- Dist listing: `/tmp/claude-0/s/924583582311/scratchpad/s5/qa/listing.txt`