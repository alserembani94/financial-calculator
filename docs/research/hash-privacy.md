# Keeping a prefilled link's hash in the browser

Researched 2026-12-08 for #133 (map #129). **Research only:** no app code, header or config has been changed. Line numbers are as of `origin/main` at 4c756ea.

The question: a prefilled link puts salary details after `#` (`/map#gross=8000&age=30`, or `/go/map#…` redirected by the Worker). The fragment is never sent to the server, but code in the page can still carry it out. Where could it leak today, and which guards and tests keep it in?

## The short answer

- **No leak path exists today.** Nothing in `src/`, `public/` or `worker/` copies `location.hash` into a request, a query string, a canonical or share URL, a title, a log, an error report or the not-found page. The only code that reads the hash compares it with `#edit` and then removes it (`src/salary/SalaryScreen.tsx:92-130`).
- **The policy shuts the doors a script would use.** `script-src 'self'` with no other origin, `connect-src 'self'`, `img-src 'self'`, `form-action 'none'` and `Referrer-Policy: no-referrer` (`public/_headers:28,30`). No third-party script, font or request is loaded; fonts are self-hosted. What the CSP can't stop, a script of ours navigating away with the figures, is named in ADR-0006 (line 3) and stays a code-review rule.
- **Referer never carries a fragment,** by the Fetch and Referrer Policy specs, and this site sends no Referer at all.
- **Moving between pages drops the hash.** TanStack Router only keeps a hash when a navigation asks for it (`hash: true`); the language switch builds its address from the pathname alone and reloads (`src/site/LanguageSwitch.tsx:19-24,50,71`, `src/site/twin-href.ts:30-40`).
- **Two places keep the hash on purpose, both same-origin:** the page at `/` passes `location.search + location.hash` on to Salary (`seo-shells.ts:317`), and a 302 (`/ /salary` in `public/_redirects:7`, and the planned `/go/`) inherits the fragment in the browser. Neither sends it anywhere.
- **What leaks is the browser's own record of the address,** not a request: the history entry, global history and its sync, session restore, and anything that copies the address bar. `history.replaceState` rewrites the current entry's URL, so Back, reload and session restore no longer see the values. But a history entry left behind by a navigation that happened *before* the hash was cleared keeps them. So the build should **clear the hash as soon as it's read** (values moved to unsaved details in `sessionStorage`), not only "after saving". That changes a decision on the map, so it's the open question below.

## 1. What the repo does today

### 1.1 Headers and the Worker

| Guard | Where | Effect on the hash |
| --- | --- | --- |
| `script-src 'self'`, no inline, no eval | `public/_headers:28` | No script but our own bundle, `/preferences.js` and `/home.js` can run to read `location.hash`. |
| `connect-src 'self'`, `img-src 'self'`, `font-src 'self'`, `style-src 'self'` + two hashes | `public/_headers:28` | A fetch, beacon, image or font request to another origin is blocked, so the values can't ride in one. |
| `form-action 'none'`, `base-uri 'none'`, `object-src 'none'`, `worker-src 'none'` | `public/_headers:28` | No form post, no base hijack, no plugin, and no service worker that could cache or log addresses. |
| `Referrer-Policy: no-referrer` | `public/_headers:30` | No Referer on any request or outbound link. (The fragment would be stripped anyway, §2.2.) |
| `Cross-Origin-Opener-Policy: same-origin`, `rel="noreferrer"` on new-tab links | `public/_headers:32`, `src/design-system/components/Link.tsx:81` | A page we link to gets no `window.opener`, so it can't read anything back. (A cross-origin opener couldn't read `location` anyway.) |
| Worker reads only the pathname, logs nothing; `observability.enabled: false` | `worker/not-found.js:15`, `wrangler.jsonc` | The server never sees the fragment; even the path isn't kept at Cloudflare. |

