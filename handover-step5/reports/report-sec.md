## Security review: SEO step 5, robots.txt and sitemap.xml (#32)

**Verdict:** I'm satisfied for release. There are no blockers and no should-fix items, only two nits.

**How I audited it.** The change is small: two generated text files built from a constant and the repo's own page registry, plus two `Cache-Control` rules. So I did a static read of the diff, the spec (#32, #27 §6.3/§6.4/§8/§9) and ADR-0002/0006. Then I ran one live build through `serve.sh` on port 4440, a hostile-registry script against the generators, and one platform positive control on port 4441. I didn't run Playwright. Both servers are stopped; `serve.sh HEAD` wasn't used, so there's no worktree to remove.

### Checks (tested unless marked assumed)

- **Headers (tested live with wrangler dev, both navigating and plain requests).**
  - `/robots.txt` and `/sitemap.xml` both answer 200 with all 8 security headers.
  - Every header value, CSP included, matches `/salary`'s byte for byte, and each appears once.
  - `Content-Type` is `text/plain; charset=utf-8` for robots.txt and `application/xml` for sitemap.xml.
  - With `nosniff`, a browser can't sniff either file into HTML. If someone navigates to the XML, it renders under the same CSP (`script-src 'self'`) and holds no attacker-controlled markup.
  - The missing charset on `application/xml` does no harm: the XML declaration says UTF-8 and both files are pure ASCII (`grep -P` for non-ASCII found nothing; `file` says ASCII).
  - The sitemap is well-formed (`xmllint --noout` passes).
  - The CSP line in `_headers` is untouched in the diff.
- **Caching (tested).**
  - `Cache-Control` is exactly `no-cache` on both files, `?x=1` included.
  - `no-cache` only means a shared or browser cache must revalidate (an ETag is sent). Both files are public and the same for every visitor, so nothing personal can be cached. There's no downside beyond one conditional request.
  - Wrong spellings (`/robots.txt/`, `/sitemap`, `/ROBOTS.TXT`) and `/showcase` get the 404 page with all 8 headers and `must-revalidate`. None is a soft 200.
- **What the files disclose (tested).**
  - robots.txt holds only `User-agent: *`, `Allow: /`, a blank line and the `Sitemap:` line. It has no `Disallow` lines, so it lists no hidden paths.
  - The sitemap's only `<loc>` is `https://finance.alserembani.com/salary`. Neither file mentions showcase, 404/not-found, devtools or localhost.
  - Positive control: the same `<loc>` extraction finds `/salary`, so the check can see a listed page.
  - `dist/` differs from the HEAD baseline only by `./robots.txt` and `./sitemap.xml`.
  - Structurally, the sitemap only lists registry entries that have a path. The production route tree ignores `^showcase$` (`vite.config.ts`), and `routeProblems` fails the build if an entry has no route. So `/showcase` can't get in without breaking the build. That last guard I read in the code; I didn't mutate it.
- **The `_headers` rule that later rules set only Cache-Control (static and live).**
  - Both new rules set only `Cache-Control`, and the e2e test "_headers sets exactly the expected headers" enforces that.
  - Positive control on port 4441, a copy of the built site with an extra `/robots*` rule setting `X-Frame-Options` and `Cache-Control: max-age=60`:
    - the response came back with `Cache-Control: no-cache, max-age=60` (joined with a comma);
    - it carried `x-frame-options: DENY` twice.
  - So the rule still matters, and it still holds in the real tree.
  - A side observation from a first control attempt: a second block with the **exact same path** (`/robots.txt`) silently replaces the earlier block, and `Cache-Control` fell back to the default `must-revalidate`. The live e2e check `cc == no-cache` on these two paths would catch that. Informational only.
