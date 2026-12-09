# Article text in the page's HTML, under the security headers

Researched 2026-12-08 for #139 (part of #138, articles). **Research only:** no config, route, header or source file has been changed. The experiments ran in a scratch copy of `main` with the repo's `node_modules`: React 19.3.1, TanStack Router 1.170.46, Vite 8, wrangler (repo version), Google Chrome driven by Playwright.

Markers: **[C]** read in this repo's code; **[T]** tested here; **[D]** primary doc, read through search excerpts only, because this session's network blocked developers.google.com, developers.openai.com, llmstxt.org and vercel.com (re-check the wording when those hosts are allowed); **[J]** judgement.

## The short answer

**Yes, it can.** Article text written into the shell's body breaks nothing in ADR-0006, crawlers that don't run JavaScript can read it, and the app can take over in one frame. Three things are needed:

1. **Change the guard in `src/main.tsx`.** It mounts only `if (!rootElement.innerHTML)` [C]. With text in `#app` the app would **never start**. Mount every time instead. Don't use a weaker test.
2. **Use `createRoot`, not `hydrateRoot`, and `await router.load()` before `render`.** Then React swaps the static article for the app in a single commit, with no empty frame [T].
3. **Write classes only, no `style=` and no `<style>`.** `e2e/headers.spec.ts` already fails a shell that has either one [C]. That is the only CSP risk, and the test already covers it.

**The `.md` copy: not now [J].** The HTML already gives the text to fetchers that don't run JavaScript. llms.txt is a proposal, and none of the first-party crawler docs we found say they read it. It's cheap to add later; how is under "The plain-text copy" below.

## 1. `createRoot` vs `hydrateRoot`

- **`createRoot` replaces the static children cleanly.** On a root's first commit, React 19.3 runs `container.textContent = ""` and then inserts its tree (`react-dom-client`, HostRoot snapshot: `clearContainerSparingly` for html/head/body, `textContent = ""` for any other container) [C]. Tested: `#static-article` was gone after the first commit, with no CSP violation [T].
- **Without `router.load()` the screen goes blank for a moment.** With `autoCodeSplitting` [C], the router's first commit renders before the route's chunk arrives. React clears `#app`, and then the page fills in. Measured from the static text to an empty `#app` to the app [T]:

  | Start | Network | Empty `#app` | Commits |
  |---|---|---|---|
  | `createRoot().render()` straight away | local | ~110 ms | 2 |
  | same | 150 ms latency, 200 KB/s | ~320 ms | 2 |
  | `await router.load()` first | local and slow | **none** | **1** |

- **`hydrateRoot` doesn't fit [J].** Hydration needs the static HTML to match the app's first render, element for element. But the app draws a header, nav and page frame around the article. Those come from React components that write `style=` attributes (seo-strategy.md §4.1, option D), and saved Details in localStorage can change the first render. Matching them would be full prerender, which was rejected. A mismatch makes React throw the server HTML away and render on the client. That gets you `createRoot`'s result plus an error.
- **React Compiler:** no effect either way. The compiler transforms components, not the root API (`react-compiler.ts`, `panicThreshold: "all_errors"`) [C]. The one rule that matters is the CLAUDE.md one: the article component must stay compilable. If the build renders the static HTML with that same component (`react-dom/server` `renderToStaticMarkup` at build), `style=` can't sneak in unnoticed, because the e2e shell test catches it [C][J].
- **Bundle and the 20 KB budget:** `createRoot` and `hydrateRoot` both come from `react-dom/client`, so neither adds JavaScript. The static text adds HTML only: a 40-paragraph test article made `epf.html` 5.3 KB, 1.4 KB gzipped [T]. The article text then ships twice, once in the HTML and once in the route's JS chunk. The "20 KB per page" limit is stated in ADR-0008, but **nothing in the code enforces it** (no test or build check mentions it) [C]. If articles should count against it, that check has to be written.
- **Tailwind:** Tailwind v4 builds its CSS from class names in the source. HTML written into `dist/` at `closeBundle` isn't scanned. Every class in the static markup must also appear in a source file, which happens for free if the markup comes from the same component [J].

## 2. CSP, `_headers` and the Worker

- **`style-src`:** plain elements with `class` need nothing. Tested under the exact production policy (vite preview applies `_headers`, as in e2e): **no `securitypolicyviolation` event** [T]. `style=` and `<style>` are what would break it, and the e2e test already fails a shell that has either one (`e2e/headers.spec.ts`, "no page shell has an inline script or style") [C].
- **`script-src`:** unchanged. No new script. The JSON-LD block stays a data block (seo-strategy.md §4.2).
- **Links:** `<a href>` to an outside source is a navigation, and this CSP has no directive that governs it. `img-src 'self'`: an article image must be self-hosted, which ADR-0002 asks for anyway [C].
- **Files and addresses:** `dist/articles/<slug>.html` served at `/articles/<slug>` with 200, and `/articles/<slug>.html` 307s to it, under `wrangler dev` [T]. That fits `seo-shells.ts`'s check that a page's file is `path.slice(1) + ".html"` [C].
- **`_headers`:** `/*` gives the article pages the full policy. What's missing is a `Cache-Control: no-cache` rule (`/articles/*`), matching the other pages. `e2e/headers.spec.ts` "sets exactly the expected headers for every path" will need the new path [C].
- **Not-found path:** unchanged. `worker/not-found.js` only answers `/assets/` and `/og/`. A missing `/articles/x`, navigated to or not, gets `404.html` with a 404 (tested under `wrangler dev`, `not_found_handling: "404-page"`) [C][T].

