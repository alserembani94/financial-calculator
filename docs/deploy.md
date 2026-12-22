# Deploying to Cloudflare

Petawang is a Cloudflare Worker named `financial-calculator` that serves the static build, deployed by Workers Builds from GitHub (ADR-0006). Where it's served, and with which settings, is in `wrangler.jsonc`; the build settings below live in the dashboard. Nothing here puts a Cloudflare token in the repository or in GitHub Actions: the Checks workflow only checks.

## Before the first deploy from this repo

- The commit to deploy is on `main`, and its Checks run is green.
- `main` is protected so Checks must pass (next section).
- That commit has `wrangler.jsonc`, `worker/index.ts` (built into `dist-worker/` by `bun run build`) and `public/_headers`. Without `_headers` the site has no security headers.

## Make Checks gate the deploy

Workers Builds deploys every push to `main` as soon as it lands; it doesn't wait for GitHub Actions. For the Checks workflow to stop a failing commit from going live, protect `main` on GitHub: **Settings → Rules → Rulesets → New branch ruleset**, target the default branch, turn on **Require a pull request before merging** and **Require status checks to pass** with both checks (`Types, lint, unit tests, build, audit` and `End-to-end (Chromium)`), turn on **Require branches to be up to date before merging** (so the commit Cloudflare deploys is the one Checks tested, and Checks needn't run the browser tests again on `main` when the files are the same), keep **Restrict deletions** and **Block force pushes** on, and leave the bypass list empty. Without it, Checks only reports.

## Data upkeep reminders

A second workflow, `.github/workflows/data-upkeep.yml` (#93), deploys nothing and checks nothing. Every Monday at 09:17 in Malaysia (01:17 UTC), and when run by hand from the Actions tab, it runs `data-upkeep.ts`: for each projection data file whose `nextExpected` day has come, it opens an issue naming the file, its source and what to check, unless an issue the workflow opened for that file is still open (an issue anyone else opens doesn't count). Its token can write issues and read the repository, nothing else. Try it without opening anything: `bun data-upkeep.ts --dry-run --today=2027-03-07`.

GitHub's "Events that trigger workflows" page (section `schedule`; read on 2026-12-07 from its source in the github/docs repository, so its "last updated" date wasn't readable) says:

- Scheduled workflows run only on the default branch.
- In a public repository, scheduled workflows are turned off automatically when the repository has had no activity for 60 days. This repository is public, so after 60 quiet days the reminders stop. **Actions → Data upkeep → Enable workflow** turns them back on.
- A scheduled run can be delayed at high load, which includes the start of every hour, and at very high load some queued runs are dropped. That's why the run is at 17 minutes past; a dropped run costs a week.

## 1. Build settings (dashboard, once)

In the Cloudflare dashboard, open **Workers & Pages → financial-calculator → Settings → Build**:

- **Git repository:** this repository, already connected.
- **Branch control:** production branch `main`; leave **Enable Preview Builds** unticked. Preview builds would publish every other branch at a public address.
- **Build command:** `bun install --frozen-lockfile && bun run build`
- **Deploy command:** `bun run deploy` (it runs `wrangler deploy` with the version pinned in `package.json`)
- **Root directory:** `/`
- **Build variables:**
  - `SKIP_DEPENDENCY_INSTALL` = `1`, so Builds doesn't run its own install first;
  - `BUN_VERSION` = `1.4.4`, the version `bun.lock` was made with.

**API token:** Builds can only use a user token, never an account token. By default it creates one that can edit Workers routes on every zone in the account, plus Workers scripts, KV and R2. Anything that runs during a build could use it, so narrow it. Go to **My Profile → API Tokens** (the **User API tokens** list), find the token Builds created (its name mentions Workers Builds or this Worker) and choose **Edit**:
  - **Account policy:** keep only **Account Settings – Read** and **Workers Scripts – Write**; remove the rest (KV, R2, Email Routing and so on);
  - **Zone policy:** keep only **Workers Routes – Write**, for *Specific zone → alserembani.com*, not all zones;
  - **User policy:** keep **Memberships – Read** and **User Details – Read**.

  A deploy that keeps the custom domain needs only Workers Scripts and, for that zone, Workers Routes. Don't narrow a token anything else uses.

  If the first deploy then fails to attach the custom domain, the build log says which permission is missing; add only that one.

