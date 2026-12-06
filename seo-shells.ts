import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import {
	canonical,
	PAGES,
	type PageEntry,
	SITE_NAME,
} from "./src/seo/pages.ts";

/** `theme-color` for each scheme: `paper-50` and `ink-950` (spec #27 §4.1). */
const THEME_COLORS = [
	["light", "#f8f6f1"],
	["dark", "#0e1a20"],
] as const;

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

/** One page's head tags, in spec #27 §4.1's order. `og:image` and its tags come with #33. */
export function headTags(entry: PageEntry): string[] {
	const meta = (attr: "name" | "property", key: string, value: string) =>
		`<meta ${attr}="${key}" content="${escapeHtml(value)}" />`;
	const url = canonical(entry);
	return [
		`<title>${escapeHtml(entry.title)}</title>`,
		meta("name", "description", entry.description),
		...(url ? [`<link rel="canonical" href="${escapeHtml(url)}" />`] : []),
		...(entry.robots ? [meta("name", "robots", entry.robots)] : []),
		meta("property", "og:type", "website"),
		...(url ? [meta("property", "og:url", url)] : []),
		meta("property", "og:title", entry.og.title),
		meta("property", "og:description", entry.description),
		meta("property", "og:site_name", SITE_NAME),
		meta("name", "twitter:card", "summary_large_image"),
		...THEME_COLORS.map(
			([scheme, color]) =>
				`<meta name="theme-color" media="(prefers-color-scheme: ${scheme})" content="${color}" />`,
		),
		...(entry.jsonLd
			? [
					`<script type="application/ld+json">${jsonLdText(entry.jsonLd)}</script>`,
				]
			: []),
	];
}

/** The built `index.html` with one page's language and head tags. */
export function shell(template: string, entry: PageEntry): string {
	if (!ANCHOR.test(template)) throw new Error("seo-shells: no viewport tag");
	if (!HTML_TAG.test(template))
		throw new Error('seo-shells: no <html lang="…"> tag');
	if (/<title[\s>]/i.test(template))
		throw new Error("seo-shells: index.html still has a <title>");
	return template
		.replace(HTML_TAG, '<html lang="en-MY">')
		.replace(
			ANCHOR,
			(viewport) => `${viewport}\n    ${headTags(entry).join("\n    ")}`,
		);
}

/**
 * Writes one HTML shell per page in the registry (src/seo/pages.ts), each with that page's head
 * tags, so a crawler or a link preview reads them without running JavaScript (spec #27 §6.2).
 * The body stays the empty `#app`; the app itself adds no head tags.
 *
 * `index.html` is rewritten from the not-found entry: until #31 it is Cloudflare's single-page
 * fallback for any unknown address, which must not be indexed as the Salary page.
 */
export function seoShells(pages: readonly PageEntry[] = PAGES): Plugin {
	return {
		name: "seo-shells",
		apply: "build",
		writeBundle(options, bundle) {
			const asset = bundle["index.html"];
			// Fail the build rather than ship pages with no title and no noindex.
			if (!options.dir) throw new Error("seo-shells: no output folder");
			if (asset?.type !== "asset")
				throw new Error("seo-shells: no built index.html");
			const template = String(asset.source);
			const notFound = pages.find((p) => p.id === "not-found");
			if (!notFound) throw new Error("seo-shells: no not-found entry");
			for (const entry of [...pages, { ...notFound, file: "index.html" }])
				writeFileSync(join(options.dir, entry.file), shell(template, entry));
		},
	};
}

/** In development only: the tab gets the site's name, as the source index.html has no title. */
export function devTitle(): Plugin {
	return {
		name: "seo-dev-title",
		apply: "serve",
		transformIndexHtml: () => [
			{ tag: "title", children: SITE_NAME, injectTo: "head" },
		],
	};
}
