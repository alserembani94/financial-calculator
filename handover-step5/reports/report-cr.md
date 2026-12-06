## Code review, SEO step 5 (#32): robots.txt and sitemap.xml

**Verdict:** the change is correct, lean and well tested. One docs fix is needed (CR-1, should-fix). The other findings are nits. Once CR-1 is fixed I'm satisfied for release.

### How I reviewed it
- Read #32 and #27 §6.4, §8 and §9 word for word, then the whole `git diff` against `pages.ts`, `escapeHtml`, `_headers` and the existing `e2e/headers.spec.ts` checks.
- Made my own copy at `/tmp/claude-0/s/924583582311/scratchpad/s5/cr/repo` with `scratch-copy.sh`, built it, and read `dist/robots.txt` byte for byte and `dist/sitemap.xml`.
- Validated the sitemap with `xmllint --schema`. The proxy blocks www.sitemaps.org, so I couldn't download the real XSD. I used one I rebuilt from the 0.9 schema (`/tmp/claude-0/s/924583582311/scratchpad/s5/cr/sitemap.xsd`): `urlset` in the right namespace, `url+`, `loc` as anyURI of 12 to 2048 characters, `lastmod` as `xsd:date` or `xsd:dateTime`. That is an approximation of the official file, not the file itself.
- Wrote and ran a throwaway test (since deleted) that put a fixture with `& ' " < >` in a path and a `lastmod` through `sitemapXml`.
- Checked the docs note against Cloudflare's current docs.
- I did not start wrangler. Status, type and cache headers are taken from the brief's probe and the e2e tests the coordinator runs.

### Against #32, criterion by criterion
- **robots.txt 200, text/plain, three lines, origin from `ORIGIN`:** met. Tested: the bytes are exactly `User-agent: *\nAllow: /\n\nSitemap: https://finance.alserembani.com/sitemap.xml\n`. There is no Disallow, and the address is built with `absolute()`, so it comes from `ORIGIN`. The 200 and the type are assumed from the probe and the e2e test.
- **sitemap.xml 200, an XML type, exactly the indexable canonicals:** met. Tested: the output has one `<loc>`, `/salary`. The e2e test compares the served `loc`s with a list built from `PAGES`, so it isn't hard-coded.
- **Valid against the 0.9 schema's shape:** met. Tested: `xmllint` says "validates", for the real output and for the lastmod and escaping fixture.
- **`/`, the 404 page and noindex entries left out:** met. Tested: the not-found page has no path and is `noindex`, and `/` is not in the registry. The unit fixture and the e2e test both cover this.
- **lastmod only from `dateModified`, no priority or changefreq:** met. Tested: the fixture shows lastmod only where `dateModified` is set, and the unit test checks there is no priority or changefreq.
- **Caching `no-cache` and nothing else:** met. The two new `_headers` rules set Cache-Control only. The existing "_headers sets exactly the expected headers" test already accepts any extra rule that sets only Cache-Control, and the caching e2e test now checks both files have `no-cache` and all 8 security headers.
- **No CSP change:** met. The diff doesn't touch `/*`.

### Sitemaps.org 0.9 protocol
- **Required parts:** the XML declaration, `urlset` with the namespace, and a `url` with a `loc` for each page are all there. `lastmod` is optional and correctly left out today.
- **The 50,000-URL and 50 MB limits:** not relevant at this size.
- **`loc`:** absolute, the same protocol and host as the sitemap, and under 2,048 characters.
- **Escaping:** `&`, `"`, `<` and `>` are escaped. `'` is not (see CR-3).
- **lastmod:** must be in W3C Datetime format, and `YYYY-MM-DD` is a valid form of it. The new `pages.test.ts` test makes any `dateModified` that is set a real calendar day in that form. `xsd:date` accepts it.

### Leanness
The change fits in the existing plugin: two small pure functions and two lines in `writeBundle`. The throw on an empty sitemap is one line with one test. It goes beyond the spec, but it is cheap and reasonable. Nothing to cut that would matter.

### Test quality
- **Would each test fail without the change?** Yes. Without the change the unit imports don't exist.
- **Mutations, judged by reading the code (not run):**
  - Removing the noindex filter breaks fixture `c`.
  - A build-date lastmod breaks fixture `a`.
  - Dropping `writeBundle`'s writes breaks the plugin test and the e2e tests.
  - Dropping the `_headers` rules breaks the caching test: Cloudflare's default would be `public, max-age=0, must-revalidate`.
