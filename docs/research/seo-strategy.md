# SEO strategy: every page, with an Open Graph image each

Researched 2026-12-06 for #27. **Research only:** no config, route, header or source file has been changed. It covers what production serves today, which is the Salary screen at `/` and whatever an unknown address returns (the not-found page is #25). It also covers how a future section gets the same treatment. The showcase is left out of production builds (ADR-0006), so here it's just one more unknown address.

**The short answer:**
- **Share previews and non-rendering crawlers** see nothing of Petawang today. Every address returns the same 505-byte shell, titled "Petawang", with no description, no Open Graph tags and an empty `<div id="app">`.
- **Unknown addresses,** including `/sitemap.xml` and `/favicon.ico`, return that shell with a **200**: a soft 404.
- **The fix doesn't need prerendering.** Generate one static HTML shell per page at build time, with that page's head tags. Switch Cloudflare's fallback to `404-page`, which returns a generated `404.html` with a real 404 and still gets `_headers`. Generate the OG images and icons at build time with satori and resvg, from the brand tokens.
- **Tested locally:** all of this works under the current CSP, and inline JSON-LD doesn't trip `script-src 'self'` in Chromium.

## The owner's decisions (2026-12-06)

The owner settled §6's questions in three rounds, recorded on #27. **Where this section and the research below disagree, this section wins.** The research is kept as written, as the record of what was found and why.

- **Purpose:** share previews first, then search, then answer engines (AEO).
- **Domain:** stay on `finance.alserembani.com` for now, held in one constant.
- **Addresses:** the Salary screen moves to **`/salary`**. `/` answers with a **302** to `/salary` until an overview or Your map takes it. `/salary` is its own canonical. Wherever §2.2 says `/`, read `/salary`.
- **Title:** function first, "Salary take-home calculator for Malaysia · Petawang". The tagline goes in the description and the card.
- **Language:** English, with Malay names where they fit naturally ("Employees Provident Fund (EPF, or KWSP)"). A Malay site at `/ms` is a later project.
- **Rendering:** head shells only (option C). No full prerender.
- **Year:** "using 2026 rules" in descriptions, cards and alt text, from the calculator's latest year that is law. Never in `<title>`, and never 2027 until it's law.
- **Real 404s:** `not_found_handling: "404-page"` with a generated `404.html`, after #25. Amend ADR-0006.
- **Share cards:**
  - variant **E**, the split panel in dark, from `prototype/27-og`, with the mark nudged towards the centre;
  - one 1200×630 per page; no separate square image and no separate `twitter:image`;
  - the one exception to "no text in images", with text from the string list;
  - made with **satori + resvg** (§3.3), so Workers Builds needs no browser;
  - `Cross-Origin-Resource-Policy: cross-origin` on `/og/*` only.
- **Crawlers:** keep Cloudflare's AI-training block, unblock PetalBot, keep AI assistants allowed.
- **Search tools:** Google Search Console and Bing Webmaster Tools, verified by DNS TXT records, which the owner adds. Nothing in the site.
- **Manifest:** `display: "standalone"`.
- **AEO:**
  - **Published rules:** the rates, tables and formulas for EPF, SOCSO, EIS and PCB, as sourced, dated pages plus a machine-readable file generated from the calculator's own data. **Law only;** proposals appear on the pages, labelled "not law yet".
  - **`/llms.txt`:** generated.
  - **Education pages:** one per scheme. `Article` JSON-LD with publisher, date checked and the sources cited; `FAQPage` only where a page really is questions and answers. Only what's visible on the page.
  - **Licence:** CC BY 4.0 for the rules data and the education text.
  - **Not yet:** a calculation endpoint (API or MCP) waits for a new ADR, because it would send figures off the device (ADR-0002).
- **Content:** two or three explainer sentences on the empty Salary screen, with the sources shown before a breakdown. It's a change to spec #13, with UX review.
- **About and methodology page:** yes, before any promotion.
- **Not doing:** full prerendering, programmatic "RM X salary" pages, analytics.
- **Build order:**
  1. page registry and site origin;
  2. head shells and JSON-LD;
  3. `/salary` with a 302 from `/`;
  4. real 404s;
  5. `robots.txt` and `sitemap.xml`;
  6. share cards;
  7. icons and manifest;
  8. launch checklist;
  9. the Salary explainer;
  10. rules data and `llms.txt`;
  11. scheme education pages;
  12. About and methodology.

## How to read this

Each claim carries a tag:

