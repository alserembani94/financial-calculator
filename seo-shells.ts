import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import type { Plugin } from "vite";
import { ICON_FILES, writeIcons } from "./icons.ts";
import { withoutEnglishOnlyRules, withoutMalayRules } from "./launch-switch.ts";
import { cardPng, HEIGHT, WIDTH } from "./og-cards.ts";
import { escapeRegExp } from "./src/escape-reg-exp.ts";
import {
	absolute,
	canonical,
	cardFor,
	DEFAULT_CARDS,
	defaultCardId,
	isRealDay,
	type JsonLd,
	langOf,
	languageVersions,
	OWN_CARD,
	PAGES,
	type PageEntry,
	SAFE_PATH,
	SITE_NAME,
} from "./src/seo/pages.ts";
import { LOCALE } from "./src/site/language.ts";
import { homeAddress, LANGUAGE_KEY } from "./src/site/saved-language.ts";
import { MALAY_PREFIX } from "./src/site/twin-href.ts";
import { HOME, LANGUAGE_NAMES } from "./src/site/wording.ts";

/** `theme-color` for each scheme: `paper-50` and `ink-950` (spec #27 §4.1). */
const THEME_COLORS = [
	["light", "#f8f6f1"],
	["dark", "#0e1a20"],
] as const;

/** The icons and the manifest, the same on every page (#34). */
const ICON_LINKS = [
	'<link rel="icon" href="/favicon.ico" sizes="32x32" />',
	'<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
	'<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
	'<link rel="manifest" href="/manifest.webmanifest" />',
];

/** Where the head tags go: straight after the viewport tag, before the scripts. */
const ANCHOR = /<meta name="viewport"[^>]*>/;
const HTML_TAG = /<html lang="[^"]*">/;

/** Escapes a value for an attribute in double quotes, or for text. */
export function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

/** JSON-LD for a `<script>` block: no `<`, so no string can close the tag or open a comment. */
export function jsonLdText(data: unknown): string {
	return JSON.stringify(data).replaceAll("<", "\\u003c");
}

/**
 * A page's JSON-LD with its own card's address at every `OWN_CARD` (#168): the address holds the
 * card's hash, so the registry can't write it. Throws when the page names its own card but shows
 * a language's default, as an article's `image` must be its own card.
 */
export function withCardUrl(entry: PageEntry, url: string): JsonLd | undefined {
	if (!entry.jsonLd) return undefined;
	const text = JSON.stringify(entry.jsonLd);
	const own = JSON.stringify(OWN_CARD);
	if (!text.includes(own)) return entry.jsonLd;
	if (
		entry.og.image === undefined &&
		cardFor(entry) === DEFAULT_CARDS[langOf(entry)]
	)
		throw new Error(
			`seo-shells: ${entry.id}'s JSON-LD names its own card, but it shows the default card`,
		);
	return JSON.parse(text.replaceAll(own, JSON.stringify(url)));
}

/** A page's share card: its absolute address and its alt text. */
export interface CardImage {
	url: string;
	alt: string;
}

/** A language's `og:locale`: Open Graph writes `en_MY`, not `en-MY`. */
const ogLocale = (entry: PageEntry) => LOCALE[langOf(entry)].replace("-", "_");

/**
 * A page's `hreflang` set (#113): each language version's full address, then `x-default`, the
 * English one, for a reader whose language is neither. The English page and its Malay twin get
 * the same set, each listing itself, as Google asks. None for a page without a twin in `pages`,
 * so a build without the Malay pages names no address under /ms.
 */
export function hreflangs(
	entry: PageEntry,
	pages: readonly PageEntry[],
): Array<{ hreflang: string; href: string }> {
	const versions = languageVersions(entry, pages);
	if (versions.length === 0) return [];
	const [english] = versions;
	return [
		...versions.map((page) => ({
			hreflang: LOCALE[langOf(page)],
			href: canonical(page) as string,
		})),
		{ hreflang: "x-default", href: canonical(english) as string },
	];
}

/**
 * One page's head tags, in spec #27 §4.1's order. `pages` is every page the build writes: with a
 * page's twin among them, the head also lists both language versions (`hreflangs`) and the
 * `og:locale`s (#113).
 */
