# Malay at `/ms/`: the router, the page shells and the Worker

Researched 2026-12-07 for #75. **Research only:** no route, config, header or source file has been changed, and nothing here is a decision. It answers: how a `/ms/` prefix fits TanStack Router 1.170.46 and what it does to the generated route tree; how the page shells, sitemap, canonical links and the Worker would serve a second language; and what Google recommends for `hreflang`, `x-default` and language switching.

The product shape it assumes (from #75 and the map issue): English stays at the root, Malay lives at `/ms/<same English slug>` (`/ms/salary`, `/ms/epf`, …), a switch in the header moves between the two versions of the same page, and a saved choice is used **only** to send `/` to Malay. No other address ever redirects by language.

## The short answer

- **Three ways to give the router a `/ms` prefix.** (A) one optional `{-$locale}` segment in front of every route, (B) a second, static `ms/` folder of thin route files, (C) a router `rewrite` that strips `/ms` before matching. All three match `/ms/salary`. They differ in what else they match, in what `routeTree.gen.ts` lists, and in how much of `seo-shells.ts` and `titles.ts` keeps working.
- **Option A breaks two things here as it stands.** Without a `params.parse` guard, `{-$locale}` accepts any first segment, so `/xx/salary` and `/Ms/salary` show the Salary screen (X1). Its `fullPaths` are `'/{-$locale}/salary'`, which `routePaths()`/`routeProblems()` in `seo-shells.ts` would reject, and its route ids never equal the address, so `titleFor()` would give every page the not-found title (X2, R).
- **Option B fits the existing checks almost as they are.** The generator lists `/ms/salary` like any other path, so the registry check, the sitemap and `titleFor()` all work once the registry has Malay entries. The cost is one small file per page per language.
- **Option C keeps the route tree English-only** and keeps hrefs like `/about` working on Malay pages (the router adds `/ms` back), but the router's `location.pathname` is then `/salary` on `/ms/salary`, so titles, the build check and the language switch all need the public address instead (X3).
- **The host side is small whatever the router does.** Write Malay shells to `dist/ms/<slug>.html`; Cloudflare serves them at `/ms/<slug>`. A `dist/ms/404.html` becomes the not-found page for every missing `/ms/…` address, with a 404 (X4). One `/ms/*` rule in `_headers` covers caching. `_redirects` needs `/ms` and `/ms/` lines, and Cloudflare's `_redirects` can't read a cookie or a language at all (CF).
- **"Saved choice sends `/` to `/ms/`" doesn't fit today's `/`.** Cloudflare answers `/` with a 302 to `/salary` before any of the app's code runs, so nothing on the device can see the saved choice there. The options are an in-app redirect only, a small page at `/` that reads local storage, or a cookie read by the Worker. Each has a cost (§4).
- **Google:** a separate URL per language; every version lists every version, itself included, both ways; full `https://` URLs; ISO 639-1 language codes, optionally with an ISO 3166-1 region; `x-default` for the fallback; a canonical in the same language; links between versions instead of automatic redirects by language. Googlebot mostly crawls from US addresses without `Accept-Language`, so anything that varies by a saved choice is invisible to it (G1–G5).

## Sources and how they're cited

| Tag | Source |
|---|---|
| **[R]** | This repo at `origin/main` `b3b660f` (2026-12-07). |
| **[T]** | TanStack Router docs, `docs/router/guide/{internationalization-i18n,path-params,url-rewrites,route-masking}.md`, fetched from the tag `@tanstack/react-router@1.170.46` (the version pinned in `package.json`). The same files on `main` are byte-identical. |
| **[CF]** | `cloudflare/cloudflare-docs` at `production` `3ffd2189` (2026-12-07), `src/content/docs/workers/static-assets/`: `redirects.mdx`, `headers.mdx`, `binding.mdx`, `routing/advanced/html-handling.mdx`, `routing/static-site-generation.mdx`, `routing/worker-script.mdx`. |
| **[G1]–[G5]** | Google Search Central pages, **read only through search-engine excerpts**: developers.google.com and developers.google.cn were blocked by this session's proxy (see "Not reached"). Treat their wording as to be re-checked before building. G1 [Tell Google about localized versions of your page](https://developers.google.com/search/docs/specialty/international/localized-versions); G2 [Managing multi-regional and multilingual sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites); G3 [How Google crawls locale-adaptive pages](https://developers.google.com/search/docs/specialty/international/locale-adaptive-pages); G4 [How to specify a canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls); G5 the blog posts [How x-default can help you (2023)](https://developers.google.com/search/blog/2023/05/x-default) and [Creating the right homepage for your international users (2014)](https://webmasters.googleblog.com/2014/05/creating-right-homepage-for-your.html). |
| **[X1]–[X4]** | Experiments run for this note, described in [Experiments](#experiments). |
| **[S]** | `docs/research/seo-strategy.md` §4.7 (#27), which sketched `hreflang` for a later Malay site. |

## 1. How things work today [R]

- **Routes:** flat file routes in `src/routes/` (`salary`, `epf`, `socso`, `eis`, `pcb`, `about`), plus `index.tsx`, whose `beforeLoad` redirects to `/salary`. `router.tsx` sets `caseSensitive: true` to agree with Cloudflare's case-sensitive files. The production build writes its own route tree without the showcase to `.tanstack/routeTree.production.gen.ts` (`vite.config.ts`).
- **Page registry:** `src/seo/pages.ts` has one `PageEntry` per page: `id`, `path`, `file`, `title`, `description`, `og`, `jsonLd`, `dateModified`. `LANGUAGE = "en-MY"` is used for every JSON-LD `inLanguage`. `src/seo/titles.ts` holds the titles separately, so the app's entry chunk carries only titles; `titleFor(pathname, routeId)` gives the tab title after an in-app navigation and treats "route id ≠ address" as not found.
- **Shells:** `seo-shells.ts` takes the built `index.html` and writes one file per entry (`salary.html`, …, `404.html`), with `<html lang="en-MY">` hard-coded in `shell()`, the head tags from `headTags()` (title, description, canonical, Open Graph, theme colours, icons, JSON-LD), and a share card per page under `og/<id>.<hash>.png`. It deletes `index.html`. Before writing, it fails the build if a production route has no registry entry, or an entry has no route, or an entry's `file` isn't `<path>.html` (`routePaths()` reads the `fullPaths` union out of the generated tree; `routeProblems()` compares). It also writes `robots.txt` and `sitemap.xml` (one `<loc>` per indexable entry, no `hreflang`).
- **Host:** `wrangler.jsonc` serves `dist/` with `not_found_handling: "404-page"`; `worker/not-found.js` runs only for misses that aren't navigations and answers `/assets/` and `/og/` misses with a plain uncached 404. `public/_redirects` has one line, `/ /salary 302`, applied by Cloudflare before anything else. `public/_headers` has the `/*` security headers (CSP `script-src 'self'`, no inline script) and one `Cache-Control: no-cache` rule per page (23 path rules of Cloudflare's 100 [CF `headers.mdx`]).
- **On the device:** `public/preferences.js` reads `petawang-theme` and `petawang-motion` from local storage before first paint. The salary input is kept under `petawang-salary`. React Aria's `I18nProvider locale="en-MY"` wraps the app; `formatRinggit` and the education wording format numbers with a fixed `"en-MY"`. Links are plain `href` strings (`/salary`, `/${scheme}`, `/about`, `Wordmark href="/"`) that React Aria hands to `router.navigate({ href })`.
- **Decisions already on record:** separate URLs per language, never one URL that changes with `Accept-Language` or a saved preference; a saved choice may redirect a person on the device but never a crawler; every page lists all versions with `hreflang`; per-locale `og:locale`, share card and `<html lang>`; the registry grows a locale dimension [S]. Share cards are text-in-image only because each language gets its own (`docs/brief.md`).

## 2. The router

### 2.1 What TanStack Router offers [T]

- **Optional path parameters**, `{-$locale}`: "This single route matches `/about` (default locale), `/en/about`, `/fr/about`…". Absent, the param is `undefined`. The docs' i18n guide recommends it "to implement locale-aware routing without duplicating routes" (`internationalization-i18n.md`, `path-params.md` §Optional Path Parameters).
- **`params.parse` and `params.priority`** (`path-params.md` §Prioritizing Parsed Path Param Routes): a route whose `parse` returns `false` is skipped and matching goes on; "static routes still match before dynamic, optional, or wildcard routes".
- **URL rewrites**, the router's `rewrite: { input, output }` option: input turns the browser's URL into the router's, output turns it back; `<Link>` and `navigate()` apply the output rewrite; `location.publicHref` is the browser's URL, `location.href`/`pathname` the router's. The guide's i18n pattern reads the locale for the output rewrite from `localStorage`, and the Paraglide example adds an "offline-safe redirect" from a stored locale (`url-rewrites.md` Pattern 1; `internationalization-i18n.md`). Both would redirect by saved choice on every page, which #75 rules out; the pattern itself doesn't need storage (X3).
- **Route masking** isn't a fit: the masked address lives in `history.state` and "URLs are automatically unmasked when they are shared" (`route-masking.md`). A shared or crawled `/ms/salary` would be lost.

### 2.2 What each option does here

| | **A. `{-$locale}` segment** | **B. static `ms/` folder** | **C. `rewrite`** |
|---|---|---|---|
| Files | Move every route into `src/routes/{-$locale}/` | Keep `src/routes/*`; add `src/routes/ms/` with a `route.tsx` layout and one thin file per page, each rendering the same component with a language | Unchanged |
| `fullPaths` in `routeTree.gen.ts` (X2) | `'/{-$locale}/salary' \| '/{-$locale}/'…`; ids the same | `'/salary' \| '/ms/salary' \| '/ms' \| '/ms/'…` | English only |
| `/ms/salary` | matches, `locale: "ms"` | matches `/ms/salary` | matches `/salary`; `publicHref` `/ms/salary` |
| `/xx/salary`, `/Ms/salary` (X1) | **match the Salary screen** (`locale: "xx"`/`"Ms"`) unless every route has a `params.parse` that returns `false` for anything but `ms`; with it, not found | not found | not found |
| `/xx` (X1) | **matches the index route** without the guard | not found | not found |
| `seo-shells.ts` route check | `routePaths()` returns `/{-$locale}/salary`; `routeProblems()` fails the build. Needs to expand the param into both addresses itself | Works as it is; the registry needs a Malay entry per Malay route | Sees English routes only; the Malay shells need their own check against the English ones |
| `titleFor(pathname, routeId)` | route id `/{-$locale}/salary` never equals `/salary` or `/ms/salary`, so every page gets the not-found title: rewrite the comparison | Works; `BY_PATH` needs the Malay paths | `pathname` is `/salary` on `/ms/salary`, so the English title: read `publicHref` or the language |
| Hrefs in components | Must carry the locale (`params`, or a helper) | Must carry the prefix (a helper such as `localHref(lang, "/about")`) | `/about` on a Malay page goes to `/ms/about` automatically (X3) |
| The language switch | `params={(p) => ({ ...p, locale: … })}` [T] | a link to the other prefix | a link to the other language's address is rewritten back into the current language by `output` (X3: `href: "/salary"` from `/ms/salary` stayed on `/ms/salary`), so it needs `reloadDocument` or an output rule that knows the target |
| Knowing the current language | `params.locale` | under the `/ms` match, or the layout's context | `publicHref` starts with `/ms` |
| Typed links | Every `to` becomes `'/{-$locale}/…'` | Two sets of `to` values | Unchanged |

Notes on the table:

- A and B both need the not-found handling to know the language: in A from the param, in B from an `ms/` layout's `notFoundComponent`. In C the root's `notFoundComponent` has to look at `publicHref`.
- In B, `src/routes/ms/index.tsx` would redirect `/ms` to `/ms/salary` in the app, like `index.tsx` does for `/` today.
- Every option keeps `caseSensitive: true` meaningful only if `/Ms/…` doesn't match; A needs the `parse` guard for that.
- Unaffected by the choice: the React Compiler (no new patterns), code splitting (`autoCodeSplitting` splits per route file; in B the Malay files are a few lines each and import the same components).

## 3. The page shells, sitemap and canonical links

Whatever the router does, the build has to write a second set of shells. What changes in `seo-shells.ts` and `src/seo/` [R], checked against Google [G1–G4] and the host [CF, X4]:

- **Registry:** each `PageEntry` gains a language (`en`/`ms`) and a link to its counterpart (the same slug). A Malay entry has `path: "/ms/salary"`, `file: "ms/salary.html"` (which already satisfies `routeProblems()`'s `<path>.html` rule and `SAFE_PATH`), its own `title`, `description`, `og` strings and an `id` that names a card (`ms-salary`; `writeCards()` refuses anything outside `[a-z0-9-]`). `LANGUAGE` becomes per entry, so JSON-LD `inLanguage` follows. `writeFileSync` into `dist/ms/` needs the folder made first.
- **`shell()`** replaces `<html lang="en-MY">` with the entry's language (`ms-MY` or `ms`).
- **`headTags()`** adds, on every page of a pair, the same set: `<link rel="alternate" hreflang="en-MY" href="https://…/salary">`, `hreflang="ms-MY"` → `…/ms/salary`, and `hreflang="x-default"` → the English page. Each version lists itself and the other; full `https://` URLs; return links both ways [G1]. `ORIGIN` already makes them absolute.
- **Canonical:** each version stays its own canonical (`/ms/salary` → `/ms/salary`), never the English one: Google says to use a canonical "in the same language, or the best possible substitute language if a canonical page doesn't exist for the same language", and that a translated page isn't a duplicate [G1, G4].
- **Codes:** Google supports ISO 639-1 language codes, optionally with an ISO 3166-1 alpha-2 region [G1]. `en-MY`/`ms-MY` matches today's `LANGUAGE`; plain `en`/`ms` would also be valid and wider. Either way, `x-default` covers everyone else.
- **Sitemap or head:** Google accepts the annotations in the HTML head, in HTTP headers, or in the sitemap with `<xhtml:link rel="alternate" hreflang=…>` children listing every version, itself included [G1]. One method is enough. The head is already per page here; the sitemap would need the `xhtml` namespace in `sitemapXml()`. Either way the sitemap gains the Malay `<loc>`s, which `sitemapXml()` already handles once they're in the registry.
- **Open Graph:** `og:locale` (`ms_MY`) and `og:locale:alternate` [S]; whether Meta accepts `en_MY` is still unchecked (`docs/deploy.md`). Each Malay page gets its own card: `og-cards.ts` loads Fraunces and Inter's `latin` subsets, which cover Malay (no extra glyphs).
- **Not-found:** a Malay `404.html` written to `dist/ms/404.html` (see §4.1). `seo-shells.ts` requires one `not-found` entry today; it would need one per language.
- **Titles in the app:** `titles.ts` gains the Malay titles and `titleFor()` a language (A and C need a different comparison, §2.2). The in-app navigation also has to set `document.documentElement.lang`, which today only the shell sets: if the switch navigates inside the app, `<html lang>` and every head tag stay those of the page first loaded. A switch with `reloadDocument` gets the right shell instead.
- **`/rules.json`, `/llms.txt`:** English, as now; whether `llms.txt` lists Malay pages is a later choice.
- **Brand and wording checks:** `src/seo/wording-check.ts` and the registry tests check English words and lengths; Malay strings need their own list, and a native-speaker review [S].

## 4. The host: `_redirects`, `_headers` and the Worker

### 4.1 What the static host does with `dist/ms/` [CF, X4]

Tested with the repo's wrangler 4.170.0, the repo's `worker/not-found.js` and `not_found_handling: "404-page"`:

| Request (navigation) | Result |
|---|---|
| `/ms/salary` (file `ms/salary.html`) | 200, the Malay shell |
| `/ms/salary/`, `/ms/salary.html` | 307 to `/ms/salary` (Cloudflare's default `auto-trailing-slash`) |
| `/ms` with `_redirects` `/ms /ms/salary 302` | 302 to `/ms/salary` |
| `/ms/` with no rule | **404** (nothing at `ms/index.html`); `/ms/ /ms/salary 302` fixes it |
| `/ms/nope`, `/ms/a/b`, with `dist/ms/404.html` | 404 with **the Malay** `404.html` |
| `/nope`, `/msx/nope` | 404 with the English `404.html` |
| `/MS/salary` | 404 (paths are case-sensitive [CF `html-handling.mdx`]) |
| `/ms/404` | 200 with the Malay 404 page, as `/404` does today (accepted in ADR-0006 because it's `noindex`) |
| `/ms/x.js`, not a navigation | 404 with the Malay `404.html`; the script answers only `/assets/` and `/og/` |

Cloudflare documents this: with `404-page`, a miss gets "the contents of the nearest `404.html` file with a `404 Not Found` status" [CF `routing/static-site-generation.mdx`]. A `_headers` rule `/ms/*` with `Cache-Control: no-cache` applied to `/ms/`, `/ms/salary` and `/ms/nope`, but not to `/ms` (X4), so one rule covers every Malay page and stays far under the 100-rule limit. If a `dist/ms.html` existed, Cloudflare would serve it at `/ms` alongside the `ms/` folder (X4); with `/ms` redirected, it isn't needed.

### 4.2 Sending `/` to Malay from a saved choice

Today `/` never reaches the app: `_redirects` answers it with a 302 to `/salary` [R]. Cloudflare's `_redirects` can't condition on a cookie, country or language ("Redirect by country or language ❌", "Redirect by cookie ❌") [CF `redirects.mdx`]. So a saved choice can act at `/` only in one of these ways:

| | **R1. In the app only** | **R2. A small page at `/`** | **R3. A cookie, read by the Worker** |
|---|---|---|---|
| How | `src/routes/index.tsx`'s `beforeLoad` reads the saved language from local storage and redirects to `/ms/salary` or `/salary`. `_redirects` keeps `/ /salary 302` | Remove `/ /salary 302`; build a `dist/index.html` whose same-origin script (like `preferences.js`, CSP-safe) reads local storage and `location.replace`s to `/ms/salary` or `/salary`, with a plain link for no-script | The switch also sets a `lang=ms` cookie; `run_worker_first: ["/"]` lets the Worker answer `/` with a 302 to `/ms/salary` when it's present, `Vary: Cookie`, `Cache-Control: private, no-store` |
| Covers | In-app navigations to `/` (the wordmark on English pages, history). Not a typed or bookmarked `/` | Every visit to `/` | Every visit to `/` |
| Crawlers | See `/` → `/salary` as now | Run the script with empty storage, so English. The 2014 Google post says redirecting home pages should carry `x-default` and stay crawlable [G5] | No cookie, so English |
| Data on the device (ADR-0002) | Stays in local storage | Stays in local storage | **A cookie goes to the server on every request.** The Worker reads only that and stores nothing, but it's the first value from the device the server sees: needs an ADR amendment |
| Cost | Nothing new at the host | An extra HTML round trip and a script before the real page on every visit to `/`; `/` is a 200 again, so `routeProblems()`, `_headers` and `e2e/address.spec.ts` change; a flash unless the page is blank | The Worker runs for `/` (billable); its responses skip `_headers` [CF `headers.mdx`] (fine for a 302); per earlier research an array in `run_worker_first` turns off the navigation-only check for other misses (`docs/research/cloudflare-workers-hosting.md`, ADR-0006), so the new Worker must keep `worker/not-found.js`'s `/assets/` and `/og/` branch (X4's test Worker had none, and a missing `/assets/x.js` got `404.html`) |
| Later, when `/` gets its own page | Same | `/` becomes the English page; the script has to run before paint and replace it | Same |

All three keep "never a forced redirect for other pages". R1 is the only one that changes nothing at the host, but it doesn't meet "the saved choice sends `/` to `/ms/`" for someone typing the address.

## 5. Google's guidance, in brief [G1–G5]

- **Separate URLs per language**, not cookies or `Accept-Language`: Googlebot's default addresses "appear to be based in the USA" and it sends no `Accept-Language`, so a locale-adaptive page may not have every version crawled, indexed or ranked [G3]. Google says it also crawls from outside the US and with `Accept-Language` for pages it detects as locale-adaptive, but still recommends separate URLs with `hreflang` [G3].
- **No automatic redirects by perceived language.** "Avoid automatic redirection based on the user's perceived language. These redirections could prevent users (and search engines) from viewing all the versions of your site." Instead, "consider adding hyperlinks to other language versions of a page" [G2]. The header switch, as plain links, is that.
- **`hreflang`:** every version lists itself and all others; if X links to Y, Y must link back; full URLs with the scheme; ISO 639-1 plus optional ISO 3166-1 alpha-2 [G1].
- **`x-default`:** the fallback for languages not listed. It can be a language selector, a page that redirects, or "simply the version you consider default" [G5 2023]. Here the English page of each pair is the natural default; `/` matters only if it becomes a page (R2).
- **Canonical:** same language, or the best substitute; `rel="canonical"` carrying `hreflang` is ignored for canonicalisation [G4].

## 6. What each router option changes, in one list

- **A (`{-$locale}`):** move all route files; add a `params.parse` guard to every route (or the `{-$locale}` layout) so only `ms` matches; teach `routePaths()`/`routeProblems()` to expand `{-$locale}` into two addresses; rewrite `titleFor()`'s route-id check; hrefs and typed `to`s carry the param.
- **B (static `ms/`):** add `src/routes/ms/route.tsx` (sets the language, Malay `notFoundComponent`), `ms/index.tsx` (redirect), and one thin file per page; registry entries for each; a href helper; `titleFor()` works once `BY_PATH` has the Malay paths. A unit test can check that every English route has a Malay twin.
- **C (`rewrite`):** a `rewrite` in `router.tsx` whose output reads the current address, never storage; `titleFor()` and the not-found screen read `publicHref`; the switch uses `reloadDocument`; the build check for Malay shells is new code. In the app nothing else changes.
- **All of them:** Malay registry entries and strings; `shell()`'s `lang`; `hreflang` in `headTags()` (or the sitemap); a per-language `not-found` entry written to `ms/404.html`; `/ms` and `/ms/` in `_redirects`; `/ms/*` in `_headers`; `I18nProvider` locale per language (`formatRinggit`'s fixed `en-MY` gives the same `RM 1,234.50` in `ms-MY`; only dates differ, `7 Disember 2026`); one of R1–R3 for `/`; `e2e` cases for `/ms`, `/ms/`, `/ms/nope` and the switch.

## Open questions for the owner

1. Router: A, B or C (§2.2)?
2. `/`: R1, R2 or R3 (§4.2)? R3 needs an ADR-0002 amendment.
3. `hreflang` codes: `en-MY`/`ms-MY` or `en`/`ms`? In the head, the sitemap, or both?
4. Does the switch reload the page (right `<html lang>` and head every time) or navigate in the app (keeps typed input on screen, but the app must set `lang` itself)?
5. Malay copy review: who reviews titles, descriptions and cards?

## Experiments

Scripts and scratch installs were kept outside the repo, under `/tmp`. Not committed.

- **X1. Matching.** `@tanstack/react-router@1.170.46` from npm, code-based routes, `createMemoryHistory`, `caseSensitive: true`, `router.load()`, for `/`, `/salary`, `/ms`, `/ms/`, `/ms/salary`, `/xx/salary`, `/xx`, `/Ms/salary`, `/ms/nope`. Results as in §2.2. `/ms/` (trailing slash) produced no match in every option: the router normalises it, and the host redirects or 404s it first anyway.
- **X2. Generated tree.** `tsr generate` (router-cli 1.168, router-generator 1.169.1; the repo's plugin uses generator 1.167.46) on `src/routes/{-$locale}/{index,salary,about,epf}.tsx`: ids and `fullPaths` are `'/{-$locale}/about'`, `'/{-$locale}/'`, …, `to` is `'/{-$locale}'` for the index; route constants are named `Char123LocaleChar125…`.
- **X3. Rewrite.** Same package under happy-dom with the `browser` export condition (the server build makes `navigate()` a no-op). Input strips `/ms`; output adds it when the address now shown starts with `/ms`. From `/ms/salary`: `buildLocation({ to: "/about" }).publicHref` is `/ms/about`; `navigate({ href: "/about" })` lands on `/ms/about`; `navigate({ href: "/salary" })` lands on `/ms/salary`, not English. An output rule that always adds `/ms` left English addresses with no matches.
- **X4. Host.** wrangler 4.170.0 `wrangler dev --local`, `compatibility_date` 2026-12-01, `404-page`, the repo's `worker/not-found.js`, a `dist/` with `salary.html`, `about.html`, `404.html`, `ms/salary.html`, `ms/about.html`, `ms/404.html`, `_redirects` and `_headers` as in §4.1. Requests with `Sec-Fetch-Mode: navigate` unless noted. A second run used a Worker with `run_worker_first: ["/"]` reading a `lang=ms` cookie (§4.2 R3): with the cookie, `/` gave the Worker's 302 to `/ms/salary` with no `_headers` headers; without it, `_redirects`' 302 to `/salary`.

## Not reached

- **developers.google.com** and **developers.google.cn**: refused by the session's network proxy, so G1–G5 rest on search-engine excerpts of those pages, not the pages themselves. Re-read them before building.
- **GitHub API for `TanStack/router`**: not enabled for this session; the docs came from `raw.githubusercontent.com` at the release tag instead.