| Tag | Meaning |
|---|---|
| **[T]** | Tested in this session. The experiment is in [Experiments](#experiments). |
| **[L]** | Observed on the live site with `curl` or headless Chromium, 2026-12-06 around 13:00 UTC. |
| **[C]** | This repo's code or docs at `4102c9d` (main). |
| **[R]** | Read from the source named in [Sources](#sources), on 2026-12-06. |
| **[R*]** | Read on 2026-12-06 only through search-result extracts of the named page, because this session's network couldn't open developers.google.com, ogp.me or schema.org directly. Treat these as secondary until someone opens the page. |
| **[J]** | My judgement as an SEO specialist. Not a fact; argued in place. |

No search volumes appear anywhere. This session had no keyword tool, and invented numbers would be worse than none. [§2.1](#21-search-intent-and-target-queries) explains how relevance was judged instead.

---

## 1. Current state, page by page

### 1.1 What every address returns [L]

| Request | Status | Content-Type | Cache-Control | What it is |
|---|---|---|---|---|
| `/` | 200 | text/html | `no-cache` | the app shell |
| `/?utm=x` | 200 | text/html | `no-cache` | the same shell |
| `/index.html` | 307 → `/` | | | Cloudflare's html_handling |
| `http://…/` | 301 → `https://…/` | | | Always Use HTTPS |
| `/foo`, `/showcase` | **200** | text/html | `public, max-age=0, must-revalidate` | the shell: a **soft 404** |
| `/sitemap.xml` | **200** | **text/html** | same | the shell, not a sitemap |
| `/favicon.ico`, `/apple-touch-icon.png`, `/manifest.webmanifest` | **200** | **text/html** | same | the shell, not an icon or manifest |
| `/robots.txt` | 200 | text/plain | same | **made by Cloudflare**, not the repo (§1.4) |
| `/assets/nope.js` (not a navigation) | 404 | text/plain | `no-store` | `worker/not-found.js`, as ADR-0006 intends |

The same 200 shell came back for the user agents of Googlebot, Bingbot, facebookexternalhit, Twitterbot, WhatsApp, TelegramBot, Slackbot, LinkedInBot and Discordbot. Nothing blocks or challenges them [L].

Every HTML response carries the `/*` headers from `public/_headers`, including `Content-Security-Policy`, `Cross-Origin-Resource-Policy: same-origin` and `X-Frame-Options: DENY` [L][C].

### 1.2 The raw HTML, which is what a crawler without JavaScript sees [L]

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Petawang</title>
    <script src="/preferences.js"></script>
    <script type="module" crossorigin src="/assets/index-C091GvWo.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/index-CY0IlNbP.css">
  </head>
  <body><div id="app"></div></body>
</html>
```

### 1.3 The audit, page by page

| Item | `/` (Salary) | Unknown address (not-found, #25) |
|---|---|---|
| Status | 200 | **200 (soft 404)** |
| `<title>` | "Petawang", the same on every address | "Petawang", even after rendering |
| Meta description | none | none |
| Canonical | none | none |
| Open Graph / Twitter | none. Previews fall back to the platform's guesses from the hostname. | none |
| `lang` | `en`, while React Aria's `I18nProvider` uses `en-MY` (`src/routes/__root.tsx`) [C] | `en` |
| Robots meta / `X-Robots-Tag` | none | none, so nothing says not to index it |
| Sitemap | none. `/sitemap.xml` returns the HTML shell. | |
| Icons and manifest | none. `/favicon.ico` returns HTML, and browsers ask for it on every first visit. | |
| Structured data | none | none |
| Rendered with JS (headless Chromium, no saved details) [L] | 132 words. An h1 "Salary breakdown" (visually hidden), h2s "Your details" and "See where your salary goes", the form labels, the privacy line, the disclaimer and the appearance switchers. **No links. The words "Malaysia", "EPF", "SOCSO", "EIS" and "PCB" don't appear**, because the rows and sources only show once there's a breakdown (spec #13 §4.2). | "Not Found", 2 words, no heading, no link (#25) |
| Without JS | an empty `<div>` | an empty `<div>` |

**What this means [J]:**
- **Google** renders JavaScript, so it can index `/`, but from a thin first view with no text about the schemes the page is for, no title and no description. Google's JavaScript SEO guide says app-shell pages need rendering before Google sees content [R*].
- **Share previews** (WhatsApp, Telegram, Facebook, X, LinkedIn, Slack, iMessage) read the raw HTML and don't run scripts, so today they get "Petawang" and nothing else. Meta's crawler reads tags from the first 1 MB of HTML [R*]. That chat crawlers don't run JS is consistent across third-party reports, but Meta's own docs don't say it outright [R*].
- **Soft 404s:** every unknown address is an indexable 200 copy of the home page. Google's guide offers two fixes for single-page apps: a real 404 status from the server, or `noindex` added with JavaScript [R*]. §4.5 gets the real status without touching the router.

### 1.4 `robots.txt` is Cloudflare's, not ours [L][R]

The repo has no `robots.txt`. The live one is Cloudflare's **managed robots.txt** (Bot Preference Sync, a zone setting). It holds a Content Signals block (`search=yes, ai-train=no, use=reference`), `Allow: /` for everyone, and `Disallow: /` for 32 named crawlers. Most of those are AI-training crawlers (GPTBot, ClaudeBot, Google-Extended, CCBot and others), but **Baiduspider and PetalBot (Huawei's Petal Search) are on the list too**. Cloudflare's docs say that when the origin has its own `robots.txt`, the managed content is **prepended** to it [R: Cloudflare, *robots.txt setting*]. They also note that Search Console may report "Syntax not understood" for Content-Signal lines, with no observed effect on crawling [R].

There's no `Sitemap:` line, because there's no sitemap.

---

## 2. Per-page strategy

### 2.1 Search intent and target queries

**How relevance was judged.** No volumes, as said above. A query is a target only if all three hold:
1. **The page fully answers it today,** using the page's own domain terms (`CONTEXT.md`: gross salary, take-home, breakdown, employer's total cost, financial year).
2. **Malaysians demonstrably use the wording.** This was checked against the vocabulary of Malaysian pages that answer the same need (payroll vendors, job boards, calculator sites, KWSP/PERKESO/LHDN naming). Two web searches on 2026-12-06 showed the result types, with the caveat that the search tool is US-based, so this isn't a Malaysian SERP [R*].
3. **Targeting it breaks no product rule** (ADR-0001, the 2027 rule, brand voice).

What the two searches showed about the competition [R*]:
- Payroll vendors (PayrollPanda, JustLogin, Info-Tech), a robo-adviser that sells products (StashAway), calculator farms full of ads and referral links, job-board explainers in Malay (Maukerja, eCentral), and several small independent tools.
- None of the results in the extracts led with sources, both years, the employer's side, or privacy.

**[J]** That gap is Petawang's angle: "the working shown, with sources". It's also why the page needs visible explanatory text (question 4 in §6).

| Cluster | Example queries (EN) | Example queries (MS) | Intent | Fit with `/` today |
|---|---|---|---|---|
| **Take-home from a salary** (primary) | salary calculator Malaysia · take home pay calculator Malaysia · net salary calculator Malaysia · take home pay Malaysia 2026 · salary after deduction Malaysia | kalkulator gaji bersih · kira gaji bersih · gaji bersih selepas potongan · kalkulator gaji 2026 | do: calculate now | **Full.** This is the page's job. |
| **Statutory deductions together** | EPF SOCSO EIS calculator · EPF SOCSO EIS PCB calculator 2026 · salary deduction Malaysia | potongan gaji KWSP PERKESO SIP · kalkulator KWSP PERKESO SIP PCB | do + know | **Full** for the amounts. The page doesn't explain the schemes until a breakdown shows. |
| **Employer's side** | employer EPF contribution calculator · cost of hiring an employee Malaysia · employer contribution EPF SOCSO EIS | caruman majikan KWSP · kos majikan gaji | do | **Full**: Employer's total cost. Few tools show it [R*]. |
| **New for 2026: LINDUNG 24 Jam (SKBBK)** | LINDUNG 24 Jam deduction · SKBBK salary deduction 2026 | potongan LINDUNG 24 Jam · caruman SKBBK | know + do | **Full** in the SOCSO row (spec #13 §2). **[J]** New topics have weaker competition. |
| **Single scheme** | PCB calculator 2026 · EPF contribution rate 2026 · SOCSO contribution table 2026 | kalkulator PCB 2026 · kadar caruman KWSP 2026 | know | **Partial.** The figures are there, but no page is dedicated to explaining each scheme. Future education pages would fit (§4.8). |
| **Zakat on salary (WP)** | zakat on salary calculator KL | kalkulator zakat pendapatan WP | do | **Partial**: off by default and information only. Not a target for `/`. |
| **Budget 2027 / "2027 take-home"** | take home pay 2027 · Budget 2027 income tax | gaji bersih 2027 · bajet 2027 cukai | know | **Not a target.** The rules aren't law yet. A future page *about* the proposals, labelled "not yet law", could answer it as information (CLAUDE.md). Never in a title or description as if in force. |
| **Programmatic salary pages** | RM5000 salary take home Malaysia · RM3000 gaji bersih | | do | **Not now [J].** A page per salary is the classic play, but at scale it risks Google's scaled-content/doorway policies, and a fixed figure for a fixed profile starts to look like a personal claim. Revisit as one worked-examples page with sources, if at all. |

**Language [C][J]:**
- The brief says English only for now, written for internationalisation.
- Malay-language queries ("gaji bersih", "KWSP", "PERKESO", "SIP") won't rank on an English page just because of a meta tag. The text that does it is visible, natural Malay on a Malay URL.
- Until Malay exists, the cheap, honest step is to use Malay scheme names where the brand already allows it: plain name first, then the acronym, for example "Employees Provident Fund (EPF, or KWSP)". That needs owner sign-off (question 5).

### 2.2 `/`: the Salary screen

**Primary intent:** "show me what this salary turns into". Secondary: "what do EPF/SOCSO/EIS/PCB take", and "what does my employer pay".

| Tag | Proposed value | Notes |
|---|---|---|
| `<title>` (58 chars) | **Malaysia salary calculator: take-home, EPF, PCB · Petawang** | Generic words first, because the brand has no recognition yet; Petawang last, as the site name. Sentence case. "Take-home" is the domain term. Alternative if the owner wants brand-led (question 2): "Petawang: your salary breakdown in Malaysia" (43). |
| Meta description (142) | **See where a monthly salary goes in Malaysia: EPF, SOCSO, EIS, PCB and take-home, plus what your employer pays. Using 2026 rules, with sources.** | Describes; doesn't promise or advise. The year comes from the calculator's latest year that is law, so it changes only when a new year's rules are law. Alternative (144): "Enter a monthly salary and see your take-home after EPF, SOCSO, EIS and PCB (income tax), using 2026 rules. What you enter stays on your device." |
| Canonical | `<link rel="canonical" href="https://finance.alserembani.com/">` | Absolute; drops `?utm=` and similar. The origin comes from one constant (question 1). |
| Robots | none (index, follow is the default) | |
| `og:type` | `website` | ogp.me lists `og:title`, `og:type`, `og:image` and `og:url` as required [R: ogp.me]. |
| `og:url` | the canonical | |
| `og:title` | **Salary breakdown for Malaysia** | Shorter than `<title>`; chat apps cut long titles. |
| `og:description` | the meta description | |
| `og:site_name` | **Petawang** | Google's site-name system also reads `og:site_name` [R*]. |
| `og:locale` | `en_MY` | **Unverified** whether Meta's locale list accepts `en_MY`. If it doesn't, leave the tag out rather than claim `en_GB`. #113 added it (`en_MY`, `ms_MY` and `og:locale:alternate`, only on pages with a Malay twin), pending that check at launch (docs/deploy.md, #114). |
| `og:image` | `https://finance.alserembani.com/og/salary.<hash>.png` | §3 |
| `og:image:width` / `height` | 1200 / 630 | Lets previews lay out before fetching. |
| `og:image:type` | `image/png` | |
| `og:image:alt` | **Petawang: salary breakdown for Malaysia. Take-home after EPF, SOCSO, EIS and PCB, using 2026 rules.** | ogp.me: a page with `og:image` "should specify `og:image:alt`" [R]. |
| `twitter:card` | `summary_large_image` | X reads `og:title`, `og:description` and `og:image` when there are no `twitter:` equivalents, so only the card type is needed. X's current docs couldn't be reached; this is from secondary sources and my experience [R*][J]. |
| `twitter:image:alt` | same as `og:image:alt` | |
| `theme-color` | `#f8f6f1` with `media="(prefers-color-scheme: light)"`, `#0e1a20` for dark | `paper-50` and `ink-950` from `src/styles.css` [C] |
| `<html lang>` | `en-MY` | Matches `I18nProvider locale="en-MY"` [C]. Mostly helps screen readers and spell-checkers. [J] Google doesn't rely on `lang` for language detection, but it costs nothing. |

**JSON-LD: one `@graph` on `/` [J, with R*]:**

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://finance.alserembani.com/#website",
      "url": "https://finance.alserembani.com/",
      "name": "Petawang",
      "alternateName": "Peta Wang",
      "inLanguage": "en-MY"
    },
    {
      "@type": "WebApplication",
      "@id": "https://finance.alserembani.com/#salary",
      "name": "Petawang salary breakdown",
      "url": "https://finance.alserembani.com/",
      "description": "<the meta description>",
      "applicationCategory": "FinanceApplication",
      "operatingSystem": "Any",
      "browserRequirements": "Requires JavaScript.",
      "isAccessibleForFree": true,
      "inLanguage": "en-MY",
      "isPartOf": { "@id": "https://finance.alserembani.com/#website" }
    }
  ]
}
```

- **`WebSite`:** Google's site-name docs want `WebSite` on the home page, at the domain or subdomain root, with `name` and optionally `alternateName` [R*].
  - Check with the owner whether "Peta Wang" is wanted as an `alternateName`. `docs/brand.md` says not to *display* it that way, because it reads as a person's name. Dropping it is safe.
- **`WebApplication`, not `SoftwareApplication`:** it's the more specific schema.org type (a subtype of SoftwareApplication) for an app that runs in the browser, and it has `browserRequirements` [R*].
  - **No rich result is expected either way.** Google's software-app rich result needs a rating or a review [R*], and Petawang has neither. Inventing them would break Google's policies and the brand's honesty, so `aggregateRating` and `review` are never added.
  - The point of the markup is clear entity data, for Google and for AI readers ("usable by people and by AI", `docs/brief.md`).
- **No `offers` [J]:** `"price": "0"` is true, but `isAccessibleForFree` says it without product-listing language.
- **No `FAQPage`:** Google limited FAQ rich results to well-known government and health sites in August 2023 [R*]. One later trade report says the feature was retired altogether in 2026; that couldn't be confirmed against Google's own docs [R*]. Either way there's no on-page FAQ, and markup must describe visible content.
  - If the owner approves the visible explainer (question 4) and it ends up in question-and-answer form, the markup still earns nothing.
- **No `publisher` or `author` yet.** That waits on the About/methodology question (question 11).

### 2.3 Unknown addresses: the not-found page

**Intent:** none to rank for. The goal is that it's never indexed, and that a person who lands there gets back to the Salary screen (#25).

| Tag | Value |
|---|---|
| Status | **404** (§4.5) |
| `<title>` | **Page not found · Petawang** |
| Robots | `<meta name="robots" content="noindex">`. The 404 status is what counts; the tag is a second line of defence in case the fallback is ever changed back. |
| Description | **The address you followed has no page. The salary breakdown is on the home page.** (79). Previews of a mistyped link show this. |
| Canonical | none. A 404 shouldn't claim a canonical. |
| `og:*` / `twitter:*` | `og:title` "Page not found", the description, and the **site default image** (§3.2). No `og:url`, because there's no stable URL. |
| JSON-LD | none |

The on-page wording comes from #25, in the brand voice.

---

## 3. Open Graph images

### 3.1 Design: `/` (Salary)

A 1200×630 PNG in the light theme, built from the tokens in `src/styles.css` [C]. A satori spike rendered it in this session [T]:
- **Ground:** `paper-50` `#f8f6f1`.
- **Contour lines:** `ochre-600` `#b7791f`, in the shape `ContourLines` draws (the same `rings()` maths), centred top-right.
  - They need fading towards the text, as the brand says ("faded towards text"). Use a paper-to-transparent `linear-gradient` overlay; satori supports gradients. The spike didn't fade them yet.