export function headTags(
	entry: PageEntry,
	image: CardImage,
	pages: readonly PageEntry[] = [],
): string[] {
	const meta = (attr: "name" | "property", key: string, value: string) =>
		`<meta ${attr}="${key}" content="${escapeHtml(value)}" />`;
	const url = canonical(entry);
	const versions = languageVersions(entry, pages);
	const jsonLd = withCardUrl(entry, image.url);
	return [
		`<title>${escapeHtml(entry.title)}</title>`,
		meta("name", "description", entry.description),
		...(url ? [`<link rel="canonical" href="${escapeHtml(url)}" />`] : []),
		...hreflangs(entry, pages).map(
			({ hreflang, href }) =>
				`<link rel="alternate" hreflang="${hreflang}" href="${escapeHtml(href)}" />`,
		),
		...(entry.robots ? [meta("name", "robots", entry.robots)] : []),
		meta("property", "og:type", "website"),
		...(url ? [meta("property", "og:url", url)] : []),
		meta("property", "og:title", entry.og.title),
		meta("property", "og:description", entry.description),
		meta("property", "og:site_name", SITE_NAME),
		// The page's own locale, then each other version's.
		...(versions.length > 0
			? [meta("property", "og:locale", ogLocale(entry))]
			: []),
		...versions
			.filter((page) => page.id !== entry.id)
			.map((page) => meta("property", "og:locale:alternate", ogLocale(page))),
		// The image's properties directly under it (spec #27 §4.1). No twitter:image: X reads og:image.
		meta("property", "og:image", image.url),
		meta("property", "og:image:width", String(WIDTH)),
		meta("property", "og:image:height", String(HEIGHT)),
		meta("property", "og:image:type", "image/png"),
		meta("property", "og:image:alt", image.alt),
		meta("name", "twitter:card", "summary_large_image"),
		meta("name", "twitter:image:alt", image.alt),
		...THEME_COLORS.map(
			([scheme, color]) =>
				`<meta name="theme-color" media="(prefers-color-scheme: ${scheme})" content="${color}" />`,
		),
		...ICON_LINKS,
		...(jsonLd
			? [`<script type="application/ld+json">${jsonLdText(jsonLd)}</script>`]
			: []),
	];
}

/** The app's empty mount point in the built `index.html`. */
const APP = '<div id="app"></div>';

/**
 * The built `index.html` with one page's language and head tags, and an article's text in `#app`
 * (`entry.body`, ADR-0009). The app mounts on every page, and replaces the text when it does.
 */
export function shell(
	template: string,
	entry: PageEntry,
	image: CardImage,
	pages: readonly PageEntry[] = [],
): string {
	if (!ANCHOR.test(template)) throw new Error("seo-shells: no viewport tag");
	if (!HTML_TAG.test(template))
		throw new Error('seo-shells: no <html lang="…"> tag');
	if (/<title[\s>]/i.test(template))
		throw new Error("seo-shells: index.html still has a <title>");
	if (entry.body !== undefined && template.split(APP).length !== 2)
		throw new Error(`seo-shells: index.html has no single ${APP}`);
	const html = template
		.replace(HTML_TAG, `<html lang="${LOCALE[entry.lang ?? "en"]}">`)
		.replace(
			ANCHOR,
			(viewport) =>
				`${viewport}\n    ${headTags(entry, image, pages).join("\n    ")}`,
		);
	// A function, so a `$` in the text is never read as a replacement pattern.
	return entry.body === undefined
		? html
		: html.replace(APP, () => `<div id="app">${entry.body}</div>`);
}

/**
 * `robots.txt` (spec #27 §6.4): every crawler may fetch everything, scripts and styles included,
 * so search engines can render the pages, except the prefilled links' `/go/` redirects (#186),
 * which only lead to pages already listed; and where the sitemap is. Cloudflare may put its own
 * lines above these, from the zone's AI crawler policies (docs/deploy.md, #35).
 */
export function robotsTxt(): string {
	return `User-agent: *\nAllow: /\nDisallow: /go/\n\nSitemap: ${absolute("/sitemap.xml")}\n`;
}