- **Real output, not just hand-made data:**
  - The unit test checks the exact sitemap for the real `PAGES`.
  - The plugin test checks that the written files equal the generator's output.
  - The e2e tests check the served robots body exactly, and the served sitemap's `loc` list against the registry.
  - Only `&` escaping and lastmod are tested on fixtures alone, which is what #32 asks for and is unavoidable today.

### Earlier work
- **Head shells and route guard:** untouched. The diff to `seo-shells.ts` only adds code, the shells are still written first, and `index.html` is still removed.
- **`_headers`:** the rule that later rules set only Cache-Control still holds, and its test still covers the new rules.
- **404 test:** `/sitemap.xml` was removed correctly. `/no-such-page`, `/favicon.ico` and `/index.html` still cover the 404 path.

### Findings

**CR-1 (should-fix): the `docs/deploy.md` note describes Cloudflare's older setup.**
- Cloudflare's managed robots.txt page (last updated 2 Nov 2026) now says managed directives come from **Bot Preference Sync**: Security Settings → filter **Bot traffic** → **AI Crawler and Agent access policies** → set Training to *Disallow* → turn on **Enable Bot Preference Sync** → Save.
- The block is prepended only when at least one of the Search, Agent or Training policies blocks or disallows. With every policy set to allow, the repo's file is served unchanged.
- The managed block also adds a Content Signals Policy comment block. Setting Training to Disallow also turns on edge blocking for training crawlers.
- "Instruct AI bot traffic with robots.txt" under Security → Bots survives only in the old-navigation mapping table.
- **Fix:** name the current location and setting. Say the block appears only when a policy blocks, and that it includes Content Signals. Optionally, note for #35 that Search Console may report "Syntax not understood" for Content-signal lines, which Cloudflare says has no effect.
- The brief says the note was checked on 2026-12-06. It still differs from the managed robots.txt page as of today.

**CR-2 (nit): the caching test's title is now out of date.** It still reads "…the page and preferences.js always checked". **Fix:** add robots.txt and the sitemap to the title.

**CR-3 (nit): `'` isn't escaped in `loc`.** `escapeHtml` doesn't escape `'`, but sitemaps.org lists it among the characters to escape (`&apos;`). The output is still valid XML, and `pages.test.ts` limits paths to `/[a-z0-9/-]*`, so nothing can reach it today. **Fix:** leave it, or add one comment that paths are limited by the registry test.

**CR-4 (nit): two small leftovers.**
- `escapeHtml(page.dateModified)` is redundant, since the date is already held to `YYYY-MM-DD`. Harmless.
- The `_headers` comment says "Generated from the page registry", but robots.txt is built from `ORIGIN`, not the registry. Suggested wording: "Generated at build (#32)".

**CR-5 (nit, optional): the wrong spellings aren't in an e2e test.** `/robots.txt/` and `/sitemap` answering 404 (decision 5) is only shown in the probe. Adding one of them to the 404 list would cost a single line.

### Tested vs assumed
- **Tested:** the build, the dist bytes, the schema check (against my rebuilt XSD), the escaping and lastmod output, the Cloudflare docs.
- **Assumed from the brief:** the wrangler statuses and types, `tsc`, Biome, vitest at 442, and Playwright.

### Process feedback
- **What helped:**
  - The brief was precise, and the out-of-scope list saved a lot of time.
  - `scratch-copy.sh` worked first time, `node_modules` linking included, and building in the copy was fast.
- **What wasted time:**
  - `seo-shells.ts` can't be imported with plain `node` (an extensionless import), so ad-hoc checks need a throwaway vitest file.
  - The sitemaps.org XSD is blocked by the proxy, so I had to rebuild it.
- **What to change:**
  - Keep a copy of `sitemap.xsd` in `docs/process/tools`, or allow the host.
  - Add a one-line "run a function from the repo" recipe to the tools README (a throwaway vitest file under `tests/`).
- **Docs checks:** "checked in Cloudflare's docs" claims should quote the page's "Last updated" date. CR-1 came from a page updated a month ago.
- **Unused:** I didn't need `serve.sh`, `probe.sh` or `stop.sh` this round, so I can't comment on them.

### For memory
Nothing new about the user.