- **Mark:** at 72 px, on `teal-700` `#0a6b6c`, using `Mark.tsx`'s exact paths.
- **Wordmark:** "petawang" in Fraunces 600, `ink-900` `#14212b`.
- **Text:**

| Element | Text | Type |
|---|---|---|
| Title | **Salary breakdown for Malaysia** | Fraunces 600, about 72 px, `ink-900` |
| Line | **Take-home after EPF, SOCSO, EIS and PCB, using 2026 rules.** | Inter 400, 32 px, `ink-700` `#4a5762` |
| Foot | **Your money, mapped.** | Inter 400, 24 px, `ink-700` |

- **No figures and no example breakdown.** An "RM 5,000 → RM 4,3xx" card reads as a claim about someone's pay, goes stale with every rule change, and edges towards advice. That's the issue's own concern, and I agree [J].
- **Text in an image vs the brief's "no text in images":** that rule exists so translation stays possible. Here the text comes from the same string table as the meta tags, and one image is generated per locale, so a Malay page gets a Malay image. That keeps the rule's reason. The owner should confirm (question 6).
- **Safe area [J]:** keep text within the left 760 px and 72 px of the edges. Some clients crop to a square or about 1.91:1 centre; the mark and title survive a centre-square crop at the size used.
- **Weight:** the spike's PNG is 105 KB [T]. Keep each image under 300 KB.
  - Meta's WhatsApp Business Platform *Link previews* page asks for an image under **600 KB**, at least 300 px wide, with an aspect ratio of 4:1 or narrower [R*].
  - Forum reports put the limit at about 300 KB [R*: user reports].
  - 300 KB satisfies both.