/**
 * `sitemap.xml` (spec #27 §6.4): the canonical address of every page that has one and may be
 * indexed. `lastmod` only from a page's own `dateModified`, never the build date; no `priority`
 * or `changefreq`.
 *
 * Throws on a path outside `SAFE_PATH` or a `dateModified` that isn't a real day. The registry
 * tests check both too, but only in CI, and Workers Builds deploys without running them. The
 * values are still escaped, so widening `SAFE_PATH` later can't break the XML.
 *
 * With the Malay pages (#113), both addresses of a pair are listed, with no `hreflang` lines: the
 * heads are the one source of the pairs (spec #105).
 */
export function sitemapXml(pages: readonly PageEntry[]): string {
	const urls = pages.flatMap((page) => {
		const loc = canonical(page);
		if (loc === undefined || page.robots === "noindex") return [];
		if (!SAFE_PATH.test(page.path ?? ""))
			throw new Error(`seo-shells: unsafe path for the sitemap: ${page.path}`);
		if (page.dateModified !== undefined && !isRealDay(page.dateModified))
			throw new Error(
				`seo-shells: dateModified is not a real day: ${page.dateModified}`,
			);
		return [
			"  <url>",
			`    <loc>${escapeHtml(loc)}</loc>`,
			...(page.dateModified
				? [`    <lastmod>${escapeHtml(page.dateModified)}</lastmod>`]
				: []),
			"  </url>",
		];
	});
	if (urls.length === 0) throw new Error("seo-shells: no page for the sitemap");
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...urls,
		"</urlset>",
		"",
	].join("\n");
}

/**
 * The addresses a generated route tree serves: its `fullPaths` type, on one line or wrapped over
 * several. Throws on anything else, such as a member in double quotes, so a change in the
 * generator's output fails the build rather than dropping a route.
 */
export function routePaths(routeTree: string): string[] {
	const union = routeTree.match(/fullPaths:([\s\S]*?)\n\s*\w+:/)?.[1];
	if (!union) throw new Error("seo-shells: no fullPaths in the route tree");
	return union
		.split("|")
		.map((member) => member.trim())
		.filter(Boolean)
		.map((member) => {
			const path = member.match(/^'([^']*)'$/)?.[1];
			if (path === undefined)
				throw new Error(`seo-shells: can't read ${member} in fullPaths`);
			return path;
		});
}

/** A status that sends the visitor elsewhere; Cloudflare's default, with none written, is 302. */
const REDIRECT = /^(?:301|302|303|307|308)?$/;

/**
 * The source address of each rule in a `_redirects` file that sends visitors elsewhere: a redirect
 * status (not a 200 rewrite) and a destination other than the source. Cloudflare skips a rule
 * with no destination.
 */
export function redirectSources(redirects: string): string[] {
	return redirects
		.split("\n")
		.map((line) => line.trim().split(/\s+/))
		.filter(([source]) => source && !source.startsWith("#"))
		.filter(([source, destination]) => destination && destination !== source)
		.filter(([, , status = ""]) => REDIRECT.test(status))
		.map(([source]) => source);
}

/**
 * The rules in a `_redirects` file that answer `/` before a page there could: from `/` itself or
 * the `/*` splat, whatever the status, a 200 rewrite included. Cloudflare skips a rule with no
 * destination.
 */
export function rootRules(redirects: string): string[] {
	return redirects
		.split("\n")
		.map((line) => line.trim())
		.filter((line) => {
			const [source, destination] = line.split(/\s+/);
			return (source === "/" || source === "/*") && Boolean(destination);
		});
}

/**
 * Where the routes and the registry disagree. With `404-page` hosting (#31) a route with no
 * shell is a 404 on a direct visit, so every route needs an entry, unless `_redirects` sends its
 * address elsewhere first; every entry with a path needs a route; and an entry's file must be
 * the one Cloudflare serves at its path (`/about` from `about.html`).
 *
 * `/` has no registry entry: `_redirects` sends it to /salary in a build without the Malay pages,
 * and a build with them writes the page at `/` (`homePage`) and passes `/` in `redirected`, as
 * that page only sends a person on (#109).
 */