The gap ADR-0006 names (line 3): no directive stops a script **navigating** to another site with the figures in the address (CSP's `navigate-to` was dropped). Only our own code could do that, so it's a review rule plus the test in §4.

Production carries no devtools: the root route loads them only under `import.meta.env.DEV` (`src/routes/__root.tsx:18`), and `e2e/headers.spec.ts:232` checks `dist/` has none.

### 1.2 Every read of the address

`grep -rnE "location|\.hash|history\.|replaceState|pushState|new URL\(|URLSearchParams|useLocation|useRouterState|console\.|fetch\(|navigator\.|referrer"` over `src/`, `public/`, `worker/`, `index.html` and the build scripts, tests left out:

| Where | What it reads | Does the hash go anywhere? |
| --- | --- | --- |
| `src/salary/SalaryScreen.tsx:92-95` | `router.history.location.hash === "#edit"` | No. Compared once. |
| `src/salary/SalaryScreen.tsx:115-130` | Removes the hash with `router.navigate({ href: pathname + search, replace: true })`, or `history.replaceState` without a router | No. This is the pattern to reuse for link values (§3). |
| `src/site/LanguageSwitch.tsx:19-24` | `location.pathname` only | No. The switch's `href` is `twinHref(lang, pathname)` (`:50`), so the hash is **dropped**, and `reloadDocument: true` (`:71`) loads the twin in the same tab. `sessionStorage` is per tab and origin, so unsaved details carry over without the hash. |
| `src/routes/__root.tsx:49-65` | `s.location.pathname` for the title and heading focus | No. `document.title` comes from the page registry by pathname (`titleFor`), never from the address. |
| `src/site/SiteHeader.tsx:71,108` | Builds `/salary#edit`; not-found headers load pages with `window.location.assign(to)` | No. Static addresses. |
| `seo-shells.ts:317` (`/home.js`) | `location.replace(home + location.search + location.hash)` | Same origin only: `/#gross=…` becomes `/salary#gross=…` or `/ms/salary#gross=…`. `e2e/language.spec.ts:68` checks it. With the hash format, that's wanted. |
| `public/preferences.js` | `localStorage` theme and motion | No address read. |
| `src/seo/pages.ts:28,487`, `seo-shells.ts:74-81` | Canonical and `og:url` | Built at build time from `ORIGIN` and the page path. Nothing at run time, so no hash can reach them. |
| `?pick=` (`json-pick.ts`, `src/breakdown/data.ts:23,25`) | A **build-time** Vite import suffix | Not a URL query in the browser. Unrelated to the address. |

No `console.*` in app code (only `data-upkeep.ts`, a CI script). No `window.onerror`, error reporter or analytics. The not-found screen (`src/not-found/NotFoundScreen.tsx`) shows no part of the address. The hash doesn't change route matching, so `/map#…` is never a not-found page anyway.

### 1.3 TanStack Router (react-router 1.170.46: router-core 1.171.39, history 1.162.5)

Read from the published packages:

- **Navigation drops the hash unless asked.** `buildLocation` in `router-core/src/router.ts:2115-2124`: `dest.hash === true ? current().hash : typeof dest.hash === 'function' ? dest.hash(current().hash) : dest.hash || undefined`. A `<Link to="/salary">` or `navigate({ href })` without a hash leaves it off. So an in-app move from `/map#gross=…` to `/salary` doesn't carry the values in the new address. **But it pushes a new entry, and `/map#gross=…` stays behind it in history.**
- **Scroll restoration keys on a random key, not the address.** `defaultGetScrollRestorationKey` is `location.state.__TSR_key || location.href` (`router-core/src/scroll-restoration.ts:50-51`), and it writes to `sessionStorage` under `tsr-scroll-restoration-v1_3`. The `href` fallback would put the hash into `sessionStorage`. In practice it isn't used: `createBrowserHistory` gives the first entry a `__TSR_key` with `replaceState` at start-up (`history/src/index.ts:331-337`), and every push or replace makes one. A test should pin this (§4, U4), as an upgrade could change it.
- **`router.navigate({ replace: true })` calls `history.replaceState`** (`history/src/index.ts:377`), so the Salary pattern in §1.2 is a real replace.
- **`defaultPreload: "intent"`** (`src/router.tsx:16`) only loads route code and loaders. It makes no request with the address.

## 2. What the browser does

The live WHATWG, W3C and MDN pages couldn't be opened from this research session: fetch.spec.whatwg.org, developer.mozilla.org and w3c.github.io were outside its network allowance. The statements below give the section that owns each claim, so it can be checked. They should be checked against the live text before the spec is written. The searches that did run back them up.

### 2.1 `history.replaceState`

- **What it does.** HTML Living Standard, *[The History interface](https://html.spec.whatwg.org/multipage/nav-history-apis.html#dom-history-replacestate)* → *[URL and history update steps](https://html.spec.whatwg.org/multipage/browsing-the-web.html#url-and-history-update-steps)* with `historyHandling` "replace": the **current** session history entry's URL and serialized state are replaced in place. No entry is added. Entries behind it, and any forward entries, are untouched. The new URL must be same-origin, or it throws (MDN, [History.replaceState()](https://developer.mozilla.org/en-US/docs/Web/API/History/replaceState)). History of the method: it was added in 2009 so an app could update its URL "for persistence" without each step becoming a Back entry ([the HTML draft's 2009 commit list](https://lists.w3.org/Archives/Public/public-html-commits/2009Sep/0592.html)).
- **What it clears:** the URL Back/Forward returns to for *this* entry, what a reload loads, and what session restore and "Reopen closed tab" bring back for this entry. Those restore the entry list as it stands.
- **What it doesn't clear:**
  1. **Earlier entries.** If the page pushed an entry (an in-app link, `location.assign`) while the hash was still in the address, the earlier entry keeps `#gross=…`, and Back brings it back.
  2. **The browser's global history and its sync** (the History page, the address bar's suggestions, Chrome Sync and Firefox Sync). These are browser features outside the HTML spec. Browsers record the URL that was *visited*. How each one treats a later `replaceState` isn't specified, and it should be checked by hand (§4, M1). Assume the first URL may be recorded and synced, which is why #129 already makes this the user's responsibility.
  3. **Anything copied before the clear:** the address bar during the moment before the script runs, a screenshot, a bookmark, the chat or app the link came from, and the browser's back-forward cache snapshot of a page left before the clear.
  4. **Without JavaScript**, nothing clears it (no-JS shows nothing prefilled, #129).
- **`sessionStorage` (unsaved details):** HTML, *[The sessionStorage getter](https://html.spec.whatwg.org/multipage/webstorage.html#the-sessionstorage-attribute)*. It's per tab and per origin, survives reloads and same-tab navigations, and is copied to a new tab opened from this one ("Duplicate tab", or `window.open` from same origin). Browsers generally restore it with a reopened tab or a restored session (browser behaviour, not spec; check in M2). It stays on the device, but it outlives the clear, so Discard must remove it.

### 2.2 Referer and redirects

- **Referer never contains a fragment.** Referrer Policy, *[Strip url for use as a referrer](https://w3c.github.io/webappsec-referrer-policy/#strip-url)*: one step sets the URL's fragment to null, before any policy is applied. Fetch's *[determine request's referrer](https://w3c.github.io/webappsec-referrer-policy/#determine-requests-referrer)* uses only stripped URLs. Implementations agree: WebKit stripped fragments and credentials from referrer URLs in Fetch ([r204224](https://trac.webkit.org/r204224), [bug 160593](https://auto-bugs.webkit.org/show_bug.cgi?id=160593)), and the web-platform-tests helper for referrer policy has the fragment step ([test-case.sub.js](https://arai.searchfox.org/firefox-main/source/testing/web-platform/tests/referrer-policy/generic/test-case.sub.js)). On top of that, `Referrer-Policy: no-referrer` sends no Referer at all.
- **A redirect keeps the fragment, in the browser only.** Fetch, *[HTTP-redirect fetch](https://fetch.spec.whatwg.org/#http-redirect-fetch)*: if the `Location` URL has no fragment, the browser sets it to the request URL's fragment. So `/go/map#gross=…` → `302 Location: /map` lands on `/map#gross=…`, the Worker sees only `/go/map`, and Cloudflare's request count gets the path, not the values. **`Location` must not carry a fragment of its own**, or it replaces the link's.

## 3. Guards to build into the spec

1. **One reader, which clears at once.** Read the hash once on arrival, parse it, put the values in unsaved details (memory and `sessionStorage`), then remove the hash with `router.navigate({ href: pathname + search, replace: true, resetScroll: false })`, as `SalaryScreen.tsx:115-130` does for `#edit`. Do this before anything can push an entry. *(Open question: #129 says "after saving".)*
2. **The reader ignores `#edit`**, and the Edit details link (`SiteHeader.tsx:71`) keeps working: the shared reader and `EDIT_HASH` must agree on what's what.
3. **Link values reach nothing but unsaved details.** Never `document.title`, an `aria-live` text read from the address, an error message, `console`, a `Link`'s `hash: true`, a `search` param, or a URL the page builds. A parse error says "Some values in the link couldn't be used", never the value.
4. **`/go/` redirects without a fragment** in `Location`, and the Worker reads only the path, as `worker/not-found.js` does now. `noindex`, and `Disallow: /go/`, as decided.
5. **Discard clears everything:** memory, `sessionStorage`, and the hash if it's somehow still there.
6. **Keep the policy as it is.** Any new origin in `_headers` (fonts, analytics, a CDN) reopens the question. `e2e/headers.spec.ts:260` already fails on that.
7. **Review rule (ADR-0006 gap):** no code navigates to another origin with page data in the address.

## 4. Tests that keep the hash private

Unit (Vitest, memory history, as `src/router.test.ts` does):

- **U1 Reader clears on read.** Render `/map#gross=8000&age=30`. Expect `router.history.location.hash === ""`, the history length unchanged (a replace, not a push), and the values shown as unsaved details.
- **U2 Navigation doesn't carry the hash.** From `/map#gross=8000`, follow every header and in-page link. Expect no address with `gross=` (TanStack's `dest.hash` default).
- **U3 Language switch.** On `/map#gross=8000`, the switch's `href` is exactly `/ms/map`, with no `#`. A unit test on `twinHref` already exists; add one on the rendered link.
- **U4 Scroll restoration keys.** After arriving at `/map#gross=8000` and navigating, no `sessionStorage` key or value but the unsaved-details record contains `gross=` or `8000` (guards the `location.href` fallback in `scroll-restoration.ts:51`).
- **U5 Nothing echoes the values.** With a spy on `console.*`, render a link with good, bad and absurd values (`gross=abc`, `gross=1e309`, `age=<script>`). Expect no console call, a `document.title` equal to the page's registry title, and the one generic note.
- **U6 `#edit` still works** and isn't taken for a link value.

End to end (Playwright, `vite preview` with `_headers`, and the Worker suite where it fits):

- **E1 No request carries the values.** Record every request (`page.on("request")`) from `goto('/go/map#gross=8123&age=31')`, through saving, Discard and page changes. Expect none with `8123` in its URL, headers or body, none to another origin, and no `Referer` header. The Worker suite: `/go/map` answers 302 with `Location: /map` (no `#`), and the browser ends at `/map` with the values shown and the hash cleared.
- **E2 History.** After arriving, `page.url()` has no `#`. `page.goBack()` doesn't land on an address with `gross=`. `page.reload()` shows the unsaved details from `sessionStorage`, with the hash still gone.
- **E3 Language switch round trip** from `/map#gross=8123`: `/ms/map`, no `#`, unsaved details still shown in Malay (same tab), banner still there.
- **E4 Root page.** `/#gross=8123` ends on `/salary` (or `/ms/salary`) with the values read and the hash then cleared. This extends `e2e/language.spec.ts:68`.
- **E5 Discard** leaves no `sessionStorage` entry with the values, and no `#`.
- **E6 New tab and Duplicate tab** (`context.newPage` from a same-origin `window.open`): document that unsaved details are copied with `sessionStorage`. Not a leak, but a behaviour the spec should state.

Manual, once per browser (Chrome, Firefox, Safari, plus Android Chrome) before launch:

- **M1** Open a `/go/map#…` link, then check the History page and the address bar's suggestions. Which URL is recorded: with the fragment, or the replaced one? Is it synced? Record the result in the spec's help text, as #129 makes this the user's responsibility.
- **M2** Close the tab and reopen it, and restart with session restore. Unsaved details and the address should both be as tested in E2.

## 5. Open question for the owner

- **When the hash is cleared.** #129 says "the hash is cleared after saving". Clearing **on read**, as soon as values move to unsaved details, keeps Back, reload, session restore and any in-app navigation from holding the values in an address. The values then live only in `sessionStorage` until Save or Discard. Clearing after saving leaves `/map#gross=…` in the history whenever the person moves to another page or leaves without choosing. The cost of clearing on read: copying the address bar no longer gives the link back, and a reload shows the unsaved details from `sessionStorage`, not from the link. Recommendation: clear on read.