### 3.2 Design: the site default, used by the not-found page and as every page's fallback

The same frame, without the page title:
- the wordmark large;
- **Your money, mapped.** as the line;
- the contour lines.

It's what any page without its own entry gets, so a share never shows a blank.

### 3.3 How the images are made: options compared

All three run at build time and are self-hosted, with no third-party service and nothing about a user in them.

| | Playwright screenshot of a build-only route | **satori + resvg** (recommended) | Static SVG → PNG |
|---|---|---|---|
| **Fidelity** | Highest: the real components, Tailwind tokens and fonts. | High: flexbox only, a subset of CSS. Tokens are passed in as values, not classes. | Whatever is drawn by hand. |
| **Reuses `src/design-system`** | Yes, directly. | The mark's paths and `rings()` maths can be shared through a small pure module. The components themselves can't be rendered, because they use Tailwind classes and hooks. | No. |
| **Runs in Workers Builds** | **Needs Chromium there:** about 170 MB from Playwright's CDN, plus system libraries that may need root. Slow and fragile in a build image we don't control. The alternative is generating in GitHub Actions and committing the PNGs, which adds a "stale image" check and binary diffs. | **Yes.** Pure JS plus a prebuilt resvg binary from npm (or `@resvg/resvg-wasm`). The spike rendered in **0.41 s** [T]. | Yes. |
| **Deterministic** | Font rendering differs between machines, so pixel checks are flaky. | Yes: the same inputs give the same bytes on any OS. | Yes. |
| **Fonts** | Fontsource woff2, already installed. | Needs **woff, ttf or otf, not woff2**, and **static** weights. `@fontsource/fraunces` and `@fontsource/inter` (the non-variable packages) ship `.woff` [T]. That's a devDependency, never shipped to users. | Text must be converted to outlines. |
| **i18n** | From strings. | From strings. | Text is baked in by hand. **Breaks the brief's rule.** |
| **New dependencies** | none (Playwright is already a devDependency) | `satori` (MPL-2.0), `@resvg/resvg-js` (MPL-2.0), and two Fontsource static packages (OFL) [T]. Build-time only. | none |
| **Risk** | build environment | a CSS subset (no masks; use gradient overlays) | upkeep, i18n |

**Recommendation: satori + resvg, inside a small Vite plugin [J].**
- **Why not Playwright:** it gives the best look, but it puts a browser in the deploy path. The repo already keeps the deploy lean, and Workers Builds runs only `bun run build`.
- **Why not static SVG:** it breaks the i18n rule.
- **What satori renders:** just enough brand to be recognisable, from the same tokens and the same mark geometry.
- **Keep the tokens in step:** move `rings()` and the mark's paths into a pure module (for example `src/design-system/brand/geometry.ts`) that both `Mark`/`ContourLines` and the generator import. Read the colour values from `src/styles.css` at build time, or keep a constant with a unit test that it matches the CSS.
- **Never fetch:** don't set satori's `loadAdditionalAsset`, and don't use emoji CDNs or `@vercel/og`.

### 3.4 Fit with the CSP and `_headers`

- **CSP:** `og:image` isn't loaded by the page, so `img-src 'self'` doesn't apply. Icons are loaded by the page; they're same-origin, and no violation was raised [T].
- **Where the images live:** `dist/og/<page>.<hash>.png`.
  - The hash in the name means a changed image gets a new URL, which matters because Facebook, LinkedIn and others cache previews by image URL [J].
  - Keep them out of `/assets/`, so their own header rule doesn't touch the app's bundles.
- **`_headers` rule,** tested in `wrangler dev` [T]:

  ```
  /og/*
    ! Cache-Control
    Cache-Control: public, max-age=31536000, immutable
    ! Cross-Origin-Resource-Policy
    Cross-Origin-Resource-Policy: cross-origin
  ```

  - The `! Name` detach follows the repo's rule that only `/*` sets a header which another rule also sets (otherwise Cloudflare joins the two values with a comma). Cloudflare documents detach as running in file order, so this block must come after `/*` [R: Cloudflare, *Headers*]. Served result [T]: `Cache-Control: public, max-age=31536000, immutable` and `Cross-Origin-Resource-Policy: cross-origin`.
  - **Is the CORP change needed?** Crawlers fetch on the server and ignore CORP. It only matters to a client that hotlinks the image inside a browser page. It's narrow, the images are public by design, and it removes one way a preview can fail. It's still a change to ADR-0006's headers, so it's question 9.
- **The hashed URL** is written into each page's HTML shell, which is `no-cache`, so a deploy picks up the new image at once.

### 3.5 How a future page gets its own image

1. Add the page to the one page registry (§4.1) with its `og: { title, line }` strings.
2. The build renders `dist/og/<id>.<hash>.png` and writes the tags into that page's shell.
3. A unit test fails if any production route lacks a registry entry, if a title or line overflows its box (satori reports the layout), or if an image is over the size budget.

A page that doesn't care gets the site default (§3.2), never nothing.

### 3.6 Several images per page, and a square thumbnail

Asked by the owner on 2026-12-06.

**What the protocol allows** [R: ogp.me source, `content/index.markdown`, "Arrays" and "Structured Properties", read 2026-12-06]:
- **Repeating is allowed:** "If a tag can have multiple values, just put multiple versions of the same `<meta>` tag on your page. **The first tag (from top to bottom) is given preference during conflicts.**"
- **Structured properties attach to the image declared just before them:** `og:image:width`, `:height`, `:type`, `:alt`, `:url` and `:secure_url` belong to the most recent `og:image` above them. "Whenever another root element is parsed, that structured property is considered to be done and another one is started."
  - So each image's `:width`, `:height` and `:alt` must sit directly under its own `og:image`.
  - ogp.me's own example: three images, where the second has no size because none followed it.
- **The protocol doesn't say what a consumer does with the second and later images.** Only that the first wins a conflict.

**What each platform does with more than one,** from its own docs where they exist:

| Platform | Its own docs on several `og:image` | What's known otherwise | Read |
|---|---|---|---|
| **Facebook** | *A Guide to Sharing for Webmasters*: `og:image` is "the URL of the image that appears when someone shares the content". **Doesn't cover several.** | Yoast's tests: the first is used [R*: third party]. | 2026-12-06 [R*] |
| **X** | *Cards markup* (developer.x.com/cards/markup) is reported to redirect to a generic overview now. The surviving text gives under 5 MB, JPG/PNG/WEBP/GIF, and **one** `twitter:image`. If it's missing, X falls back to `og:image`. **Doesn't cover several.** | `summary` is a square crop, minimum 144×144. `summary_large_image` is about 2:1, minimum 300×157; below that it's reportedly downgraded to `summary` [R*: archived docs and third parties]. | 2026-12-06 [R*] |
| **LinkedIn** | Help article *Make your website shareable on LinkedIn* (answer 46687) lists `og:title`, `og:image`, `og:description` and `og:url`; its full text couldn't be opened. **Doesn't cover several, as far as the extract goes.** | Guides say the first is used [R*: third party]. | 2026-12-06 [R*] |
| **WhatsApp** | WhatsApp Business Platform *Link previews* (developers.facebook.com, updated 21 May 2026): under 600 KB, at least 300 px wide, 4:1 or narrower. **Doesn't cover several.** Written for business messages; the consumer app is assumed to behave the same, but the page doesn't say so. | | 2026-12-06 [R*] |
| **Telegram** | **No official page found** on link-preview metadata. | Third parties and the Instant View contest notes say `og:image` is the thumbnail source. | 2026-12-06 [R*] |
| **Slack** | *Unfurling links in messages* (docs.slack.dev) describes classic unfurling from page metadata. **The extract doesn't say which image tag wins, or what it does with several.** | Third parties disagree on whether Slack prefers `twitter:` tags. | 2026-12-06 [R*] |
| **iMessage** | Apple TN2444 *Best Practices for Link Previews in Messages*, and its successor TN3156 (not opened). Messages builds previews from the page's Open Graph metadata, and **JavaScript doesn't run** (Apple tech talk 205). **The extract doesn't cover several images.** | [J, from memory of TN2444] Messages uses a page icon (`apple-touch-icon` or `icon`) when there's no image. That's the one place a square image is used, and it's the app icon (§4.6), not an OG image. | 2026-12-06 [R*] |

**Conclusion [J]:**
- **No platform documents using anything but one image.** The only rule in a spec is "first wins".
- **Ship one `og:image` per page:** the 1200×630 card, first and alone, with its own `:width`, `:height`, `:type` and `:alt` directly under it.
- **A second `og:image` buys nothing** that can be shown. It costs bytes on every crawl, and it would confuse any consumer that doesn't follow "first wins".

**`twitter:image` and the card type:**
- `summary_large_image` shows the wide card; `summary` shows a small square crop beside the text.
- **The only documented way to steer one platform to a different image** is a separate `twitter:image` (X, and possibly Slack). But a square `twitter:image` only makes sense with `twitter:card=summary`, which gives up the large card on X.
- **Recommendation:** `summary_large_image` and no separate `twitter:image`, so X uses `og:image`.

**A separate square image for small thumbnails?** **Recommendation: no.**
- **No platform can be steered to it** through Open Graph. WhatsApp, Telegram, iMessage and LinkedIn choose small or large layouts themselves, and crop the one `og:image` when they show it small [R*: platform behaviour reported by third parties; no platform documents the crop].
- **Design for the crop instead.** Keep the mark, and ideally the start of the title, inside a centred 630×630 square of the 1200×630 card. Check it in the prototype's crop views (below).
- **Square brand images still have their places:** the icon set (§4.6) is what iMessage and browsers use when they want a square, and it comes from the same mark.

**The owner's prototype** (branch `prototype/27-og`, commit `16447d7`, route `/showcase/og-prototype`, four variants A–D) was read but not changed:
- **It's a React route** built from the real `Wordmark`, `Mark` and `ContourLines`, with a `?bare=1` mode "for a screenshot", and it shows each card cropped as chat apps crop it. That fits the Playwright option in §3.3 better than satori.
- **Which way to go:**
  - If the owner prefers one of its designs exactly as rendered, the Playwright path (generated in Actions and committed, or a browser in the build) is the honest way to keep it.
  - If satori is kept, the chosen variant needs porting to satori's flexbox subset. Variant B's dark theme and A's italic Fraunces foot line need checking there; the italic means bundling an italic static font.
- **Differences from this document:**
  - The prototype uses the path `/salary` (production uses `/`) and adds a Commitments card.
  - Its line is "See where each ringgit goes, from EPF to income tax." (from the brand's short about text). §3.1 proposes "Take-home after EPF, SOCSO, EIS and PCB, using 2026 rules."
  - Both are within the voice. The prototype's line ages better because it has no year; this document's names the schemes people search for. Question 6 now includes this choice.

---

## 4. Technical plan

### 4.1 Head tags: prerender vs static tags vs per-route head management

| Option | Crawlers that render (Google) | Crawlers that don't, and chat previews | CSP and ADR-0006 | Cost |
|---|---|---|---|---|
| **A. Static tags in `index.html`** | fine | fine for `/` only. Every address gets `/`'s tags, including unknown ones. | none | trivial, but it doesn't scale past one page, and the 404 claims to be the Salary page |
| **B. TanStack Router `head` + `<HeadContent />` only** | fine after JS | **nothing**: the tags exist only after JS runs | none: tested, no violation [T] | low, but it doesn't fix previews |
| **C. Per-route HTML shells generated at build** (recommended) | fine | **fine for every page** | none: the body stays the empty `#app`, so `style-src` is untouched | a small Vite plugin |
| **D. Full prerender of the body** | best | best: real text without JS | **Breaks `style-src`**: React writes `style=` attributes (for example `ContourLines`' `maskImage`, `Mark`'s `transformBox`) [C], which the hash-only `style-src` blocks. ADR-0006's last bullet. Also hydration against saved Details in localStorage: a returning visitor's collapsed card vs the prerendered open form. | high |

**Tested facts behind this table [T]:**
- TanStack Router 1.170 supports `head: () => ({ meta: [...] })`, including `{ "script:ld+json": {...} }`, through `<HeadContent />` in an SPA.
- React 19 hoists the `<title>` and `<meta>` into `<head>`.
- **It doesn't replace tags already in `index.html`:** the test page ended up with **two `<title>` elements and two `meta[name=description]`**. So A and B together give duplicates.

**Recommendation: C now, D only if question 3 says so [J].**
- **The registry:** one source of truth, `src/seo/pages.ts` (a list of `{ path, file, title, description, og, jsonLd, robots }`), plus the site origin as one constant.
- **What the plugin writes,** from `index.html` as the template, in `generateBundle`/`closeBundle`:
  - `dist/index.html`, and `dist/<name>.html` for each future page. Use flat files, not folders: tested, `/savings` serves `savings.html` with a 200, and `/savings.html` 307s to `/savings`, while a `savings/index.html` folder forces `/savings/` [T];
  - `dist/404.html`;
  - `dist/sitemap.xml`;
  - `dist/og/*.png` and the icon set.
- **Client-side titles:** with one indexable page there's nothing to sync. When a second page arrives, set `document.title` from the same registry on route change (a `useEffect` in the root route, or TanStack `head` with **only** `title`, since meta tags from `head` would duplicate the static ones). Previews and crawlers never depend on it.
- **Visible text:** C fixes previews and tags, but not what a non-rendering crawler can read. That needs either D or visible static text (question 4). AI-assistant fetchers (ChatGPT-User, OAI-SearchBot, PerplexityBot and similar) mostly don't run JS [J]. For them the meta description and JSON-LD would be all there is.

### 4.2 JSON-LD under `script-src 'self'` [T]

- **Static** `<script type="application/ld+json">` in the HTML shell: **no CSP violation** in Chromium 158 under the exact production policy, served by `vite preview`.
- **Rendered by TanStack's `HeadContent`** (React's `dangerouslySetInnerHTML`, placed inside `#app`): **no violation**.
- **Control:** an inline `text/javascript` script added the same way **was blocked**, and the `securitypolicyviolation` event fired (`script-src-elem`). So the detector worked.
- **Why:** HTML only runs a `<script>` whose type is JavaScript or a module. A data block isn't "executed", so CSP's inline-script check never applies to it.
- **`vite build`** passes the JSON-LD block through unchanged [T].
- **Escaping:** the JSON must be written with `<` escaped as `<`, so a string can never close the tag. TanStack's `script:ld+json` does this through `escapeHtml` [C: `@tanstack/react-router` `headContentUtils.js`]. The build plugin must do the same.