export function routeProblems(
	routes: readonly string[],
	pages: readonly PageEntry[],
	redirected: readonly string[],
): string[] {
	const paths = pages.flatMap((p) => (p.path === undefined ? [] : [p.path]));
	// A layout route with an index route also lists its address with a trailing slash
	// (`/showcase/`), which Cloudflare redirects to the address without one.
	const all = [
		...new Set(routes.map((r) => (r === "/" ? r : r.replace(/\/$/, "")))),
	];
	// A route with a parameter (`/articles/$slug`, #165) serves one page per registry entry it
	// matches: an address it matches with no entry has no file, so the host answers it with the
	// 404 page, as the app does. It needs no entry of its own.
	const patterns = all.filter((r) => r.includes("$")).map(routePattern);
	const addresses = [
		...all.filter((r) => !r.includes("$")),
		...paths.filter((p) => patterns.some((pattern) => pattern.test(p))),
	];
	return [
		...addresses
			.filter((r) => !paths.includes(r) && !redirected.includes(r))
			.map(
				(r) =>
					`the route ${r} has no registry entry, so a visit to it is a 404`,
			),
		...paths
			.filter((p) => !addresses.includes(p))
			.map((p) => `the registry entry for ${p} has no route`),
		...pages
			.filter(
				(p) => p.path !== undefined && p.file !== `${p.path.slice(1)}.html`,
			)
			.map(
				(p) =>
					`the registry entry for ${p.path} is written to ${p.file}, not ${p.path?.slice(1)}.html, so a visit to it is a 404`,
			),
	];
}

/** The addresses a route with parameters matches: each `$name` segment is one path segment. */
export function routePattern(route: string): RegExp {
	const segments = route
		.split("/")
		.map((segment) =>
			segment.startsWith("$") ? "[^/]+" : escapeRegExp(segment),
		);
	return new RegExp(`^${segments.join("/")}$`);
}

/** A card's file name before its hash: lower case, digits and hyphens (SEC6-4). */
const CARD_ID = /^[a-z0-9-]+$/;

/**
 * Renders each page's share card, and the site default for pages without their own
 * (spec #27 §5), to `og/<id>.<hash>.png` under `dir`, the hash from the PNG's bytes. Returns
 * each page with its image, in the registry's order.
 *
 * Throws on a page id that isn't safe as a file name, or is `default` or `ms-default`, which
 * would take a site default's name.
 */
export async function writeCards(
	dir: string,
	pages: readonly PageEntry[],
): Promise<Array<[PageEntry, CardImage]>> {
	for (const { id } of pages)
		if (
			!CARD_ID.test(id) ||
			id === defaultCardId("en") ||
			id === defaultCardId("ms")
		)
			throw new Error(`seo-shells: a page id can't name a card: ${id}`);
	mkdirSync(join(dir, "og"), { recursive: true });
	/** Each card written, by its id: a page's own, or `default`, written once for every page. */
	const written = new Map<string, CardImage>();
	const images: Array<[PageEntry, CardImage]> = [];
	for (const entry of pages) {
		const card = cardFor(entry);
		// A language's default card is written once: `default`, and `ms-default` for Malay.
		const lang = langOf(entry);
		const own = entry.og.image;
		const id =
			own === undefined && card === DEFAULT_CARDS[lang]
				? defaultCardId(lang)
				: entry.id;
		let image = written.get(id);
		if (!image) {
			// A page's own picture (an article's `card.png`, #168), or its card drawn from its text.
			const png = own ?? (await cardPng(card));
			const hash = createHash("sha256").update(png).digest("hex").slice(0, 8);
			writeFileSync(join(dir, "og", `${id}.${hash}.png`), png);
			image = { url: absolute(`/og/${id}.${hash}.png`), alt: card.alt };
			written.set(id, image);
		}
		images.push([entry, image]);
	}
	return images;
}

/**
 * The script the page at `/` runs (#109, #82 R2), served as `/home.js`: a same-origin file, so the
 * policy's `script-src 'self'` lets it run (public/_headers). In the page's head, before anything
 * shows, it replaces `/` in the history with the Salary page in the language saved with the
 * header's switch: `homeAddress`'s own text, reading `LANGUAGE_KEY`, with the address's query and
 * fragment kept.
 */