The next push to `main` builds and deploys. The build log should show `bun install --frozen-lockfile`, then `vite build` twice (the pages into `dist`, then the Worker into `dist-worker`), then `wrangler deploy` reading the files in `dist` and uploading `dist-worker/index.js`.

## 2. What the first deploy changes by itself

`wrangler.jsonc` is the source of truth for these, so the first deploy from this repo sets them, whatever the dashboard shows today:

- the custom domain finance.alserembani.com stays attached;
- the `workers.dev` address and the per-version preview addresses are turned off;
- the Worker's request logs (observability) are turned off.

Afterwards, **Settings → Domains & Routes** should show only finance.alserembani.com, and **Observability** should be off. Change these in `wrangler.jsonc`, not in the dashboard: the next deploy would undo a dashboard change.

## 3. Zone settings (alserembani.com)

- **Network Error Logging:** turn it off. It makes browsers send reports about failed loads to Cloudflare (the `nel` and `report-to` headers), which ADR-0002 rules out.
- **Always Use HTTPS** (SSL/TLS → Edge Certificates): turn it on, so `http://` addresses redirect to `https://`. Today the site also answers over plain http, where someone on the same Wi-Fi could change the page.
- **HTTP Strict Transport Security (HSTS)** (SSL/TLS → Edge Certificates): leave it off. `_headers` sends the header; turning it on here too would send it twice.
- **Web Analytics:** leave it off. It injects a script, which the policy blocks and ADR-0002 forbids.
- Leave off Rocket Loader, Zaraz, Bot Management's JavaScript detections and any Transform Rule that touches these headers.
- **`robots.txt`:** the build writes the site's own: `User-agent: *`, `Allow: /`, `Disallow: /go/` (the prefilled links' redirects, #186) and the sitemap's address. Cloudflare can add its own lines above these. It does so only when **Enable Bot Preference Sync** is on and at least one of the Search, Agent or Training policies blocks or disallows. The settings are under **Security → Settings**: filter by **Bot traffic**, then open **AI Crawler and Agent access policies**. Cloudflare's settings index still links to it under its old name, **Instruct AI bot traffic with robots.txt**. Cloudflare's added lines are its rules for AI crawlers and its Content Signals Policy. With every policy set to allow, the live file is the repo's lines only. Setting Training to **Disallow** also blocks AI-training crawlers at Cloudflare's edge, not only in `robots.txt`; mixed-use crawlers are left out of that block. Which policies to set is chosen there, not in the repo; #35 sets and checks them. Source: [Cloudflare, robots.txt setting](https://developers.cloudflare.com/bots/additional-configurations/managed-robots-txt/), last updated 2 November 2026.

## 4. Check the live site

After each merge, `.github/workflows/live-check.yml` waits for Cloudflare to deploy it, then runs `bun live-check.ts`: statuses, types and every header in `public/_headers` for a handful of pages and files, the scripts and share cards those pages ask for, the plain 404s, the `/go/` redirects and http to https. A failed **Live site** run on `main` means the site isn't as it should be, or Cloudflare didn't deploy: see Rolling back below. Run it by hand from the Actions tab, or with `bun live-check.ts`. It doesn't open the site in a browser, so the console check at the end of this section is still yours after a change to hosting.

The same checks by hand:

```bash
curl -sI https://finance.alserembani.com/
```

```bash
curl -sI https://finance.alserembani.com/salary
```

```bash
curl -sI -H 'Sec-Fetch-Mode: navigate' https://finance.alserembani.com/no-such-page
```

```bash
curl -sI https://finance.alserembani.com/preferences.js
```

```bash
curl -sI https://finance.alserembani.com/assets/no-such-file.js
```

```bash
curl -sI https://finance.alserembani.com/og/nope.png
```

```bash
curl -sI https://finance.alserembani.com/favicon.ico
```