### 4.3 `robots.txt`

Add `public/robots.txt`:

```
User-agent: *
Allow: /

Sitemap: https://finance.alserembani.com/sitemap.xml
```

Cloudflare prepends its managed block, so the training-crawler rules stay [R: Cloudflare, *robots.txt setting*]. Then check that the live file holds both. No `Disallow` for `/assets/`: Google needs the JS and CSS to render.

### 4.4 `sitemap.xml`

- **Generated** from the registry, every indexable page with its canonical URL. Today that's one URL.
- **`lastmod`:** only if it's true, meaning the date the page's content or rules last changed, kept in the registry. Not the build date.
- **`priority` and `changefreq`:** leave them out. Google is widely reported to ignore them [R*: third-party; Google's sitemap page couldn't be opened].
- **Submit** in Search Console and Bing Webmaster Tools (§5).

### 4.5 A real 404 for unknown addresses: `404-page` instead of the SPA fallback

**Change `wrangler.jsonc` `assets.not_found_handling` from `"single-page-application"` to `"404-page"`**, and have the build write `dist/404.html`. That's the app shell with the not-found head and `noindex`; the router then shows #25's `notFoundComponent`.

Tested in `wrangler dev` with wrangler 4.170.0 [T]:

| Request | Today (SPA) | With `404-page` |
|---|---|---|
| `/` | 200 shell | 200, `index.html` |
| `/foo` (navigation and not) | **200** shell | **404**, `404.html`, **with the `/*` headers including the CSP** |
| `/robots.txt` before one exists | Cloudflare-made (live) | 404 locally. Live, Cloudflare's managed file sits in front. |
| `/savings` with `dist/savings.html` | n/a | 200 |
| `/assets/nope.js`, not a navigation | 404 `no-store` (worker) | **unchanged**: 404 `no-store` from `worker/not-found.js` |
| `/assets/nope.js`, typed into the address bar | 200 shell with the one-year cache (ADR-0006, accepted) | **404** `404.html`, still with the one-year `immutable` cache from `/assets/*` (the same trade-off, now with an honest status) |

**What changes:**
- ADR-0006 needs an amendment, because it names SPA mode and explains the worker in its terms. `e2e/headers.spec.ts` checks `wrangler.jsonc` and the unknown-path behaviour, so it changes with it.
- **The rule this creates:** every client route must exist as a file, or a direct visit 404s. The registry guarantees it, and a test compares the production route tree with the registry.
- **Why not have the Worker decide (`run_worker_first`)?** Responses the Worker builds don't get `_headers`, so the CSP would be lost (ADR-0006) [C]. `404-page` keeps everything in Cloudflare's asset serving.
- **Cloudflare's own description:** with `404-page`, a request that matches no file gets "the nearest `404.html` … with a `404 Not Found` status", and navigations go to asset serving before a Worker under the 2025-04-01 compatibility behaviour [R: Cloudflare, *Static Site Generation*; *Compatibility flags*].

### 4.6 Favicons, app icons and manifest

From `Mark.tsx`'s paths, rendered by the same resvg pipeline [J]:

| File | Size | Use |
|---|---|---|
| `/favicon.ico` | 32 (+16, 48) | Browsers request it unasked. Today it returns HTML [L]. |
| `/favicon.svg` | vector | `<link rel="icon" type="image/svg+xml">`. Can follow dark mode with a `prefers-color-scheme` rule inside the SVG (a `<style>` inside an image isn't governed by the page's CSP). Check this when it's built. |
| `/apple-touch-icon.png` | 180 | iOS home screen |
| `/icon-192.png`, `/icon-512.png`, `/icon-512-maskable.png` | 192, 512 | manifest |
| `/manifest.webmanifest` | | `name` "Petawang", `short_name` "Petawang", `start_url` "/", `display` "browser" or "standalone" (question 12), `background_color` `#f8f6f1`, `theme_color` `#f8f6f1`, icons |

- **[J]** Google shows a site's favicon in results when it's square, at least 48×48, and at a stable URL linked from the home page. That's from my reading of Google's favicon guidelines, not re-read today.
- **CSP:** `manifest-src 'self'` and `img-src 'self'` already allow all of it. The test page with `<link rel="icon">` and `<link rel="manifest">` raised no violation [T].
- **Not a PWA:** `worker-src 'none'` rules out a service worker, and offline use isn't in scope.
- **The mark is "a first sketch"** (`docs/brand.md`), with checking at favicon size still open. Generating the icons from the component means a refined mark updates them for free.

### 4.7 `hreflang`, if Malay is added

**[R*][J]**
- **Separate URLs per language,** for example `/ms` and `/ms/...`, or `ms.` on the domain. Never one URL that changes with `Accept-Language` or a saved preference: Google crawls without either and would only ever see one language.
- **No automatic redirect by language.** A saved choice may redirect a person (on the device, ADR-0002), but never a crawler without the saved value.
- **Each page lists all its versions,** including itself, both ways: `hreflang="en-MY"`, `hreflang="ms-MY"` and `hreflang="x-default"` (English). This goes in the head shells, or in the sitemap with `xhtml:link`.
- **Per locale:** `og:locale` plus `og:locale:alternate` [R: ogp.me], one OG image per locale (§3.1), and `<html lang>`.
- **The registry grows a locale dimension:** `{ path, locale, alternates }`.
- **Copy:** Malay titles need a native-speaker review. Draft for `/ms` (53): "Kalkulator gaji bersih: KWSP, PERKESO, PCB · Petawang".

### 4.8 How a future section gets SEO

1. **Add a registry entry** (path, title ≤60, description ≤155, OG strings, JSON-LD type, robots). The build then gives it a head shell, a sitemap entry and an OG image.
2. **JSON-LD by kind:**
   - a calculator section (Commitments): `WebApplication`;
   - an explainer (for example "How PCB is worked out", with sources): `Article` or `WebPage`, with `dateModified` and a `citation` to the official sources. This fits the brief's "Open" value and the single-scheme query cluster.
   - Your map: `WebPage`, `noindex`? It shows only the person's own data, so with no saved data it's an empty state; decide when it's built.
