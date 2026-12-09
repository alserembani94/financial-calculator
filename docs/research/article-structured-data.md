# How article pages describe themselves to search engines and link their twins

Researched 2026-12-09 for #161 (part of #138, articles). **Research only:** no source, config or test file was changed when it was written. The owner's answers and what #168 built from them are in [What was built (#168)](#what-was-built-168): articles are an `Article`, not the `BlogPosting` recommended below.

The code was read from `origin/main` at the time of writing (`git show origin/main:<path>`), not from this branch. The article file's shape is the one settled in #141, and the addresses are the ones settled in #143.

Markers: **[C]** read in this repo's code on `origin/main`; **[D]** primary doc, read **through web search excerpts only**, because this session's network blocked `developers.google.com` and `schema.org` (WebFetch: `ENOTFOUND`). Re-read the wording on the pages themselves when those hosts are allowed. **[S]** a secondary source, used only where the primary page couldn't be opened; **[J]** judgement.

## The short answer

- **Type: `BlogPosting`**, in the same `@graph` as the site and publisher nodes that every page already carries. (`Article` would be equally eligible; see §3.1.)
- **Properties per article:** `@id`, `url`, `headline`, `description`, `inLanguage`, `datePublished`, `dateModified`, `author` (humans only, one node each, with `url` where the byline links), `publisher` (the existing node), `image` (the article's own card), `citation` (its sources, as the education pages do), and `isPartOf`.
- **List pages:** a `CollectionPage`, **without an `ItemList`**. Google gives article lists no rich result, so an `ItemList` would be extra code that changes nothing in search.
- **Twins: the existing scheme applies unchanged.** That covers the self-canonical, the `hreflang` set with `x-default` = English, and both addresses in the sitemap with `lastmod` from the page's own date. Articles meet its one precondition by construction, because #141 makes the build fail when either language is missing.
- **Build changes:** the registry must take entries generated from the article files, not only the hand-written ones. The title module, the route check and the head tags each need a small change (§5).

## 1. How the build writes head tags today [C]

**The registry: `src/seo/pages.ts`.**
- Each page is a `PageEntry`: `id`, `lang?`, `path?`, `file`, `title` (≤60 characters), `description` (≤155), `og` (title, card name/line/alt/tagline), `jsonLd?`, `robots?`, `dateModified?` (a YYYY-MM-DD day, never the build date) and `llms?`.
- `entriesIn(graph, year, who)` lists the pages by hand: salary, map, the four schemes, about and not-found.
- `builtPages(malay)` returns the English pages and, with Malay on, `malayTwins()`. Each twin has `id` `ms-<id>`, `path` `pageHref("ms", path)`, `file` `ms/<file>` and the Malay tagline on its card. `malayTwins` throws if an English page has no Malay words.

**The JSON-LD.**
- Every page carries one `@graph`. It opens with `siteNodes()`: the `WebSite` (`@id` `/#website`, `inLanguage` `[en-MY, ms-MY]` when both languages are built) and the publisher node (`@id` `/about#publisher`, from `src/about/who.ts`, `Person` or `Organization`).
- The page's own node follows:
  - `WebApplication` for salary and map;
  - `Article` for the education pages, built by `articleJsonLd`: `@id` `<url>#article`, `url`, `headline` (the h1), `description`, `inLanguage`, `datePublished`, `dateModified`, `publisher` as a reference, `citation` as `WebPage`s with a publisher and `lastReviewed`, `license` CC BY 4.0, and `isPartOf`;
  - `AboutPage` for /about.
- The education `Article`s have **no `author` and no `image`**. Dates are bare days, such as `"2026-12-06"`.

**The head: `seo-shells.ts`, `headTags()`.**
- Order: `<title>`, description, `rel=canonical` (absolute, from `ORIGIN` + `path`), the `hreflang` links, robots, `og:type` (always `website`), `og:url`, `og:title`, `og:description`, `og:site_name`, `og:locale` and `og:locale:alternate`, `og:image` with width, height, type and alt, the twitter card tags, `theme-color`, the icons, then the JSON-LD block. `jsonLdText` escapes `<`.

**`hreflang` and canonical, as the Malay launch settled them (#113).**
- `languageVersions()` pairs a page with its twin by id: `x` and `ms-x`, both with a path.
- `hreflangs()` gives each page of a pair the same set: `en-MY` → English URL, `ms-MY` → Malay URL, `x-default` → English URL.
- A page with no twin in the build gets no `hreflang` at all.
- Every page's canonical is its own address. The page at `/` names `/salary` as its canonical and has no `hreflang` (`HOME_CANONICAL`).

**The sitemap: `sitemapXml()`.**
- It lists every page that has a path and isn't `noindex`. `lastmod` comes only from `dateModified`. It has no `priority`, no `changefreq`, and **no `xhtml:link` `hreflang` lines**: "the heads are the one source of the pairs (spec #105)".
- It throws on a path outside `SAFE_PATH` (`/^\/[a-z0-9/-]*$/`) or a date that isn't a real day.

**The cards: `og-cards.ts` and `writeCards()`.**
- One 1200×630 PNG per page, drawn by satori from the entry's `Card`, at `og/<id>.<hash>.png`.
- The id must match `/^[a-z0-9-]+$/`. A page with no `line`/`alt` gets its language's default card.

**The build checks: `routeProblems()`.**
- Every route in the generated route tree's `fullPaths` needs a registry entry, unless `_redirects` sends it elsewhere.
- Every entry needs a route.
- An entry's `file` must equal `path.slice(1) + ".html"`.

**The titles: `src/seo/titles.ts`.**
- `OG_TITLES` and `OG_TITLES_MS` are fixed maps keyed by `TitledPage`.
- `titleFor()` (in the app's entry chunk) looks a title up by address from `BY_PATH`, built from those maps. An address it doesn't know gets no title change.

**`answer-files.ts`:** `llmsTxt(pages)` lists every indexable English page.

## 2. What Google and schema.org say

### 2.1 Article structured data

From *Article (Article, NewsArticle, BlogPosting) structured data*, https://developers.google.com/search/docs/appearance/structured-data/article:

- **Types:** one guide covers `Article`, `NewsArticle` and `BlogPosting` with the same properties [D]. Secondary write-ups add that Google asks for the most specific type that fits [S: e.g. https://kathypcarr.com/articles/article-structured-data-what-google-says].
- **Required:** none. Every property is recommended [D, confirmed by several S]. One secondary site calls them "required"; it is outnumbered and contradicts the page [S].
- **Recommended:** `author`, `author.name`, `author.url`, `dateModified`, `datePublished`, `headline`, `image` [D].
- **`author.url`:** "A link to a web page that uniquely identifies the author of the article. For example, the author's social media page, an 'about me' page, or a bio page." If that page is on your own site, Google recommends marking the author up there with profile page structured data [D].
- **Author best practices** [D; https://searchengineland.com/google-help-document-adds-author-markup-best-practices-385533, https://www.seroundtable.com/google-author-markup-best-practices-33530.html as S summaries]:
  - Include every author shown on the page.
  - List each author in its own `author` entry, never several names in one.
  - Put only the name in `author.name`, with no titles or extra text.
  - Use `@type` `Person` or `Organization`, with `url` or `sameAs` as valid URLs.
- **`image`:** the excerpt reads "multiple high-resolution images (minimum of 50K pixels when multiplying width and height) with the following aspect ratios: 16x9, 4x3, and 1x1" [D]. A 1200×630 card (756,000 px, about 1.9:1) passes the pixel minimum. It matches none of the three ratios exactly; they are a recommendation, not a requirement [J].
- **Dates:** ISO 8601. Google asks for the correct time zone (*Help Google Search know the best date for your web page*, https://developers.google.com/search/blog/2019/03/help-google-search-know-best-date-for) [D].
  - Google's video docs say a missing time zone defaults to Googlebot's [S: https://seroundtable.com/google-video-structured-data-time-timezone-36316.html]. That is not confirmed for Article.
  - One report says a bare date draws a time-zone **warning**, not an error, in the Rich Results Test [S, anecdotal]. Check in the tool.

### 2.2 List pages and `ItemList`

- Google's `ItemList` uses are carousels (https://developers.google.com/search/docs/appearance/structured-data/carousel and the beta https://developers.google.com/search/docs/appearance/structured-data/carousels-beta) [D].
  - The summary-page carousel works only together with certain types: the examples are recipes, courses, restaurants and movies.
  - The beta carousel works only with `LocalBusiness` subtypes, `Product` and `Event`, and only in some regions.
- **Neither lists `Article` or `BlogPosting`** [D, via excerpts]. So an `ItemList` of articles earns no rich result [J].

### 2.3 `inLanguage`, and twins in schema.org

- `inLanguage` is a schema.org `CreativeWork` property. The site already writes it on every page node [C].
- None of the Google excerpts list it among the Article properties Google reads. Google detects a page's language itself and relies on `hreflang` for twins [J, D for `hreflang`].
- Keep it for consistency and for other consumers. It costs nothing.
- schema.org has `workTranslation` and `translationOfWork` ("A work that is a translation of the content of this work") (https://schema.org/workTranslation, https://schema.org/translationOfWork) [D].
  - **Don't use them.** #138 says the Malay article is "written in Malay, not translated line by line", so calling it a translation would be untrue.
  - Google doesn't document reading them [J].

### 2.4 `hreflang` and canonical for twins

From *Tell Google about localized versions of your page*, https://developers.google.com/search/docs/specialty/international/localized-versions, and *How x-default can help you*, https://developers.google.com/search/blog/2023/05/x-default:

- Each version lists every variant **including itself**, and "the set of links is identical for every version of the page" [D].
- `x-default` can be "the version of the content that you consider default" [D].
- `hreflang` on only part of a site is "absolutely fine" [D].
- Translated pages aren't treated as duplicates when the main content is translated, so each twin keeps its own canonical [D]. A Malay article canonicalised to the English one would hide the Malay one.

The existing scheme does exactly this [C].

## 3. Recommendation

### 3.1 Type: `BlogPosting`

- Google treats all three types alike [D], so this choice is about meaning, not eligibility.
- An article is a dated, signed piece in Atif's voice (#138, #141). That is what `BlogPosting` describes.
- `Article` stays the type of the education pages: unsigned reference pages kept current with the rules. Two types also keep the two kinds apart in the graph [J].
- If the owner prefers one type for everything, `Article` is equally fine.

### 3.2 Properties per article

Each language's page gets the same `@graph` shape: `siteNodes()` first, then the node below. Each item follows the rule the education pages follow: only what the page shows [C].

| Property | Value | Note |
|---|---|---|
| `@type` | `BlogPosting` | |
| `@id` | `<url>#article` | Same pattern as the education pages. |
| `url` | `absolute(pageHref(lang, "/articles/<slug>"))` | |
| `headline` | The language part's title, the page's h1 | |
| `description` | The language part's description | The meta description too. |
| `inLanguage` | `LOCALE[lang]` | |
| `datePublished` | The shared part's published date | See "Dates" below. |
| `dateModified` | The updated date, or the published date if there is none | Also the entry's `dateModified`, so it reaches `lastmod`. |
| `author` | One node per **human or organisation** author | See "Authors" below. |
| `publisher` | `{ "@id": "/about#publisher" }` | The existing node. |
| `image` | `[ ImageObject ]` for the page's own card | See "Image" below. |
| `citation` | One `WebPage` per source: `name`, `url`, `publisher` `Organization` `name`, `lastReviewed` (date checked) | Same shape as `articleJsonLd`. Names in the page's language. |
| `isPartOf` | `{ "@id": "/#website" }` | |
| `license` | Only if the owner says articles are CC BY 4.0 like the education text | Open question 2. |

**Authors.**
- Take each author from the fixed list: `{ "@type": "Person", "name": <name in the page's language, or the name>, "url": <where the byline links> }`. Add `sameAs` for a public profile when there is one.
  - **Atif:** `url` is the About page in the page's language, as the byline links it (#141). If `WHO.publisher` names Atif as a `Person`, the author can be `{ "@id": "/about#publisher" }`, the same node, rather than a second one [J]. Then a search engine sees one entity as both author and publisher.
  - **Guests with no profile:** name only. `url` is recommended, not required [D].
- **Claude:** leave it out of the JSON-LD entirely, as #141 decided.
  - `contributor` expects a `Person` or `Organization`. Neither fits an AI model, and naming Anthropic would be untrue [J].
  - Google's "include all authors shown on the page" [D] doesn't conflict: the byline shows Claude as "written with", not as an author. The visible AI label is the disclosure.
- The build should **fail** if an article's JSON-LD author list comes out empty. An article "by Claude" alone has no human author to name.

**Image.**
- Use the card the page already writes: `{ "@type": "ImageObject", "url": <card url>, "width": 1200, "height": 630 }`. If the article has its own image (#141), use that instead.
- That meets Google's minimum. The 16:9, 4:3 and 1:1 set is a recommendation.
- The card generator already keeps a centred 630×630 square (`SQUARE` in `og-cards.ts`), so a 1:1 copy is cheap to add later [C][J].
- Don't add more images until Search Console or the Rich Results Test asks.

**Dates.**
- Keep the article file's dates as days (YYYY-MM-DD), as the registry does today.
- In the JSON-LD, write them as the start of that day in Malaysia: `2026-12-09T00:00:00+08:00`. This gives Google the time zone it asks for [D]. It costs one helper, and it avoids a date that reads as a day earlier in UTC [J].
- The sitemap's `lastmod` stays the bare day (`isRealDay`).
- The education pages could switch to the same form at the same time. It's optional.

**Leave out:**
- `keywords` from the tags. Google doesn't list it, and "Not in effect yet" is a status, not a topic [J].
- `workTranslation` (§2.3).
- `mainEntityOfPage` (`url` plus `@id` already say it).
- `wordCount`, `articleBody` (the text is in the HTML already, per `article-html-shell.md`).

### 3.3 List pages: `CollectionPage`, no `ItemList`

- `/articles` and `/ms/articles` get a hand-written registry entry each, as /about does.
- Their graph: `siteNodes()`, then `{ "@type": "CollectionPage", "@id": "<url>#page", url, name, description, inLanguage, publisher, isPartOf }`.
- `dateModified` is the latest `dateModified` of any article in the list. The page changes when an article is added or updated, so its sitemap `lastmod` follows.
- **No `ItemList`.** It gives articles no rich result (§2.2), and the list page links every article in its HTML anyway. Adding it later is a few lines if Google changes that [J].
- The list page's text should be in its HTML too, as the article's is. Otherwise a non-JS crawler finds no links to follow. The sitemap lists every article anyway, so this matters less [J].

### 3.4 Twins, canonical, sitemap: unchanged

- **Canonical:** each page its own address, as today.
- **`hreflang`:** `languageVersions()` pairs by `x` / `ms-x`. Give the English article the id `article-<slug>` and the Malay one `ms-article-<slug>`, with paths `/articles/<slug>` and `/ms/articles/<slug>`. Then `hreflangs()` gives both the same three links (`en-MY`, `ms-MY`, `x-default` → English) with no code change.
  - #141 makes a missing language a build failure, so an article never stands alone.
  - The list pages pair the same way (`articles` / `ms-articles`).
- **Sitemap:** both addresses, each with its own `lastmod`, still with no `xhtml:link`.
  - The two languages share the article's updated date, so a Malay-only fix also moves the English `lastmod`. That's acceptable.
  - Alternatively, give each language part its own optional updated date (open question 3).
- **Cards:** ids `article-<slug>` and `ms-article-<slug>` pass `CARD_ID`. A slug must match `[a-z0-9-]+`; check that where the article file is read, since it also has to fit `SAFE_PATH`.
- **`og:type`:** today it is always `website`. Open Graph defines `article`, with `article:published_time`, `article:modified_time` and `article:author` (https://ogp.me/#type_article) [D, from the protocol's source, as seo-strategy.md read it]. Setting `og:type` to `article` with the two dates is a small, optional head change; chat apps mostly ignore it [J].

## 4. Checks against what's already decided

- **ADR-0001:** structured data repeats only the page's own text. No `review`, `rating` or product types.
- **ADR-0002:** the JSON-LD is a static data block. Nothing is fetched, and no third-party URL is loaded (`sameAs` and `citation` URLs are only text).
- **Benchmarks rule:** `citation` keeps each source's publisher and checked date, as the education pages do.
- **Not-law rule:** dates and tags are metadata, and nothing here feeds a calculation.

## 5. What the build needs changed

1. **`src/seo/pages.ts`:**
   - An `articleEntries(articles, graph)` that turns each article file into a `PageEntry`: `id` `article-<slug>`, `path` `/articles/<slug>`, `file` `articles/<slug>.html`, title, description, card and a `blogPostingJsonLd()`.
   - A `CollectionPage` builder and the two list-page entries.
   - `entriesIn()` adds both, so `malayTwins()` and `builtPages()` pick them up unchanged.
   - Card names (≤24 characters) need a rule for articles. #141's per-language part has a card line and alt text, but no card name. Use "Articles" / "Artikel", or add a field.
2. **`src/seo/titles.ts`:** `ogTitle`/`pageTitle` take only the fixed `TitledPage` ids, and `titleFor()`'s `BY_PATH` only knows those.
   - Articles need titles by address too, without putting every article's title into the entry chunk. Options: the article route sets its own title from its own chunk, or `titleFor()` learns the `/articles/$slug` route id.
   - The 60-character `<title>` limit includes " · Petawang", which leaves about 49 characters for an article title.
3. **`seo-shells.ts` `routeProblems()`:**
   - Articles will most likely be one dynamic route, `/articles/$slug` (and `/ms/articles/$slug`). `routePaths()` would then return `'/articles/$slug'`, which has no entry, so the build fails.
   - Teach it that a `$param` route is covered by the entries whose paths match it, and that it has at least one.
   - The alternative is one generated route file per article, which the TanStack plugin would have to see.
4. **`seo-shells.ts` `headTags()`:**
   - Optional: `og:type` `article` plus `article:published_time` and `article:modified_time` for article entries. This needs a field on `PageEntry` (for example `ogType`, or `published`).
   - `writeBundle` already creates subfolders (`mkdirSync(join(dir, entry.file, ".."))`), so `articles/` and `ms/articles/` need nothing.
5. **`answer-files.ts`:** none. Articles in the registry get an `llms.txt` line in English automatically.
6. **Tests:**
   - The registry tests (title, description and card lengths, words to avoid) run over the article entries too.
   - New tests:
     - every article has both languages;
     - its JSON-LD names at least one author, and never Claude;
     - `dateModified` ≥ `datePublished`;
     - the slug fits `SAFE_PATH` and `CARD_ID`;
     - the list page's `dateModified` equals the newest article's.

## Open questions for the owner

1. **Type:** `BlogPosting` for articles, keeping `Article` for the education pages, or `Article` everywhere?
2. **Licence:** are articles under CC BY 4.0 like the education text (adds `license`), or kept as Atif's own copyright?
3. **Updated date per language:** one shared updated date (simpler; a Malay-only fix moves both), or an optional one per language?
4. **Card name** for articles (≤24 characters): a fixed "Articles" / "Artikel", or a short per-article field in the language part?
5. **Atif as author and publisher:** if `WHO.publisher` stays a `Person` named Atif, should the article's author be that same node? Recommended.

## Sources

- Google, *Article structured data*: https://developers.google.com/search/docs/appearance/structured-data/article [D, excerpts]
- Google, *Carousel (ItemList)* and *Structured data carousels (beta)*: https://developers.google.com/search/docs/appearance/structured-data/carousel, https://developers.google.com/search/docs/appearance/structured-data/carousels-beta [D, excerpts]
- Google, *Tell Google about localized versions of your page*: https://developers.google.com/search/docs/specialty/international/localized-versions [D, excerpts]
- Google Search Central blog, *How x-default can help you* (2023): https://developers.google.com/search/blog/2023/05/x-default [D, excerpts]
- Google Search Central blog, *Help Google Search know the best date for your web page* (2019): https://developers.google.com/search/blog/2019/03/help-google-search-know-best-date-for [D, excerpts]
- schema.org `workTranslation` / `translationOfWork`: https://schema.org/workTranslation, https://schema.org/translationOfWork [D, excerpts]
- Search Engine Land and Search Engine Roundtable on Google's author best practices: https://searchengineland.com/google-help-document-adds-author-markup-best-practices-385533, https://www.seroundtable.com/google-author-markup-best-practices-33530.html [S]
- Open Graph protocol, article type: https://ogp.me/#type_article
- Repo, on `origin/main`: `src/seo/pages.ts`, `src/seo/titles.ts`, `seo-shells.ts`, `og-cards.ts`, `answer-files.ts`, `src/site/language.ts`, `src/about/who.ts`. Decisions: #138, #141, #143; `docs/research/article-html-shell.md`.

## What was built (#168)

Atif's answers to the open questions are on #161 (2026-12-09): `Article`, CC BY 4.0, an updated date per language, a fixed "Articles" / "Artikel" card name, and Atif's author node as the publisher's `@id`. The build follows this doc with these choices:

- **Where:** `article-seo.ts`, build only, so none of it reaches the app's entry. `articlePages` (articles.ts) takes each article page's title, card and JSON-LD from it. `sitePages` adds the list pages' `CollectionPage` and their date, the latest of any article's in that language.
- **Titles:** `articleTitle` (src/seo/titles.ts) gives the article's title, then " · Petawang", when both fit in 60 characters, and the title alone when they don't. The Malay Budget 2027 title is 56 characters alone, 67 with the site name, so its `<title>` is the title alone. A title over 60 characters even alone fails the build. The article page uses the same helper after an in-app navigation. A per-language short title field would let a long title keep the site name; it isn't built.
- **Image:** the JSON-LD names `OWN_CARD` (src/seo/pages.ts), and the build puts the card's hashed address there when it writes the shell (`withCardUrl`, seo-shells.ts). A page that names `OWN_CARD` but shows a default card fails the build.
- **Own image:** an article's folder may hold `card.png`, a 1200×630 PNG, used as its card in every language with each language's alt text. Any other size, or a file that isn't a PNG, fails the build.
- **Authors:** humans only. Atif is `{ "@id": "/about#publisher" }` while `WHO` names a person as the publisher, and a `Person` linked to the About page in the page's language otherwise. The build fails if no human author is left.
- **Dates:** `datePublished` and `dateModified` are the day at `+08:00`. The sitemap's `lastmod` stays the bare day. `citation.lastReviewed` stays a bare day, as on the education pages.
- **`og:type`:** stays `website` on every page. Chat apps mostly ignore `article`, and the JSON-LD already carries both dates. Adding it later needs a field on `PageEntry`.
- **List pages:** they keep their language's default card.
- **Wording check:** `isArticlePage` (an id `article-…` or `ms-article-…`) names the pages the "2027 next to not law" check skips. Every other page the build writes keeps it, the list pages included (tests/article-seo.test.ts).
