# How the `/go/` redirect works on the Worker

Researched 2026-12-08 for #132 (map #129, prefilled links). **Research only: no app code, config, `_redirects`, `_headers`, robots.txt, test or ADR has been changed.**

The question: a prefilled link such as `/go/map#gross=8000&age=30` should land on `/map#gross=8000&age=30` (and `/go/ms/map#…` on `/ms/map#…`), so that Cloudflare's own request counts for `/go/…` give an anonymous usage signal. How does the Worker do that, does the `#…` survive, and what does it cost?

## Short answer

- **No Worker code is needed, and `run_worker_first` isn't needed.** `public/_redirects`, which the site already uses for `/` → `/salary`, answers before the assets and before the Worker, and redirect responses are static-asset responses: free, never invoke the script, and never count against the Workers free-tier request limit ([D1], [D3], [E1]).
- **`run_worker_first: ["/go/*"]` would break the existing not-found script.** With any array there, the Worker no longer runs for a missing non-navigation file: `/assets/missing.js` and `/og/missing.png` asked for by a page get `404.html` instead of `worker/not-found.js`'s plain `no-store` 404 ([E3]). That is the regression ADR-0006 already describes for `/og/*`, and it would undo #31 and #33. On top of that, `/go/*` requests would be billed Worker invocations that get 429 once the free daily limit is used up ([D3]). SEC-1 stands.
- **The hash survives because the browser keeps it, not because the server sends it.** The fragment is never sent in the request, so no server (Worker or `_redirects`) can see or copy it. When a `Location` has no fragment, the browser carries the original one over (RFC 9110 §10.2.2; Fetch's "location URL" step 4, [U]). Checked in Chrome 158 for 301, 302, 307 and 308, for a typed address, a clicked link and a script navigation ([E4]).
- **Use 302** (Cloudflare's default and what `/` already uses), with `Cache-Control: no-store` from `_headers`. 301 and 308 are cacheable by default, so a browser that has followed one may not ask again: repeat uses stop being counted, and an old WebKit bug reused a cached 301's fragment ([B2]). 307 works the same as 302 for a GET and has no advantage here.
- **List each page explicitly** (`/go/map /map 302`, `/go/salary /salary 302`, `/go/ms/map /ms/map 302`, `/go/ms/salary /ms/salary 302`) rather than a `/go/* /:splat` rule. The splat works ([E1]) but forwards any path, including `/go/MAP`, `/go/map/` (a second hop via `html_handling`'s 307) and `/go//evil.com` (now safe, but it was an open redirect until Cloudflare fixed it on 2025-08-15, [D4]). Explicit lines make every unknown `/go/…` a 404 and keep the counted paths meaningful. The Malay lines go in `_redirects`' existing "Malay pages" block so `launch-switch.ts` drops them from an English-only build.
- **Counting:** on this Free zone, the dashboard's HTTP Traffic tab has no per-path panel ([D5]), but the GraphQL Analytics API's `httpRequestsAdaptiveGroups` does, with `clientRequestPath` and `edgeResponseStatus`, for the **last 31 days only**, at most 30 days per query, and sampled at high volume ([G]). The live zone already shows `/` with status 302 there, so `_redirects` responses are counted per path ([G]). Anything older than 31 days is gone unless someone saves it.
- **The count is noisy:** chat apps fetch a link to build its preview, which counts as a use; `Disallow: /go/` keeps polite crawlers out but not preview fetchers. Treat the number as "links opened or previewed", not people.
- **`noindex` and robots.txt:** a redirect has no HTML, so `<meta name="robots">` can't apply. `Disallow: /go/` is enough on its own. An `X-Robots-Tag` header on the redirect would work ([E2]), but crawlers that obey `Disallow` never fetch the URL to see it, and adding it breaks ADR-0006's rule that every `_headers` rule after `/*` sets only `Cache-Control`. Leave it out. Adding `Disallow` means changing the current robots.txt test, which asserts there is no `Disallow` (spec #27 §6.4).
- **Can't be checked here:** Safari (iOS and macOS), Firefox, and the in-app browsers of WhatsApp, Instagram, Telegram and Messenger. All use WebKit or Chromium engines that follow the same specs, but the Meta apps send outbound links through their own link shims (extra redirects), and whether those keep a fragment can only be checked on real phones. See [Device checks still needed](#device-checks-still-needed).

## Sources and how they're cited

| Tag | Source |
|---|---|
| **[D1]** | Cloudflare docs, *Workers › Static assets › Redirects* (`developers.cloudflare.com/workers/static-assets/redirects/`, last updated 2026-08-25), read through Cloudflare's docs search on 2026-12-08. |
| **[D2]** | Cloudflare docs, *Workers › Static assets › Binding*, section `run_worker_first` (`…/workers/static-assets/binding/`). |
| **[D3]** | Cloudflare docs, *Workers › Static assets › Billing and limitations* (`…/workers/static-assets/billing-and-limitations/`, last updated 2026-11-12) and *Workers › Platform › Limits* (`…/workers/platform/limits/`). |
| **[D4]** | Cloudflare changelog, 2025-08-15, *Workers Static Assets: Corrected handling of double slashes in redirect rule paths* (`…/changelog/post/2025-08-15-static-assets-redirect-url/`). |
| **[D5]** | Cloudflare docs, *Analytics › Zone analytics* (`…/analytics/account-and-zone-analytics/zone-analytics/`). |
| **[D6]** | Cloudflare docs, *Workers › Static assets › Headers* (`…/workers/static-assets/headers/`). |
| **[G]** | Cloudflare GraphQL Analytics API on the live alserembani.com zone (Free plan), 2026-12-08: the `settings` node for the `httpRequests*` datasets, and one grouped query by path for finance.alserembani.com over the last 24 hours. Only which paths and status codes appear is used here, not the counts. |
| **[U]** | `undici` (the Fetch implementation in Node, bundled with wrangler 4.170.0), `lib/web/fetch/util.js`, `responseLocationURL`, which implements and quotes the WHATWG Fetch standard's "location URL" algorithm step by step. |
| **[R]** | RFC 9110 (HTTP Semantics), §10.2.2 Location and §15.4 Redirection; RFC 9111 (HTTP Caching) §4.2.2 heuristic freshness. Cited by section. The RFC Editor and WHATWG sites couldn't be opened from this session (network allow-list), so the wording below is from the RFCs as I know them, not re-read today; [U] and [E4] are the checks that were run. |
| **[B1]–[B3]** | WebKit Bugzilla 24175, 158420, 255924. bugs.webkit.org couldn't be opened from this session; what's said about them comes from search-result summaries only and is marked as such. |
| **[E1]–[E4]** | Local experiments, described in [Experiments](#experiments): wrangler 4.170.0 (the version pinned in `package.json`) `wrangler dev`, and Google Chrome for Testing 158.0.8127.88 driven by Playwright 1.63.0. |

## 1. Where a `/go/` request goes today and with each option

Today `wrangler.jsonc` has `main: worker/not-found.js`, `not_found_handling: "404-page"`, compatibility date 2026-12-01, and no `run_worker_first`. Cloudflare's order for a request is: `_redirects`, then the asset (with `_headers`), then, only for a miss that isn't a page navigation, the Worker script (ADR-0006).

### Option A: `_redirects` (recommended)

- "This file will not itself be served as a static asset, but will instead be parsed by Workers and its rules will be applied to static asset responses." Redirects "are always followed, regardless of whether or not an asset matches the incoming request." Static lines should come before dynamic (splat or placeholder) ones; the top-most match wins. Status codes 301, 302, 303, 307 and 308 are supported, default 302. Limits: 2,000 static and 100 dynamic rules, 1,000 characters per rule ([D1], [D3]).
- Caveat in [D1]: "Redirects defined in the `_redirects` file are not applied to requests served by your Worker code." That only matters if `/go/*` were sent to the Worker first; under Option A it isn't.
- "Requests to static assets are free and unlimited" ([D3]). A `_redirects` hit never invokes the script: in [E1] the test Worker stamps every response it touches, and no `/go/` redirect carried the stamp.
- "Redirects are applied before headers" ([D6]), but the `_headers` rules matching the *request* path are still added to the redirect response: in [E1]/[E2] the `/*` headers and a `/go/*` rule's headers were on the 302. So `/go/*  Cache-Control: no-store` works, and the 302 also carries the site's CSP and other `/*` headers, which is harmless for a body-less redirect.
- The query string is passed through (`/go/map?x=1` → `/map?x=1`, [E1]). The prefilled-link format doesn't use one, and nothing needs to be done about it.

### Option B: the Worker, with `run_worker_first: ["/go/*"]`

- `run_worker_first` can be `true` or an array of patterns; `!` patterns exclude, and exclusion wins ([D2]).
- Cost 1, billing: "When using `run_worker_first`, requests matching the specified patterns will always invoke your Worker script. If you exceed your free tier request limits, these requests will receive a 429 (Too Many Requests) response instead of falling back to static asset serving" ([D3]). The Free plan's daily request allowance is the limit that applies; a burst of shares could make prefilled links fail with 429 while the rest of the site keeps working.
- Cost 2, the not-found script stops running for misses. With `run_worker_first: ["/wgo/*"]` in [E3], a non-navigation request for `/assets/missing.js`, `/og/x.png` or `/nope` got `404.html` (HTML, no Worker stamp), whereas the same build without the array ran the Worker for `/assets/missing.js`. This matches what ADR-0006 recorded when `/og/*` was tried in the array. So Option B means either giving up the #31/#33 behaviour or running the Worker for every `/assets/` request, which is exactly the trade-off SEC-1 declined.
- Cost 3, headers: a Worker-made response doesn't get `_headers` ([E3]: the `/wgo/` 302 had none of the `/*` headers), so the Worker would have to set `Cache-Control` itself, and ADR-0006's single place for headers gets a second one.
- What B would buy: nothing the counting needs. The Worker can't see the fragment either, and with `observability` off (ADR-0002) it logs nothing, so the count still comes from zone analytics, the same as Option A.

### Option C: a zone Redirect Rule or Bulk Redirect

Possible ([D1] mentions Bulk Redirects), but it lives in the dashboard, not the repo, which ADR-0006 avoids ("the repo is the source of truth"). Not needed.

## 2. Does the `#…` survive?

**What the specs say.**

- The fragment is not part of the request. The request target sent to the server has no fragment (RFC 9110 §7.1), so neither Cloudflare nor any Worker ever has it. Cloudflare's docs say the same about `_redirects` sources: "Because fragments are evaluated by your browser and not Cloudflare's network, any fragments in the source are not evaluated" ([D1]). This is also why the hash never reaches Cloudflare's logs or analytics ([G] records `clientRequestPath` only), which fits ADR-0002.
- RFC 9110 §10.2.2: if the `Location` value of a 3xx response has no fragment component, the user agent must process the redirect as if the value inherits the fragment of the original URI reference; if `Location` has its own fragment, that one wins [R]. (RFC 7231 §7.1.2, which 9110 replaced, said the same.)
- WHATWG Fetch, "location URL": "4. If location is a URL whose fragment is null, then set location's fragment to requestFragment." HTTP-redirect fetch passes the request's current URL's fragment. Quoted from undici's implementation, which follows the standard line by line ([U]).
- So the destination in `_redirects` must not carry a `#`; Cloudflare allows fragments in destinations ([D1]), and one there would replace the link's values.

**What a browser did** ([E4], Chrome 158 against `wrangler dev`):

| Navigation | Result |
|---|---|
| typed address `/go/map#gross=8000&age=30` via 302 | `/map#gross=8000&age=30` |
| same via 301, 307, 308 | `/map#gross=8000&age=30` each |
| `/go301/map#gross=1&age=2` after an earlier 301 to the same target | `/map#gross=1&age=2` (the new hash, not a cached one) |
| clicking `<a href="/go/ms/map#gross=8000&age=30">` | `/ms/map#gross=8000&age=30` |
| script `location.href = "/go/map#gross=5&age=6"` | `/map#gross=5&age=6` |

**Per browser:**

| Browser | Status | Basis |
|---|---|---|
| Chrome (desktop) | Keeps the hash on 301, 302, 307, 308 | [E4] |
| Chrome on Android, Android WebView (Instagram, Messenger, Telegram's in-app browser on Android), Chrome Custom Tabs (WhatsApp and Telegram usually open these) | Same engine and network stack as Chrome; expected to behave as [E4] | Inference, not checked on a device |
| Safari macOS / iOS, SFSafariViewController, WKWebView (every iOS browser and in-app browser) | Expected to keep it on a single redirect | Spec [R]. Search summaries of WebKit bugs: 24175 ("URL Redirect Loses Fragment", 2009, resolved INVALID; old Safari dropped it), 158420 (2016, WONTFIX: kept on one redirect, lost when a second redirect followed), 255924 (2023, fixed: Safari 16.4 reused a **cached 301's** fragment). Pages not opened [B1–B3]. Not checked on a device. |
| Firefox | Expected to keep it | Spec [R]. A 2010 W3C test table on redirect fragments, discussed on the HTTP WG list, reportedly found Chrome, Firefox and IE8 consistent (search summary only). Not checked in this session. |

What follows for the design:

- **One hop only.** [B2] suggests WebKit may lose the fragment over a chain of redirects. Each explicit `_redirects` line is exactly one hop to a page that `html_handling` serves directly (`/map` → 200, [E1]). Things that add hops: a trailing slash (`/go/map/` → `/map/` → 307 `/map`), `http://` (the zone's Always Use HTTPS redirect first), and link shims in chat apps. Publishing links as `https://finance.alserembani.com/go/map#…`, without a trailing slash, avoids the first two.
- **Not a cacheable code.** 301 and 308 are heuristically cacheable (RFC 9111 §4.2.2), so a browser may reuse them without asking: fewer requests counted, and [B3] shows the kind of bug a cached redirect plus a fragment can hit. 302 and 307 aren't cached without explicit freshness, and `Cache-Control: no-store` makes sure of it.

## 3. `/go/ms/map` → `/ms/map`

With explicit lines this is a line of its own: `/go/ms/map /ms/map 302`. With a splat, `/go/* /:splat` already maps `/go/ms/map` to `/ms/map`, because "a splat … will greedily match all characters" across slashes ([D1], [E1]). A `:placeholder` would not, as placeholders stop at `/` ([D1]).

Suggested `public/_redirects` additions (for the build ticket, not done here):

```txt
# Prefilled links (#129): /go/<page>#… goes to /<page>#…; the browser keeps the #… (#132).
/go/salary /salary 302
/go/map /map 302
# inside the existing "Malay pages: start/end" block:
/go/ms/salary /ms/salary 302
/go/ms/map /ms/map 302
```

and in `public/_headers`, after the page rules:

```txt
# Prefilled-link redirects (#132): never kept, so every use is counted.
/go/*
  Cache-Control: no-store
```

Knock-on changes the build ticket must make: `e2e/headers.spec.ts` asserts the exact list of `_redirects` targets (`["/ms/salary", "/ms/salary"]` after launch) and the expected headers per path; `tests/seo-shells.test.ts` asserts robots.txt has no `Disallow`; ADR-0006 should get an amendment line for `/go/`. The page registry (`src/seo/pages.ts`) could generate the lines, but four hand-written lines checked by a test are simpler.

## 4. `noindex` and robots.txt

- A 302 has no HTML, so the planned `noindex` can only be a header (`X-Robots-Tag: noindex`), which `_headers` can add to the redirect ([E2]). Search engines treat a temporary redirect's source as not the page to index anyway, and the target `/map` is indexable on its own (the fragment is ignored by crawlers).
- `Disallow: /go/` stops compliant crawlers fetching `/go/…` at all, which keeps them out of the count. A crawler that obeys it can never see an `X-Robots-Tag` on those URLs, so the two don't add up; the `Disallow` is the useful one. A URL blocked by robots.txt can still be listed by Google without content if many pages link to it; that is unlikely for share links and harmless here (it would redirect to a public page).
- Recommendation: `Disallow: /go/` in the generated robots.txt (`robotsTxt()` in `seo-shells.ts`), no `X-Robots-Tag`, which also keeps ADR-0006's "only `Cache-Control` after `/*`" rule intact.

## 5. What Cloudflare's free analytics show, and for how long

- Dashboard, Free plan, HTTP Traffic: "Web Traffic" (requests, bandwidth, unique visitors) and requests by country. No per-path breakdown ([D5]). Every plan can view at least the last 30 days there.
- Workers metrics count requests "registered by a Worker" (Cloudflare docs, *Workers › Observability › Metrics and analytics*). A `_redirects` hit isn't an invocation, so Workers metrics won't show `/go/` under Option A.
- GraphQL Analytics API, `httpRequestsAdaptiveGroups`, on this zone ([G]): enabled on the Free plan, with dimensions including `clientRequestPath`, `clientRequestHTTPHost`, `edgeResponseStatus`, `date`, `userAgentBrowser`, `clientDeviceType`, `clientCountryName` and `count`. `notOlderThan` = 2,678,400 s (**31 days**), `maxDuration` = 2,592,000 s (30 days per query). It is adaptive (sampled when traffic is high; `sampleInterval` was 1 today). The query over the last day already returns `/` with status 302 and `/map`, `/salary` with 200, so `_redirects` responses and asset responses are both counted by path.
- `httpRequests1dGroups` keeps a year (`notOlderThan` 31,539,600 s, [G]) but, as far as I know, has no path dimension; not checked field by field.
- Paths are case-sensitive in Cloudflare analytics ([D5]).
- Reading the counts needs an API token with Analytics read on the zone, and a query such as `httpRequestsAdaptiveGroups(filter: { clientRequestHTTPHost: "finance.alserembani.com", clientRequestPath_like: "/go/%", date_geq: … }) { count dimensions { clientRequestPath date } }`. To keep more than 31 days, someone has to save the numbers before they age out. That would be done by the owner from his own machine, not by the site, so it doesn't touch ADR-0002.
- Noise in the count: link-preview fetchers (WhatsApp, Telegram, Messenger, Slack and others fetch a URL when it is pasted or sent), crawlers that ignore robots.txt, and repeat opens. `userAgentBrowser` can separate some of it. Nothing in the count identifies a person or carries a value from the link.

## Device checks still needed

These can't be confirmed without real devices and should be part of the build ticket's acceptance:

1. iOS Safari, and macOS Safari: open `https://finance.alserembani.com/go/map#gross=8000&age=30` typed, from Notes, and from a chat; confirm the hash reaches `/map`.
2. WhatsApp (iOS and Android): send the link, tap it; on Android it usually opens a Custom Tab or the default browser, on iOS Safari or an in-app view.
3. Instagram and Messenger (iOS and Android): their in-app browsers, and their outbound link shims (`l.instagram.com`, `l.facebook.com`), add at least one redirect of their own before `/go/`. Whether the shim passes the fragment on, and whether WebKit then keeps it across two hops ([B2]), is the biggest unknown.
4. Telegram: its in-app browser, if turned on, and the default external open.
5. Firefox desktop and Android.

If a shim drops the hash, the link still opens the right page, with nothing prefilled: the page then asks for the values, which is already the agreed behaviour for partial links (#129).

## Experiments

All on 2026-12-08 in a scratch directory, never in the repo: a `dist/` with `map.html`, `salary.html`, `ms/map.html`, `ms/salary.html`, `404.html`, `assets/a.js`; `not_found_handling: "404-page"`; compatibility date 2026-12-01; a test Worker that redirects `/wgo/*` itself and otherwise forwards to `ASSETS` and stamps `X-Worker: ran`.

- **[E1]** `_redirects`: `/go/static-map /map 302`, `/go/ms/static-map /ms/map 302`, `/go/* /:splat 302`. Results: `/go/map` → 302 `/map`; `/go/map?x=1` → `/map?x=1`; `/go/ms/map` → `/ms/map`; both static lines → their targets; `/go/` → `/`; `/go//evil.com` → `/evil.com` (local path); `/go/nope` → `/nope`; `/go/MAP` → `/MAP`; `/go/map/` → `/map/`; `/go/assets/a.js` → `/assets/a.js`. No response had `X-Worker`; each had the `/*` test header. `/map` itself → 200.
- **[E2]** Added `/go/*  X-Robots-Tag: noindex / Cache-Control: no-store` to `_headers`: both arrived on the 302s; `/map` kept only its own `Cache-Control: no-cache`.
- **[E3]** Added `run_worker_first: ["/wgo/*"]`: `/wgo/map` → 302 `/map` from the Worker, with only the Worker's own headers; non-navigation requests for `/nope`, `/assets/missing.js`, `/og/x.png` → `404.html` (`text/html`) with no `X-Worker`. Removing the array: `/assets/missing.js` (non-navigation) → the Worker ran again.
- **[E4]** `_redirects` with `/go301/*`, `/go307/*`, `/go308/*` and `/go/*` (302) splat rules, and a page with a link; Chrome for Testing 158 via Playwright; results in the table in §2.