3. **Tests the registry enforces:** lengths, a banned-word list taken from `docs/brand.md`'s "Avoid" column ("should", "best", "recommend", "guaranteed"…), and "2027" only next to "not law".

---

## 5. Privacy check (ADR-0002)

| Item | Phones home? | Verdict |
|---|---|---|
| Head tags, JSON-LD, sitemap, robots | no: static text | ok |
| OG images and icons | no: built from local fonts and code, served from this origin | ok. **Never** a dynamic OG image that carries a person's figures (ADR-0002 rules out shared links with figures). |
| satori at build | only if `loadAdditionalAsset` or an emoji CDN is set up | ok if neither is used, and a test can assert the generator makes no network calls |
| Fonts for the generator | devDependencies from npm at install | ok, nothing at runtime |
| Google Search Console | Verify with a **DNS TXT record** in Cloudflare DNS (preferred, nothing on the page) or an `<meta name="google-site-verification">` tag (acceptable, static). **Not** the HTML-file-with-script or Analytics/Tag Manager methods. | ok. It gets what Google already sees, nothing from people's devices. |
| Bing Webmaster Tools | import from Search Console, or DNS | ok |
| IndexNow / Cloudflare Crawler Hints | sends URLs only, from Cloudflare or the build | optional. Not user data, but a zone setting to note in `docs/deploy.md` if it's turned on. |
| Analytics of any kind | | **no** (ADR-0002, ADR-0006 already forbid it). Search Console's query report is the only traffic insight, and it comes from Google's side. |
| Preview and validator tools (Rich Results Test, Schema Markup Validator, opengraph checkers) | they fetch the public URL | ok. Never paste a URL with a person's data, and there's no such URL anyway. |

---

## 6. Open questions for the owner

Each has a recommendation. Answer yes or no, or pick an option.

1. **Domain before indexing.** Stay on `finance.alserembani.com`, or move to a Petawang domain (for example `petawang.my` or `petawang.com.my`) before the sitemap is submitted?
   - Every canonical, OG URL and the `WebSite` entity carry the origin, and moving after Google has indexed the site costs time.
   - **Recommendation:** if a move is likely within a year, buy the domain and move first. Otherwise stay, and keep the origin in one constant.
2. **Rank as a generic tool or lead with the brand?**
   - **Recommendation:** generic first, brand last: "Malaysia salary calculator: take-home, EPF, PCB · Petawang". The brand stays in `og:site_name` and `WebSite.name`.
   - Revisit once people search for "petawang".
3. **Prerender the body, or head shells only?**
   - **Recommendation:** head shells only (option C). Full prerender breaks ADR-0006's `style-src` and fights the saved-details state.
   - Revisit if non-JS readers, such as AI assistants, become a priority.
4. **Visible explanatory text on the Salary screen.** Today the first view never mentions Malaysia, EPF, SOCSO, EIS or PCB, and the sources only show with a breakdown.
   - **Recommendation:** yes. Add two or three sentences of education ("Petawang works out EPF, SOCSO, EIS and PCB for a monthly salary in Malaysia, using 2026 rules…").
   - Show the sources section in the empty state too. It's a change to spec #13 §4.1/§4.2, so it needs UX review.
   - It helps people and ranking equally, and it's the "Open" value.
5. **Malay names in English copy.** Write "Employees Provident Fund (EPF, or KWSP)" and similar for PERKESO and SIP the first time each appears?
   - **Recommendation:** yes, in the explainer only, not in the title. It's honest, matches how Malaysians search, and stays within the brand's "plain name first, then the acronym" rule.
6. **OG image content.**
   - (a) A brand card with the page's subject, no figures (recommended), or (b) an example breakdown (not recommended: reads as a claim, goes stale).
   - Also confirm that OG images may carry text, generated from the string table with one per locale, as an exception to the brief's "no text in images".
   - Which variant from `prototype/27-og` (A–D)? Its line, or §3.1's? And with it, satori (port the design) or Playwright (keep it exact)? See §3.6.
   - **Recommendation:** one 1200×630 image per page, the mark kept in the centre square for crops, no separate square OG image, no separate `twitter:image` (§3.6).
7. **The year in titles and images.**
   - **Recommendation:** "using 2026 rules" in the description, OG line and alt text, taken from the calculator's latest year that is law. Not in `<title>`.
   - Never 2027 until it's law.
8. **Real 404s.** Switch `not_found_handling` to `"404-page"` with a generated `404.html`, and amend ADR-0006?
   - **Recommendation:** yes. Tested: 404 status, CSP kept, the worker's `/assets/` rule unchanged.
9. **CORP for OG images only.** Allow `Cross-Origin-Resource-Policy: cross-origin` on `/og/*`?
   - **Recommendation:** yes, narrowly. The images are public, and it avoids broken previews in clients that hotlink.
10. **Cloudflare's managed robots.txt.** Keep the AI-training block (recommended).
    - Should search engines Baiduspider and PetalBot stay blocked? **Recommendation:** allow PetalBot, since Huawei phones use Petal Search in Malaysia; Baidu doesn't matter either way.
    - Should AI *assistants* (as opposed to training crawlers) be invited explicitly? They're allowed today. **Recommendation:** keep them allowed, in line with "usable by people and by AI".
11. **Who's behind it.** Add an About and methodology page that names the maker and the sources, and add `publisher` to the JSON-LD?
    - **Recommendation:** yes, before promoting the site. Money pages are judged on trust: who made it and how the figures are checked. It also gives single-scheme queries a home.
12. **Manifest `display`.** `"browser"` (a bookmark-style icon) or `"standalone"` (opens without browser UI)?
    - **Recommendation:** `"standalone"`. It fits returning visitors with saved details. With no service worker it isn't installable offline, which is fine.
13. **Search Console and Bing Webmaster Tools.** Verify via DNS TXT under the owner's own accounts?
    - **Recommendation:** yes, at launch. It's the only privacy-safe traffic insight.
14. **Programmatic "RM X salary" pages.** **Recommendation:** no, for now (§2.1).

---

## 7. Build issues, small and in order

Each needs the owner's answers to the questions named. Each keeps the CSP e2e suite green.

1. **Page registry and site origin** (Q1, Q2, Q7): `src/seo/pages.ts` with `/` and not-found, plus unit tests for lengths, banned words and the 2027 rule. No output yet.
2. **Head shells at build** (Q3): a Vite plugin writes `dist/index.html` with title, description, canonical, OG/Twitter, JSON-LD, `lang="en-MY"` and `theme-color`, and writes `dist/404.html`.
   - **e2e:** the raw HTML of `/` (no JS) has every tag, and the page loads with no CSP violation.
