# Article text is in the page's HTML, and the app always mounts

An article (`CONTEXT.md`) is the one kind of page whose text is written into its HTML at build time. Every other page's shell holds only its head tags and an empty `#app` (spec #27, option C), and that stays. Search engines queue JavaScript rendering for later, and the AI fetchers measured so far don't run it at all, so an article that exists only after the app starts is unread by most of the readers an article is for. Decided by the owner on #140 (2026-12-09), from the research in `docs/research/article-html-shell.md` (#139).

- **Build time.** The build renders each article's text from its Markdown into its page's shell (`dist/articles/<slug>.html`), inside `#app`. It is plain elements with classes only: no `style=`, no `<style>` and no script, so the Content Security Policy (ADR-0006) is unchanged and `e2e/headers.spec.ts` checks every shell for either. Images are our own files only (`img-src 'self'`, ADR-0002).
- **The app always mounts.** `src/main.tsx` starts the app on every page, even when `#app` already has content: `createRoot`, then `render` once `router.load()` has finished, so React swaps the static text for the app in one commit with no empty frame. Not `hydrateRoot`: hydration needs the app's whole first render in the HTML, which is the full prerender option C rejected. Pages other than articles are unchanged, as their `#app` is still empty.
- **No Markdown copy.** There is no `.md` copy of an article, no `llms.txt` line for its Markdown and no "Markdown for Agents" zone setting. The HTML already gives the text to fetchers that don't run JavaScript. Revisit if AI crawlers start using them.
- **No promise without JavaScript.** The text is readable with JavaScript off, but the page isn't promised to work that way: the header, the menus and the display settings need the app.

## Consequences

- A test checks that each article's text is in its built HTML (`tests/articles.test.ts`), and `e2e/headers.spec.ts` checks article shells for inline script and style along with every other shell.
- The static text and the app's article come from one element tree (`src/articles/tree.ts`), written as HTML for the shell and as React elements in the app, so their classes can't drift apart. The shell keeps the app's header's room empty above the text, with the header's border and padding round boxes as wide as its items, so the text doesn't move when the header arrives, wrapped header included (#167, CR165-1; `e2e/article-layout.spec.ts`).
- The text ships twice: once in the HTML and once in the article's own script chunk. ADR-0008's 20 KB per page limit counts the script; the HTML adds about 1.4 KB gzipped for a 40-paragraph article (#139). Nothing checks the limit yet.
- `seo-shells.ts` writes a page's static text from its registry entry's `body`, which only article entries have.
