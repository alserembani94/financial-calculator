## PM acceptance: SEO step 5 (#32), robots.txt and sitemap.xml

**Verdict:** all five criteria of #32 are met on the served build. There is one should-fix in the deploy note (PM-2), and the owner needs to decide on PM-1. Once those two are dealt with, I'm satisfied for release.

### How I ran acceptance
These are crawler-facing files, so I accepted on what a client actually gets back: status, headers, body bytes and schema validity.
- I served the current tree with `serve.sh` on port 4410 and HEAD on 4411, then compared them with `probe.sh` and curl, sending the user-agent strings of the main crawlers.
- I validated the sitemap against the sitemap 0.9 schema, with positive controls.
- I compared the built `dist/` with the baseline.
- I opened both files in a real browser (Playwright, at 390 and 1280 wide) with a `securitypolicyviolation` listener and a console listener.
- I checked the deploy note against Cloudflare's current docs.

Evidence is in `/tmp/claude-0/s/924583582311/scratchpad/s5/pm/` (`robots.h`, `robots.body`, `sitemap.h`, `sitemap.body`, `xsd/`, `pw/csp.mjs`, `pw/*.png`).

### Acceptance criteria
1. **`/robots.txt` answers 200, `text/plain`, with the three lines and the origin from `ORIGIN`: met.**
   - It answers 200 as a navigation and as a plain request, with `text/plain; charset=utf-8`, `Cache-Control: no-cache` and all 8 security headers.
   - The body is exactly `User-agent: *\nAllow: /\n\nSitemap: https://finance.alserembani.com/sitemap.xml\n` (77 bytes; checked with `cat -A` and `od`: LF line endings, no BOM).
   - The origin comes from `absolute()`, which uses `ORIGIN`. There is no `Disallow` line.
2. **`/sitemap.xml` answers 200 with an XML type and lists exactly the indexable entries' canonicals: met.**
   - It answers 200 with `application/xml` and `no-cache`, and all 8 headers.
   - It holds one `<loc>`, `https://finance.alserembani.com/salary`, which matches the `/salary` page's `<link rel="canonical">` exactly.
   - It has no `lastmod`, `priority` or `changefreq`.