3. **Real 404** (Q8; needs #25 and issue 2): `not_found_handling: "404-page"`, amend ADR-0006, update `e2e/headers.spec.ts`.
   - Checks: an unknown path gives 404 with the CSP; a non-navigation `/assets/` miss gives the worker's `no-store` 404.
   - Add the registry-vs-route-tree test.
4. **`robots.txt` and `sitemap.xml`** (Q10): a static `robots.txt` with the `Sitemap:` line, and the sitemap generated from the registry.
   - After deploy, check the live `robots.txt` merges with Cloudflare's block, and update the zone's crawler choices if Q10 changes them.
5. **OG images** (Q6, Q9):
   - move the mark geometry and `rings()` into a shared pure module;
   - satori + resvg generator, writing `dist/og/<id>.<hash>.png`;
   - the `/og/*` `_headers` block;
   - tests: 1200×630, under 300 KB, no network access, alt text present, the default image for pages without an entry.
6. **Icons and manifest** (Q12): `favicon.ico`/`.svg`, apple-touch, 192/512/maskable, `manifest.webmanifest`, with the links in the shells. e2e: no CSP violations, and `/favicon.ico` is an image.
7. **Visible explainer and always-visible sources** (Q4, Q5): a spec change to #13 first, then the build.
8. **Launch checklist in `docs/deploy.md`** (Q13), done by hand:
   - DNS verification, submit the sitemap, URL Inspection of `/`;
   - Schema Markup Validator;
   - preview checks in WhatsApp, Telegram, Facebook's Sharing Debugger, LinkedIn Post Inspector and X;
   - `curl -I` on `/og/*`, `/favicon.ico` and an unknown path.
9. **Later:**
   - client title sync, when a second page exists;
   - About and methodology page (Q11);
   - Malay at `/ms` with `hreflang` (§4.7).

---

## Experiments

All on 2026-12-06, in a scratch copy of the repo at `4102c9d` using the repo's own `node_modules`: Vite 8, TanStack Router 1.170.46, wrangler 4.170.0, Playwright's Chromium 158.0.8127.88. The repo itself wasn't changed.

1. **Live audit [L]:**
   - `curl -D -` on `/`, `/foo`, `/showcase`, `/robots.txt`, `/sitemap.xml`, `/favicon.ico`, `/manifest.webmanifest`, `/site.webmanifest`, `/apple-touch-icon.png`, `/index.html`, `/assets/nope.js` and `/preferences.js`, plus http→https and a query string;
   - the same with nine crawler user agents, and with `Sec-Fetch-Mode: navigate`;
   - headless Chromium on `/` and `/foo` for the rendered title, headings, links and text.
2. **JSON-LD and CSP [T]:**
   - `index.html` got a static description, canonical, `og:image`, `<link rel="icon">`, `<link rel="manifest">` and an inline `application/ld+json` block. The index route got a TanStack `head` with title, description and `script:ld+json`, rendered by `<HeadContent />` in the root.
   - `bun run build`, then `vite preview` (which serves the `/*` headers from `_headers`).
   - In Chromium, a `securitypolicyviolation` listener was added before load. Result: no violations; both JSON-LD blocks present; title from the route; **duplicate `<title>` and description** (static plus route).
   - Control: an injected inline JS script was blocked and reported.
3. **404-page, flat files and `/og/*` headers [T]:**
   - `wrangler.jsonc` switched to `"404-page"`, and `dist/404.html`, `dist/commitments/index.html`, `dist/savings.html` and `dist/og/salary-abc123.png` added, with the `/og/*` block appended to `dist/_headers`.
   - `wrangler dev --local` was asked for each path with and without `Sec-Fetch-Mode: navigate`. Results are in the §4.5 table. `/commitments` 307s to `/commitments/`, and `/savings` serves `savings.html`.
4. **OG spike [T]:** satori 0.64.3 + @resvg/resvg-js 2.6.2 + @fontsource/fraunces 5.3.1 + @fontsource/inter 5.3.0 (`.woff`), in an isolated scratch folder. It rendered §3.1's design at 1200×630 in 0.41 s, 105 KB. Checked by eye: the wordmark, mark, title, line and contours render correctly; the contour fade isn't done yet.

## Sources

Read 2026-12-06.
- **Cloudflare:** read through Cloudflare's documentation search, primary text. developers.cloudflare.com itself wasn't reachable from this session.
  - *Headers* (`/workers/static-assets/headers/`): detach with `! `, file order.
  - *Static Site Generation* (`/workers/static-assets/routing/static-site-generation/`): `404-page` serves the nearest `404.html` with a 404; `html_handling` `auto-trailing-slash`.
  - *Static Assets → Routing behavior* (`/workers/static-assets/`).
  - *Single Page Application* (`/workers/static-assets/routing/single-page-application/`).
  - *Compatibility flags → Navigation requests prefer asset serving* (`/workers/configuration/compatibility-flags/`): the `200 /index.html` and `404 /404.html` fallbacks are served before a Worker.
  - *Wrangler configuration → assets* (`/workers/wrangler/configuration/`).
  - *robots.txt setting* (`/bots/additional-configurations/managed-robots-txt/`, updated 2 Nov 2026): prepends to an existing file; Content Signals; the Search Console "Syntax not understood" note.
- **Open Graph protocol, ogp.me:** source repo `facebook/open-graph-protocol` at `718f79b` (2025-06-25), `content/index.markdown`. The four required properties; `og:image:alt` "should" accompany `og:image`; `og:site_name`, `og:locale:alternate`.
- **Google Search Central** [R*], from search extracts only:
  - *Understand the JavaScript SEO basics* (`developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics`): app-shell rendering; soft 404 fixes.
  - *Influencing your title links* (`/search/docs/appearance/title-link`) and *Control your snippets* (`/search/docs/appearance/snippet`).
  - *Provide a site name* (`/search/docs/appearance/site-names`).
  - *Software app (SoftwareApplication) structured data* (`/search/docs/appearance/structured-data/software-app`).
  - *Changes to HowTo and FAQ rich results* (blog, 8 Aug 2023).
  - *FAQPage structured data*.
  - *Tell Google about localized versions* and *How x-default can help you* (blog, May 2023).
- **Meta:** *A Guide to Sharing for Webmasters* (`developers.facebook.com/docs/sharing/webmasters/`), the 1 MB note [R*]. WhatsApp Business Platform *Link previews* (`developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/`, updated 21 May 2026) [R*].
- **Platforms for §3.6** [R*]:
  - X *Cards markup* (`developer.x.com/cards/markup`);
  - LinkedIn Help *Make your website shareable on LinkedIn* (`linkedin.com/help/linkedin/answer/46687`);
  - Slack *Unfurling links in messages* (`docs.slack.dev/messaging/unfurling-links-in-messages/`);
  - Apple TN2444 *Best Practices for Link Previews in Messages* (`developer.apple.com/library/archive/technotes/tn2444/`) and Apple tech talk 205. TN3156 wasn't found.
  - Telegram: no official page found.
- **schema.org:** `WebApplication` (a subtype of `SoftwareApplication`; `browserRequirements`) [R*], via search extracts of schema.org and Google's markup reference.
- **Secondary, used only where marked:** Search Engine Land on sitemap `priority`/`changefreq`; reports on the 2026 FAQ retirement and on X card image specs, since X's markup docs now redirect.
- **This repo [C]:** ADR-0001, 0002 and 0006, `docs/brief.md`, `docs/brand.md`, `CONTEXT.md`, spec #13, issue #25, `index.html`, `public/_headers`, `wrangler.jsonc`, `worker/not-found.js`, `vite.config.ts`, `src/routes/*`, `src/design-system/brand/*`, `src/styles.css`.

**Not opened, so to re-check before building:** Google's own pages for the [R*] claims, X's card docs, Meta's `og:locale` list, and Google's favicon guidelines (§4.6 is from memory).