## 3. Who then sees the text

- **No JavaScript:** Chrome with JavaScript off shows the static `<h1>` and text [T]. That is what a fetcher that doesn't render gets.
- **Google:** Googlebot crawls, then queues the page to render in an evergreen headless Chromium. The wait "may stay on this queue for a few seconds, but it can take longer", and Google says server-side or pre-rendering is still a good idea because "not all bots can run JavaScript". (Search Central, *Understand the JavaScript SEO basics*, https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) [D]. With the text in the HTML, the first crawl already has it.
- **OpenAI:** OAI-SearchBot (ChatGPT search), GPTBot (training) and ChatGPT-User (fetches a page when someone asks) (https://developers.openai.com/api/docs/bots) [D].
- **Anthropic:** ClaudeBot (training), Claude-SearchBot (search) and Claude-User (fetches a page when someone asks) (https://support.claude.com/en/articles/8896518) [D].
- **Perplexity:** PerplexityBot (index) and Perplexity-User (fetches a page when someone asks) (https://docs.perplexity.ai/docs/resources/perplexity-crawlers) [D].
- **Do the AI fetchers run JavaScript?** None of these first-party pages says so either way. The only measurement found is Vercel's (*The rise of the AI crawler*, https://vercel.com/blog/the-rise-of-the-ai-crawler): **none of the major AI crawlers render JavaScript**, and ChatGPT's and Claude's crawlers fetch JS files without running them. It's secondary (a vendor's traffic analysis), so treat it as likely, not certain [D][J]. Either way, text in the HTML is the only form that every one of them can read.
- `robots.txt` already allows every crawler everything (`seo-shells.ts`) [C]. Cloudflare may put its own lines above, from the zone's AI crawler settings (docs/deploy.md).

## 4. Layout shift and flash

- **CLS:** none from the swap. The Layout Instability API only counts elements that exist in both frames and move. The static nodes are removed, not moved. Measured CLS was 0.0002 in every variant, from the nav (shifts: `NAV`) [T].
- **Visible jump:** the app's header and nav appear above the article, so the text moves down by the header's height even though CLS doesn't count it [T]. Ways to avoid it [J]:
  - Have the static markup start where the app's article starts. A wrapper with the same classes and a top padding equal to the header's height is enough, or a static copy of the header's markup (classes only).
  - Use the same article component and classes, so fonts, sizes and widths match.
  - Keep `await router.load()`, so there is one commit and no blank frame.
- **Smaller effects:** a text selection, and a scroll made before the swap, may be lost; `scrollRestoration: true` is on in `src/router.tsx` [C]. Not tested; check in the prototype.

## 5. The plain-text copy: `/articles/<slug>.md` and `llms.txt`

- **The spec:** llms.txt is a **proposal** by Jeremy Howard (Answer.AI, September 2024), not a standard. v2 allows the Markdown copy at `page.md` or `page.html.md`. It recommends `rel="alternate" type="text/markdown"` to point to it, and `rel="describedby"` to point to `llms.txt` (https://llmstxt.org/, changelog https://llmstxt.org/changes.html) [D].
- **Hosting works:** under `wrangler dev`, `dist/articles/t.md` is served as `Content-Type: text/markdown; charset=utf-8`, with the `/*` headers. A missing `.md` gets `404.html` with a 404 [T]. The site already publishes `/llms.txt` with a Pages list (#37) [C], so an article is one more line there.
- **Why not now [J]:**
  - With the text in the HTML, the `.md` adds nothing for crawlers that already read HTML.
  - None of the OpenAI, Anthropic or Perplexity crawler docs found mention llms.txt or `.md` copies [D].
  - It is one more file per article per language, with its own headers and tests.
  - It is a second copy of the same text that search engines might index. If added later, send `Link: <…/articles/slug>; rel="canonical"` with it.
- **If wanted later [J]:**
  - Generate the `.md` from the same source as the HTML, at build.
  - List the HTML address in llms.txt's Pages as today, and the `.md` beside it.
  - An alternative with no extra files is Cloudflare's **Markdown for Agents**: a zone setting that converts the served HTML to Markdown for a request with `Accept: text/markdown` (https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents) [D]. It only has something to convert once the article text is in the HTML. Check which plans offer it, and that it fits ADR-0002, before turning it on.

## Open for the articles spec

- An article page's shell has text and every other shell is empty. Decide whether the `main.tsx` change applies to all pages; it's safe for both, since `createRoot` clears an empty `#app` too.
- Decide whether articles count against a page budget, and add the check that ADR-0008's 20 KB limit currently lacks.
- Prototype the "start where the app starts" wrapper and measure the visible jump on a phone-sized screen.