3. **Valid against the sitemap 0.9 schema's shape: met.**
   - `xmllint --schema` reports "validates".
   - Positive controls: a wrong namespace and a `url` with no `loc` both fail, so the check isn't vacuous.
   - Caveat: the egress proxy blocked www.sitemaps.org (403), so the schema I used is my own transcription of the official one, not the downloaded file. (Another role's `cr/sitemap.xsd` also exists in the scratch folder.)
4. **`/`, the 404 page and any `noindex` entry are not in the sitemap: met.**
   - `/` is a 302 to `/salary` and isn't listed.
   - The not-found entry has no path and is `noindex`; its page carries `<meta name="robots" content="noindex">` and isn't listed.
5. **No CSP change and no violation: met for the site itself, with one exception (PM-1).**
   - The CSP line in `_headers` is unchanged. The only `_headers` difference from HEAD is the two new caching rules.
   - `/robots.txt`, `/salary` and the 404 page show zero violations.

### What changes for a crawler (HEAD vs this change)
- **At HEAD:** `/robots.txt` and `/sitemap.xml` both answer 404 with the HTML not-found page.
- **Now:** they answer 200 as above. Everything else in the build is unchanged:
  - `salary.html`, `404.html` and `_redirects` are byte-identical to HEAD;
  - the `dist/` listing differs from the baseline by exactly `./robots.txt` and `./sitemap.xml`;
  - `/salary`, `/`, `/no-such-page` and `/favicon.ico` probe the same on both servers.
- Wrong spellings (`/robots.txt/`, `/sitemap.xml/`, `/sitemap`, `/ROBOTS.TXT`) still get the 404 page.
- Other behaviour: `HEAD` requests get 200, `If-None-Match` gets 304, a gzip request gets 200, POST gets 405, and `?x=1` still returns the sitemap.

What each crawler gets:
- **Google and Bing:** before, a missing robots.txt already meant "crawl everything", so what they may crawl doesn't change. What's new is an explicit `Allow: /` (scripts and styles included, for rendering) and a sitemap they can find from robots.txt, pointing at `/salary`, the canonical. Search Console and Bing Webmaster Tools can now be given the sitemap.
- **An AI assistant's crawler** (ChatGPT-User, Claude-User, Perplexity): locally it gets the same 200 bytes; I sent each of these user agents and the responses were identical. Live, it depends on the zone: with Cloudflare's managed setting on, Cloudflare puts its block above the repo's lines. Per #35, that block disallows AI-training crawlers (such as GPTBot and ClaudeBot), and AI assistants stay allowed. `wrangler dev` can't show the managed block, so that part is untested and stays #35's live check.

### Findings
**PM-1, should-fix (owner decision): Chrome shows 2 CSP violations when a person opens `/sitemap.xml`.**
- Evidence: Chromium's built-in XML viewer injects inline styles, and the site's `style-src` blocks them. That gives two `style-src-elem inline` violations plus console errors, and the tree renders unstyled (screenshot: `/tmp/claude-0/s/924583582311/scratchpad/s5/pm/pw/chromium_sitemap_xml.png`).
- It's the browser's own viewer, not the site's content. Crawlers never run it, and the CSP has no reporting address, so nothing is sent anywhere. The `/robots.txt` page itself shows no violations.
- Firefox and WebKit aren't installed here, so I couldn't check them.
- Suggested fix: don't change the CSP, since #32 says no change. Record it as an accepted known artifact, in the step's notes and in #35's live checklist, so nobody treats it as a regression later.

**PM-2, should-fix: the deploy note's settings location may be out of date.**
- The note says **Instruct AI bot traffic with robots.txt** (Security → Bots). Cloudflare's docs disagree with each other:
  - The settings index (`/security/settings/`) and the plan pages still use that name and path.
  - The feature page itself (`/bots/additional-configurations/managed-robots-txt/`, last updated 2 Nov 2026) says: Security → Settings, filter **Bot traffic**, then **AI Crawler and Agent access policies**, set Training to *Disallow*, and turn on **Enable Bot Preference Sync**.
- The feature page also says the managed content appears only when at least one policy blocks, and that it includes the Content Signals Policy, not only the training block.
- Suggested fix: name both labels, or link that docs page, and say "Cloudflare's managed lines (its AI-crawler rules and Content Signals)" instead of "managed block for AI-training crawlers". #35 should confirm what the dashboard actually shows.

**PM-3, nit: wording of the deploy note against docs/brand.md.**
- It meets the Docs section of #32: it says the live file is Cloudflare's block followed by the repo's lines, says where the setting is, and leaves the check to #35.
- It is British English, in sentence case, with no hype.
- But the second sentence runs to about 40 words, against "short sentences", and "managed block" isn't explained.
- Suggested fix: split it. For example: "Cloudflare can add its own lines for AI crawlers at the top. The live file is then those lines followed by the repo's."

### Tested vs assumed
**Tested:**
- every item under the acceptance criteria above;
- the two changed unit test files (56 passed);
- the `dist/` diff against the baseline;
- the Chromium behaviour.

**Assumed:**
- the full vitest, type, Biome and e2e runs (from the brief);
- Cloudflare's live prepending (#35);
- Firefox and WebKit behaviour;
- that the official XSD matches my transcription.

### Process feedback
- **Helped:** `serve.sh`, `probe.sh` and `stop.sh` worked first time, and their output was immediately usable. The baseline listing made "nothing else changed" a one-line diff.
- **Trap 1:** the brief's clean-up command names `tree-HEAD`, but `serve.sh` creates `tree-HEAD-`, because `tr -c` turns `echo`'s newline into `-`. Fix the brief or the script.
- **Trap 2:** servers listen on `127.0.0.1` only, so `curl localhost:…` can fail. Worth listing under known traps.
- **Trap 3:** sitemaps.org is blocked by the proxy. Vendor the XSD into `docs/process/tools/` so roles don't each transcribe their own (CR and I both did).
- **Wasted time:** the brief's "checked in Cloudflare's docs" claim didn't say which page. Briefs should cite the URL and its "last updated" date.
- **Checklist addition:** for any new non-HTML file, open it in a real browser under the CSP. That is how PM-1 surfaced; header checks alone missed it.

Servers on 4410 and 4411 are stopped, the HEAD worktree is removed, and the shared tree is untouched (the same 6 modified files).

### Possible memory items (learned in this session, not from memory)
- `serve.sh` names the HEAD worktree `tree-HEAD-`.
- Chromium's XML viewer trips this site's CSP.
- Cloudflare's managed robots.txt feature page now uses "AI Crawler and Agent access policies" and "Bot Preference Sync".

From memory, I used only the QC checklist note, which pointed me to `docs/process/qc-checklist.md`.