export function homeScript(): string {
	return [
		"// Sends / to the Salary page in the language chosen with the header's language switch (#109).",
		"// Written by the build from homeAddress (src/site/saved-language.ts); see seo-shells.ts.",
		// The query and fragment go along, as the 302 of a build without the Malay pages keeps the query.
		`location.replace((${homeAddress.toString()})(() => localStorage.getItem(${JSON.stringify(LANGUAGE_KEY)})) + location.search + location.hash);`,
		"",
	].join("\n");
}

/**
 * The canonical of the page at `/` (#113): the English Salary page, where the page sends anyone
 * with no saved language, a crawler included. The page at `/` has no `hreflang` set and no sitemap
 * line, and isn't `noindex`: it only sends a person on, so it is no language version of any
 * page, and Google advises against `noindex` as a way to choose a canonical. The pairs' `x-default`
 * is the English page too, so every signal names the same address.
 */
export const HOME_CANONICAL = "/salary";

/** The stylesheet links in the built `index.html`, so the page at `/` looks like the site. */
const STYLESHEET = /<link rel="stylesheet"[^>]*>/g;

/**
 * The page at `/` in a build with the Malay pages (#109, #82 R2), served from `index.html`. Its
 * script (`homeScript`) sends a person on before it shows. Without scripts, it shows a link to
 * each language's Salary page, the Malay one named in Malay with `lang` and `hreflang`. `template`
 * is Vite's built `index.html`, for its stylesheet; the app's own script isn't loaded. Its head
 * names /salary as its canonical (`HOME_CANONICAL`).
 */
export function homePage(template: string): string {
	const styles = template.match(STYLESHEET);
	if (!styles) throw new Error("seo-shells: no stylesheet in index.html");
	const link =
		"text-interactive-primary underline decoration-1 underline-offset-4";
	return [
		"<!doctype html>",
		`<html lang="${LOCALE.en}">`,
		"  <head>",
		'    <meta charset="UTF-8" />',
		'    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
		`    <title>${escapeHtml(SITE_NAME)}</title>`,
		// A crawler has no saved language, so it is sent to the English Salary page: the page at /
		// names it as its canonical, the address that x-default names too (#113).
		`    <link rel="canonical" href="${escapeHtml(absolute(HOME_CANONICAL))}" />`,
		'    <script src="/preferences.js"></script>',
		'    <script src="/home.js"></script>',
		...styles.map((tag) => `    ${tag}`),
		...THEME_COLORS.map(
			([scheme, color]) =>
				`    <meta name="theme-color" media="(prefers-color-scheme: ${scheme})" content="${color}" />`,
		),
		...ICON_LINKS.map((tag) => `    ${tag}`),
		"  </head>",
		"  <body>",
		'    <main class="mx-auto flex w-full max-w-2xl flex-col items-start gap-3 px-(--gutter-page) py-12">',
		`      <h1 class="font-display text-title-lg">${escapeHtml(SITE_NAME)}</h1>`,
		`      <a class="${link}" href="/salary">${escapeHtml(HOME.link)}</a>`,
		`      <a class="${link}" href="/ms/salary" lang="ms" hreflang="ms">${escapeHtml(LANGUAGE_NAMES.ms.name)}</a>`,
		"    </main>",
		"  </body>",
		"</html>",
		"",
	].join("\n");
}

/** The build's own files that the plugin checks the registry against. */
export interface ShellSources {
	/** The production route tree that TanStack Router's plugin writes. */
	routeTree: string;
	/** `public/_redirects`. */
	redirects: string;
	/** `public/`, which Vite copies into the output folder as it is. */
	publicDir: string;
	/**
	 * Whether this build has the Malay pages (launch-switch.ts). Without them, the plugin drops the
	 * Malay rules from the output's `_redirects` and `_headers`, and checks nothing Malay is left
	 * (`checkNoMalay`). `pages` must match: the English pages only, or with their twins.
	 */
	malay: boolean;
}

/**
 * `_redirects` as a build ships it: without the Malay rules in a build without the Malay pages,
 * and without the English-only rules (`/ /salary 302`) in a build with them (launch-switch.ts).
 */
export function hostRedirects(text: string, malay: boolean): string {
	return malay ? withoutEnglishOnlyRules(text) : withoutMalayRules(text);
}