The prefilled links' redirect (#186): a 302 to `/salary` with `Cache-Control: no-store`. The second and third must not send you off the site (a 404, or a redirect to a path on this site that is a 404).

```bash
curl -sI https://finance.alserembani.com/go/salary
```

```bash
curl -sI https://finance.alserembani.com/go//example.com
```

```bash
curl -sI https://finance.alserembani.com/go/%2F%2Fexample.com
```

```bash
curl -sI http://finance.alserembani.com/
```

What each should show:

- `/`: status 200, `Cache-Control: no-cache`, and the `/*` headers. Since Malay launched (#114), `/` is a page whose script sends a person to `/salary` or `/ms/salary` by their saved language (#109). Before that it was a 302 to `/salary`.
- `/salary`: status 200; `/no-such-page`: status 404 (the not-found page, #31). Both with every `/*` header from `public/_headers` as written (one `Content-Security-Policy`, no `Content-Security-Policy-Report-Only`, no value joined twice with a comma). `/salary` has `Cache-Control: no-cache`; `/no-such-page` has Cloudflare's default `public, max-age=0, must-revalidate`. Cloudflare adds its own too, which are expected: `cf-ray`, `cf-cache-status`, `server`, `date`, `etag` and the like. No `nel` or `report-to` once Network Error Logging is off.
- `/preferences.js`: status 200, `Cache-Control: no-cache`.
- `/assets/no-such-file.js`: status 404, `text/plain`, `Cache-Control: no-store` (as `curl` sends it, not as a page navigation; typed into a browser it gets the not-found page, cached for a year, ADR-0006).
- `/og/nope.png`: the same as `/assets/no-such-file.js`: status 404, `text/plain`, `Cache-Control: no-store`, and no `Cross-Origin-Resource-Policy: cross-origin` (typed into a browser it gets the not-found page with `/og/*`'s headers, cached for a year, ADR-0006).
- `/favicon.ico`: status 200, an image type (`image/vnd.microsoft.icon` in `wrangler dev`), never `text/html`; `Cache-Control: no-cache`, as for the other icons and `/manifest.webmanifest` (#34).
- `http://finance.alserembani.com/`: status 301 with `location: https://finance.alserembani.com/`.
- One real file under `/assets/` (take a name from the page's source): `Cache-Control: public, max-age=31536000, immutable`.
- The share card in `/salary`'s `og:image` (#33): `image/png`, `Cache-Control: public, max-age=31536000, immutable` and `Cross-Origin-Resource-Policy: cross-origin`, each once.

Then open the site in a browser with the console open, use the Salary screen (type a salary, step Children, switch theme and motion), and confirm there are no Content Security Policy errors.

## 5. SEO at launch

Do this once the site is live, after §4 passes. Copy the boxes into #35 and tick them there. If a box can't be ticked, say why on #35. Anything that fails gets its own issue.

Never paste a URL holding a person's figures into any of these tools. Petawang has no such URL.

### Search tools (your accounts)

- [ ] Add the Google Search Console **DNS TXT** record for `finance.alserembani.com` in Cloudflare DNS, and verify. No meta tag, no HTML file, no Analytics or Tag Manager (ADR-0002).
- [ ] Add Bing Webmaster Tools, by importing from Search Console or by its own DNS record.
- [ ] Submit `https://finance.alserembani.com/sitemap.xml` in both. It lists `/salary`, `/epf`, `/socso`, `/eis`, `/pcb` and `/about`.
- [ ] In Search Console, run **URL Inspection** on `https://finance.alserembani.com/salary` (not `/`, which is a 302). Check the rendered page, the canonical Google chose, and that it's indexable.
- [ ] Leave IndexNow and Crawler Hints off, unless you decide otherwise. If you turn one on, note it in this file.

Search Console may report Cloudflare's Content Signals Policy lines in `robots.txt` as "Syntax not understood". Cloudflare says this has no effect.

### Crawlers (zone settings)

The settings are under **Security → Settings**: filter by **Bot traffic**, then open **AI Crawler and Agent access policies**, with **Enable Bot Preference Sync** on (§3).

- [ ] Keep Cloudflare's block on AI-training crawlers: the **Training** policy.
- [ ] Take PetalBot off the managed block, in `robots.txt` and at Cloudflare's edge. If the zone's settings can't exempt one crawler, say so on #35. The fallback (turning off the managed file and listing the training crawlers in our own `robots.txt`) would be a new issue, not done here.
- [ ] Keep AI assistants (ChatGPT-User, OAI-SearchBot, PerplexityBot and similar) allowed: the **Agent** policy.
- [ ] `curl -s https://finance.alserembani.com/robots.txt` shows Cloudflare's lines (its AI-crawler rules and its Content Signals Policy), then the repo's `User-agent: *`, `Allow: /`, `Disallow: /go/` and `Sitemap:` lines, and no `Disallow` for PetalBot.

### Headers and statuses

§4 already checks `/`, `/salary`, `/no-such-page`, `/favicon.ico` and the Salary card. Tick these from its output:

- [ ] `/` gives 200, and in a browser goes on to `/salary`, or to `/ms/salary` once Bahasa Melayu is chosen (#109, #114).
- [ ] `/salary` gives 200 with every security header and `Cache-Control: no-cache`.
- [ ] `/no-such-page` (with `Sec-Fetch-Mode: navigate`) gives 404 with every security header.

The Salary card's address comes from the page:

```bash
curl -sI "$(curl -s https://finance.alserembani.com/salary | grep -o 'https://finance.alserembani.com/og/[^"]*')"
```

- [ ] The Salary card's `/og/…png` (from the page's `og:image`) gives 200, `image/png`, the one-year `immutable` cache and `Cross-Origin-Resource-Policy: cross-origin`.
- [ ] `/favicon.ico` gives an image type.

Then the files that shipped after §4 was written:

```bash
curl -sI https://finance.alserembani.com/epf
```

```bash
curl -sI https://finance.alserembani.com/rules.json
```

```bash
curl -sI https://finance.alserembani.com/llms.txt
```

```bash
curl -sI https://finance.alserembani.com/sitemap.xml
```

```bash
curl -sI https://finance.alserembani.com/manifest.webmanifest
```

- [ ] `/epf` gives 200 with every security header and `Cache-Control: no-cache`, as `/salary` does. `/socso`, `/eis`, `/pcb` and `/about` should match.
- [ ] `/rules.json` gives 200, `application/json` and `Cache-Control: no-cache`.
- [ ] `/manifest.webmanifest` gives 200, `application/manifest+json` and `Cache-Control: no-cache`.
- [ ] `/llms.txt` gives 200, `text/plain` and `Cache-Control: no-cache`.
- [ ] `/sitemap.xml` gives 200, an XML type and `Cache-Control: no-cache`.
- [ ] The first deploy's build log has no `og-cards` error, and `wrangler deploy` reads the files in `dist`. The cards are drawn by resvg's native build, which must load on Cloudflare's builder. If it can't, the build fails there.

Known and accepted, so not a failure:

- Opening `/sitemap.xml` in Chrome logs 2 `style-src-elem` violations in the console, and the sitemap shows as a plain tree. Chrome's own XML viewer adds inline styles, and the CSP blocks them. Crawlers never run the viewer. The CSP stays as it is (#32, PM-1).
- A missing `/og/` address typed into a browser gets the not-found page, cached for a year (SEC-1, §4, ADR-0006). A preview asking for it gets the plain 404 that nothing caches.

### Markup and previews

- [ ] Schema Markup Validator (validator.schema.org) on `/salary`: the `WebSite` and `WebApplication` parse with no errors.
- [ ] Schema Markup Validator on `/epf`: the `WebSite`, `WebPage`, `Article` and `Organization` items parse with no errors.
- [ ] Once `publisher` is in (#39), re-run the [Schema Markup Validator](https://validator.schema.org/) on `/salary` and `/about`.
- [ ] Google's Rich Results Test (search.google.com/test/rich-results) on `/salary`: no errors. No rich result is expected.
- [ ] Rich Results Test on `/epf`: no errors.
- [ ] On the launch build (#114), check that Meta accepts `og:locale` `en_MY` and `ms_MY`: paste `/salary` and `/ms/salary` into Facebook's Sharing Debugger and confirm it raises no warning about `og:locale` or `og:locale:alternate`. #113 writes these tags, only on pages that have a Malay twin. If Meta rejects either, drop `og:locale` and `og:locale:alternate` from `headTags` (seo-shells.ts) rather than claim another locale. Note the answer on #35.
- [ ] Share `https://finance.alserembani.com/salary` and check the preview shows the title, description and card in:
  - [ ] WhatsApp, both the large preview and the small square thumbnail. In the square, the mark is visible. The crop cuts the wordmark and the headline; that's known, but check how much.
  - [ ] Telegram;
  - [ ] Facebook's Sharing Debugger (developers.facebook.com/tools/debug/);
  - [ ] LinkedIn Post Inspector (www.linkedin.com/post-inspector/);
  - [ ] X;
  - [ ] Slack;
  - [ ] iMessage.
- [ ] Share `https://finance.alserembani.com/epf` in one of these, and check it shows the EPF page's title, description and card.
- [ ] Share an unknown address, such as `https://finance.alserembani.com/no-such-page`, and check the preview shows "Page not found" and the default card. Facebook's Sharing Debugger may report a bad response code for it, because the page answers 404; that's expected if it still shows the title and card.

## 6. After a deploy that adds or changes an article

Each article has its own share card per language (#168). After the deploy that publishes a new article, or changes an article's title, description or card line, check its share preview in English and Malay. The first article is `https://finance.alserembani.com/articles/belanjawan-2027` and `https://finance.alserembani.com/ms/articles/belanjawan-2027`.

First, the card itself:

```bash
curl -sI "$(curl -s https://finance.alserembani.com/articles/belanjawan-2027 | grep -o 'https://finance.alserembani.com/og/[^"]*' | head -1)"
```

- [ ] It gives 200, `image/png`, the one-year `immutable` cache and `Cross-Origin-Resource-Policy: cross-origin`, as the Salary card does (§5). Repeat with the `/ms/articles/…` address.

Then share each address (English and Malay) and check the preview shows the article's own title, its description and its card, with the "Articles" or "Artikel" label and the card line, not the site's default card:

- [ ] **WhatsApp:** there's no debugger. Send the link in a chat with yourself (or a test group), and look at the large preview and the small square thumbnail.
- [ ] **X:** the Card Validator no longer shows a preview. Paste the link into a new post: the composer shows the card. Discard the draft, or post it from a test account.
- [ ] **Threads:** there's no debugger. Paste the link into a new thread: the composer shows the preview. Discard the draft, or post it from a test account.
- [ ] Optionally, Facebook's Sharing Debugger (developers.facebook.com/tools/debug/) shows what Meta's crawler reads from the page (title, description, `og:image`) and any warning. Meta doesn't say whether it refreshes WhatsApp's or Threads' previews, so it doesn't replace the checks above.

Platforms cache a preview the first time they see an address. If a preview shows the old title or card after a change, that's their cache, not the site: check the page's `og:` tags with `curl`, and note on the issue which platform still shows the old one. Never paste an address holding a person's figures; Petawang has none.

## What to send back to the developer

- The output of the `curl -sI` commands in §4 and §5, and the headers of one real `/assets/` file.
- Any console error from the browser check.
- If the build fails: the build log from the Worker's **Deployments** page.

Don't send API tokens, account IDs or anything from Cloudflare's account settings: none of it is needed.

## Rolling back

To take the Malay pages out of production without rolling back anything else, set `MALAY_LAUNCHED` to `false` in `launch-switch.ts` and merge: the next build leaves out the /ms pages, their cards and sitemap lines and the language switch, and `/` goes back to a 302 to `/salary` (#114).

In the Worker's **Deployments** page, pick an earlier version and choose **Rollback** (the last 100 versions can be rolled back to). Only the deployed version's files are served, and `/assets/` files are named by content while `/salary` is never cached, so a rollback takes effect on the next load; a page left open across it may need a reload. One exception: a browser that was sent to an `/assets/` address before that file existed keeps its cached 404 for it, and needs its cache cleared (ADR-0006).