- **XML and text injection (tested; script at `/tmp/claude-0/s/924583582311/scratchpad/s5/sec/hostile.test.ts`).**
  - I passed `sitemapXml` paths containing `]]>`, `<`, `&`, `"`, `'`, LF, CRLF plus a fake `Sitemap:` line, `</loc><loc>https://evil…</loc>`, `<!--`, `<?xml?>`, NUL, VT, `&amp;` and `//evil.example/x`. I also passed a hostile `dateModified` holding `</lastmod><loc>…`.
  - Result: the only element names in the output are `?xml`, `urlset`, `url`, `loc` and `lastmod`, with 14 `<url>` for 14 `<loc>`. No literal `]]>` survives, and there's no evil `<loc>`.
  - Positive control: the same payload without escaping does produce an evil `<loc>`.
  - `robotsTxt()` takes no registry input (only the `ORIGIN` constant), so a newline in a path can't inject a robots line.
  - **What's left (SEC-1):** escaping covers markup but not characters XML 1.0 forbids. NUL and VT pass through and make the XML not well-formed. A raw newline or space gives an invalid URL. `//evil.example` stays on our host (`https://finance.alserembani.com//evil.example/x`).
  - All of that is blocked only by `pages.test.ts`'s `/^\/[a-z0-9/-]*$/` path rule and the `dateModified` date check. Those run in vitest and CI, not in the build, so a build that skips tests could ship a broken sitemap. It could not ship an injected one.
- **Cloudflare's managed robots.txt (checked in Cloudflare's docs; the live file is not tested and belongs to #35).**
  - The docs say Cloudflare prepends its managed block when the origin's robots.txt answers 200, which ours does.
  - The repo's file has the same shape as Cloudflare's own example (`User-agent: *` … `Sitemap:`).
  - Under RFC 9309 a crawler obeys the group that names it, so `User-agent: *` + `Allow: /` can't override the managed block's named `Disallow: /` groups. Groups for `*` merge, and an extra `Allow: /` adds nothing. There's no conflict and nothing weakened. Assumed: that the deployed zone matches the docs.
- **Supply chain (tested).** `git diff` touches no `package.json`, `bun.lock` or `bunfig.toml`, and there are no new files. `bun audit` (bun 1.4.4): no vulnerabilities in 400 packages.
- **#27 §8 privacy (tested by reading and grepping).**
  - Both files are static text written with `writeFileSync`.
  - `seo-shells.ts` imports only `node:fs`, `node:path`, the vite type and the registry. It has no `fetch` or network module. Positive control: the same grep does match the word "fetch" in a comment on line 80.
  - `dist/` has no `google-site-verification` and no IndexNow.
  - I haven't checked the §8 no-network unit test; it belongs to the card generator (#33).

### Findings

- **SEC-1 (nit): the path and date rules aren't enforced at build time.**
  - Evidence: the hostile run above. `sitemapXml` passes NUL and VT through, which gives non-well-formed XML, and newlines, which give invalid URLs. Only `pages.test.ts` rejects them. The risk is low because the registry is repo-controlled code.
  - Suggested fix (optional): reuse the path regex in `routeProblems`, and the date check in `sitemapXml`, so the build itself refuses them.
- **SEC-2 (nit, docs accuracy, for #35): the setting name in `docs/deploy.md` §3 may be out of date.**
  - Evidence: the note names the setting **Instruct AI bot traffic with robots.txt** under Security → Bots. Cloudflare's managed-robots.txt page, through the docs tool (last updated 2 Nov 2026), describes **Bot Preference Sync**, driven by Search/Agent/Training policies, and prepends only when one of them blocks or disallows.
  - I couldn't open the full page: a direct fetch got a proxy 403, so I only had the docs search excerpt. The brief says the name was checked on 2026-12-06, so this may be two names for one setting.
  - Suggested fix: re-check the dashboard wording when #35 runs the live checks.

### Process feedback

- **What helped:**
  - `serve.sh` and `probe.sh` worked first time. The 8-header count in one line per request made the header audit quick.
  - The brief's "what changed / out of scope" split kept the review tight.
- **What wasted a little time:**
  - There's no helper for a positive control that mutates `_headers` in the built site. I copied `srv/site` by hand and started wrangler myself. A `serve.sh --site-only <dir> <port>` (serve an existing `site/` without rebuilding) would make header controls one line.
  - A first control with a duplicate exact path didn't test comma-joining, because the later block replaces the earlier one. Worth a line in the tools README.
  - The docs host is blocked by the proxy, so Cloudflare doc checks rely on the docs search tool's excerpts.
- **What to change:** add the site-only serve mode, and note in `docs/process/tools/README.md` that `_headers` blocks with the same path replace each other while overlapping patterns merge.

Nothing new to save to memory.