/** The host files whose Malay rules sit between the launch switch's markers. */
export const HOST_FILES = ["_redirects", "_headers"] as const;

/**
 * An address under /ms anywhere in a host file's line: as a path at the start, after a space, or
 * in a header value (`</ms/…>`, `"/ms…"`, `=/ms…`), or after an absolute URL's host
 * (`https://host/ms/…`); followed by anything but a name's own characters, so a splat (`/ms*`), a
 * query (`/ms?x`), a placeholder (`/ms:lang`) and `/ms/…` count, and `/msx` and `/ms-old` don't.
 * Any letter case, as a rule written `/MS` would still be one for the Malay pages.
 */
const MALAY_ADDRESS = /(?:^|[\s<"'=,;(]|\/\/[^\s/]+)\/ms(?![\w-])/i;

/** Whether a host file has a rule (not a comment) naming an address under /ms, in any form. */
export function hasMalayRule(text: string): boolean {
	return text
		.split("\n")
		.filter((line) => !line.trimStart().startsWith("#"))
		.some((line) => MALAY_ADDRESS.test(line));
}

/** Whether the file at `path` has any of `texts`. */
function holdsAny(path: string, texts: readonly string[]): boolean {
	const text = readFileSync(path, "utf8");
	return texts.some((t) => text.includes(t));
}

/**
 * What in a top-level page or script names the Malay pages (#113, SEC113-1): an `hreflang` link,
 * an `og:locale:alternate`, or an address under /ms, absolute (`https://host/ms/…`) or from the
 * root (`"/ms/…`).
 */
const NAMES_MALAY =
	/hreflang=|og:locale:alternate|(?:\/\/[^\s/"'<>]+|["'=(\s])\/ms\//;

/**
 * Throws if the output folder `dir` has anything of the Malay pages: an `ms/` folder (the
 * shells), a share card named `ms-…`, a sitemap line under /ms, a rule for /ms in
 * `_redirects` or `_headers`, the page at `/` (`homePage`) or its script, a top-level page or
 * script naming the Malay pages (an `hreflang` link, an `og:locale:alternate`, an address under
 * /ms), a Malay link in llms.txt, or the language switch's code in a script. Run after a build without them
 * (launch-switch.ts), so a switch that's off can't ship Malay pages by another route.
 */
export function checkNoMalay(dir: string): void {
	const top = readdirSync(dir).filter((file) => /\.(?:html|js)$/.test(file));
	// The page at / and its script (#109), under their own names or any other: a top-level page
	// or script that reads the saved language.
	const home = top.filter(
		(file) =>
			file === "index.html" ||
			file === "home.js" ||
			holdsAny(join(dir, file), [LANGUAGE_KEY]),
	);
	const found = [
		...(existsSync(join(dir, "ms")) ? ["the ms/ folder"] : []),
		...home.map((file) => `a page at / (${file})`),
		// Any other top-level page or script that names the Malay pages: an English shell's head
		// with their hreflang or og:locale tags, or a link under /ms (SEC113-1).
		...top
			.filter(
				(file) =>
					!home.includes(file) &&
					NAMES_MALAY.test(readFileSync(join(dir, file), "utf8")),
			)
			.map((file) => `the Malay pages named in ${file}`),
		// The header's language switch: its code saves the choice under `LANGUAGE_KEY` and makes
		// the twin address with `MALAY_PREFIX` (#109). A build without the Malay pages drops it
		// (`malayDefine`, `LanguageSwitch`), not only hides it.
		...(existsSync(join(dir, "assets"))
			? readdirSync(join(dir, "assets"))
					.filter(
						(file) =>
							file.endsWith(".js") &&
							holdsAny(join(dir, "assets", file), [
								LANGUAGE_KEY,
								MALAY_PREFIX.source,
							]),
					)
					.map((file) => `the language switch (assets/${file})`)
			: []),
		...(existsSync(join(dir, "og"))
			? readdirSync(join(dir, "og"))
					.filter((file) => file.startsWith("ms-"))
					.map((file) => `og/${file}`)
			: []),
		...(readFileSync(join(dir, "sitemap.xml"), "utf8").includes("/ms/")
			? ["a sitemap line under /ms"]
			: []),
		// llms.txt's prefilled links (#186): a /go/ms/ link would 404 in this build.
		...(existsSync(join(dir, "llms.txt")) &&
		readFileSync(join(dir, "llms.txt"), "utf8").includes("/ms/")
			? ["a Malay link in llms.txt"]
			: []),
		...HOST_FILES.filter((file) =>
			hasMalayRule(readFileSync(join(dir, file), "utf8")),
		).map((file) => `a rule for /ms in ${file}`),
	];
	if (found.length > 0)
		throw new Error(
			`seo-shells: the Malay pages are switched off, but the build has ${found.join(", ")}`,
		);
}

/**
 * Throws if `publicDir` holds a file the build generates (`ICON_FILES`, #34): the build would
 * replace it without a word, so the file in public/ would never ship.
 */
export function checkPublicDir(publicDir: string): void {
	const clashes = ICON_FILES.filter((file) =>
		existsSync(join(publicDir, file)),
	);
	if (clashes.length > 0)
		throw new Error(
			`seo-shells: public/ holds ${clashes.join(", ")}, which the build generates from the mark (icons.ts); remove it from public/`,
		);
}

/**
 * Writes one HTML shell per page in the registry (src/seo/pages.ts), each with that page's head
 * tags and share card (`writeCards`), so a crawler or a link preview reads them without running
 * JavaScript (spec #27 §6.2).
 * The body stays the empty `#app`, but for an article's text (`body`, ADR-0009); the app itself
 * sets only the title, on navigation (#38).
 *
 * Also writes `robots.txt` (from `ORIGIN`) and `sitemap.xml` (from the registry) (#32), and the
 * icons and the manifest (`writeIcons`, #34).
 *
 * Fails the build if a production route has no entry, or an entry no route (`routeProblems`), or
 * if public/ holds a file the build generates (`checkPublicDir`).
 * Without the Malay pages, removes Vite's `index.html`: `_redirects` sends `/` to /salary,
 * Cloudflare serves `404.html` for any address with no file (#31), and `index.html` would
 * otherwise answer `/index.html`. With them, writes the page at `/` there instead (`homePage`,
 * `homeScript`, #109).
 */
export function seoShells(
	sources: ShellSources,
	pages: readonly PageEntry[] = PAGES,
): Plugin {
	return {
		name: "seo-shells",
		apply: "build",
		// Before Vite writes anything, so a failed check leaves no half-built dist/.
		generateBundle() {
			// Fail the build rather than ship routes that 404, or no 404 page.
			if (!pages.some((p) => p.id === "not-found"))
				throw new Error("seo-shells: no not-found entry");
			if (!sources.malay && pages.some((p) => p.lang === "ms"))
				throw new Error(
					"seo-shells: the Malay pages are switched off, but the registry has them",
				);
			const shipped = hostRedirects(
				readFileSync(sources.redirects, "utf8"),
				sources.malay,
			);
			const redirects = redirectSources(shipped);
			// With the Malay pages, / is a page (homePage), so no rule may answer it first.
			const root = sources.malay ? rootRules(shipped) : [];
			if (root.length > 0)
				throw new Error(
					`seo-shells: _redirects sends / elsewhere, so the page at / would never show (${root.join("; ")})`,
				);
			const problems = routeProblems(
				routePaths(readFileSync(sources.routeTree, "utf8")),
				pages,
				sources.malay ? [...redirects, "/"] : redirects,
			);
			if (problems.length > 0)
				throw new Error(`seo-shells: ${problems.join("; ")}`);
			// The sitemap's checks too (a page to list, safe paths, real dates), before any page,
			// asset or SEO file is written. Vite has already copied public/ by now.
			sitemapXml(pages);
			// And no generated icon would replace a file from public/.
			checkPublicDir(sources.publicDir);
		},
		// After Vite's own HTML plugin, which writes index.html in generateBundle (#30).
		async writeBundle(options, bundle) {
			const asset = bundle["index.html"];
			// Fail the build rather than ship pages with no title.
			if (!options.dir) throw new Error("seo-shells: no output folder");
			if (asset?.type !== "asset")
				throw new Error("seo-shells: no built index.html");
			const template = String(asset.source);
			for (const [entry, image] of await writeCards(options.dir, pages)) {
				// A Malay shell's folder, ms/.
				mkdirSync(join(options.dir, entry.file, ".."), { recursive: true });
				writeFileSync(
					join(options.dir, entry.file),
					shell(template, entry, image, pages),
				);
			}
			await writeIcons(options.dir);
			writeFileSync(join(options.dir, "robots.txt"), robotsTxt());
			writeFileSync(join(options.dir, "sitemap.xml"), sitemapXml(pages));
			// Vite copied public/'s host files as they are: drop the rules this build leaves out.
			const redirects = join(options.dir, "_redirects");
			writeFileSync(
				redirects,
				hostRedirects(readFileSync(redirects, "utf8"), sources.malay),
			);
			if (sources.malay) {
				// The page at / (#109) replaces Vite's index.html, which is the app's shell.
				writeFileSync(join(options.dir, "index.html"), homePage(template));
				writeFileSync(join(options.dir, "home.js"), homeScript());
			} else {
				rmSync(join(options.dir, "index.html"));
				const headers = join(options.dir, "_headers");
				writeFileSync(
					headers,
					withoutMalayRules(readFileSync(headers, "utf8")),
				);
				checkNoMalay(options.dir);
			}
		},
	};
}

/**
 * The development server's page for an address: the source index.html with the site's name as its
 * title (it has none), and `<html lang="ms-MY">` under /ms, as a Malay shell has, so src/main.tsx
 * gives React Aria the Malay words there too (#108).
 */
export function devPage(html: string, url: string): string {
	const malay = /^\/ms(?:[/?#]|$)/.test(url);
	return html
		.replace(HTML_TAG, `<html lang="${LOCALE[malay ? "ms" : "en"]}">`)
		.replace("</head>", `  <title>${escapeHtml(SITE_NAME)}</title>\n  </head>`);
}

/** In development only: `devPage` for every address the server answers with index.html. */
export function devTitle(): Plugin {
	return {
		name: "seo-dev-title",
		apply: "serve",
		transformIndexHtml: (html, ctx) =>
			devPage(html, ctx.originalUrl ?? ctx.path),
	};
}

/**
 * The 404 page a host serving `dir` as Cloudflare does (`not_found_handling: "404-page"`, #31)
 * answers a path with no file with: the nearest `404.html` up the path's folders, so `ms/404.html`
 * under /ms. `undefined` when there is none.
 */
export function notFoundFile(
	dir: string,
	pathname: string,
): string | undefined {
	const folders = pathname.split("/").slice(1, -1);
	for (let n = folders.length; n >= 0; n--) {
		const file = join(dir, ...folders.slice(0, n), "404.html");
		if (existsSync(file)) return file;
	}
	return undefined;
}

/**
 * For `vite preview` only: a page request with no file gets the nearest `404.html` with a 404, as
 * Cloudflare answers it (`notFoundFile`), instead of Vite's own fallback to `index.html`, which is
 * the page at / in a build with the Malay pages (#109) and would send the visit to /salary. The
 * preview runs as a multi-page app (vite.config.ts), so Vite still serves `<path>.html` and
 * `<folder>/index.html` first.
 */
export function previewNotFound(): Plugin {
	return {
		name: "preview-not-found",
		configurePreviewServer(server) {
			// The folder this preview serves, `--outDir` included.
			const dir = resolve(server.config.root, server.config.build.outDir);
			// After Vite's own HTML middleware, before its plain 404.
			return () => {
				server.middlewares.use((req, res, next) => {
					const { pathname } = new URL(req.url ?? "/", "http://x");
					// Vite has rewritten a page's address to its file by now (`/` to `/index.html`).
					let path: string;
					try {
						path = join(dir, decodeURIComponent(pathname));
					} catch {
						return next();
					}
					if (existsSync(path) && statSync(path).isFile()) return next();
					const file = notFoundFile(dir, pathname);
					if (!file || !(req.headers.accept ?? "").includes("text/html"))
						return next();
					res.statusCode = 404;
					res.setHeader("Content-Type", "text/html; charset=utf-8");
					res.end(readFileSync(file));
				});
			};
		},
	};
}
