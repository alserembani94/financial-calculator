// Each page's own HTML file (#108, #113, ADR-0009): its head tags, its text, escaping, and its other
// language. The sitemap and the routes are in seo-shells.routes.test.ts; the build's plugin and the
// launch switch in seo-shells.build.test.ts.

import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
	type CardImage,
	escapeHtml,
	HOME_CANONICAL,
	headTags,
	homePage,
	hreflangs,
	jsonLdText,
	shell,
	sitemapXml,
	writeCards,
} from "../seo-shells.ts";
import {
	builtPages,
	cardFor,
	MALAY_DEFAULT_CARD,
	malayTwins,
	ORIGIN,
	PAGES,
	type PageEntry,
} from "../src/seo/pages.ts";
import { byId, count, TEMPLATE } from "./seo-shells-setup.ts";

/** A page whose every string tries to break the markup. */
const HOSTILE: PageEntry = {
	id: "hostile",
	path: "/hostile",
	file: "hostile.html",
	title: `Tom & "Jerry" <b> · Petawang`,
	description: `A "quoted" & <tagged> description`,
	og: { title: `og & "title" <i>` },
	jsonLd: { name: `</script><script>alert(1)</script><!--` },
};

/** A card as the plugin passes it to the writer. */
const IMAGE: CardImage = {
	url: `${ORIGIN}/og/salary.0123abcd.png`,
	alt: "Petawang: a card",
};

const HOSTILE_IMAGE: CardImage = {
	url: `${ORIGIN}/og/x.png?a=1&b="2"`,
	alt: `Alt & "quoted" <b>`,
};

/** The text of every JSON-LD block. */
const jsonLd = (html: string) =>
	[
		...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs),
	].map((m) => m[1]);

/** Each tag's name: the element, or its name, property, rel or type. */
const tagNames = (entry: PageEntry) =>
	headTags(entry, IMAGE).map((tag) =>
		tag
			.match(/^<(title)|(?:name|property|rel)="([^"]+)"|type="([^"]+)"/)
			?.slice(1)
			.find(Boolean),
	);

/** Inline scripts other than the JSON-LD data block, in any case or attribute order. */
const runnable = (html: string) =>
	[...html.matchAll(/<script\b([^>]*)>/gi)]
		.map(([tag, attrs]) => [tag, attrs.replace(/"[^"]*"|'[^']*'/g, '""')])
		.filter(([, attrs]) => !/\ssrc\s*=/i.test(attrs))
		.map(([tag]) => tag)
		.filter((tag) => tag !== '<script type="application/ld+json">');

describe("a page's head tags", () => {
	it("come in spec #27 §4.1's order", () => {
		expect(tagNames(byId("salary"))).toEqual([
			"title",
			"description",
			"canonical",
			"og:type",
			"og:url",
			"og:title",
			"og:description",
			"og:site_name",
			"og:image",
			"og:image:width",
			"og:image:height",
			"og:image:type",
			"og:image:alt",
			"twitter:card",
			"twitter:image:alt",
			"theme-color",
			"theme-color",
			"icon",
			"icon",
			"apple-touch-icon",
			"manifest",
			"application/ld+json",
		]);
	});

	it("come in the same order for the not-found page, with robots after the description", () => {
		expect(tagNames(byId("not-found"))).toEqual([
			"title",
			"description",
			"robots",
			"og:type",
			"og:title",
			"og:description",
			"og:site_name",
			"og:image",
			"og:image:width",
			"og:image:height",
			"og:image:type",
			"og:image:alt",
			"twitter:card",
			"twitter:image:alt",
			"theme-color",
			"theme-color",
			"icon",
			"icon",
			"apple-touch-icon",
			"manifest",
		]);
	});

	it("put the image's properties directly after og:image, with no second image (#33)", () => {
		for (const page of [...PAGES, HOSTILE]) {
			const tags = headTags(page, IMAGE);
			const at = tags.indexOf(
				`<meta property="og:image" content="${IMAGE.url}" />`,
			);
			expect(tags.slice(at, at + 7), page.id).toEqual([
				`<meta property="og:image" content="${IMAGE.url}" />`,
				'<meta property="og:image:width" content="1200" />',
				'<meta property="og:image:height" content="630" />',
				'<meta property="og:image:type" content="image/png" />',
				'<meta property="og:image:alt" content="Petawang: a card" />',
				'<meta name="twitter:card" content="summary_large_image" />',
				'<meta name="twitter:image:alt" content="Petawang: a card" />',
			]);
			expect(tags.filter((t) => /"(og|twitter):image"/.test(t))).toHaveLength(
				1,
			);
		}
	});

	it("link the icons and the manifest on every page, each once, right after theme-color (#34)", () => {
		const links = [
			'<link rel="icon" href="/favicon.ico" sizes="32x32" />',
			'<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
			'<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
			'<link rel="manifest" href="/manifest.webmanifest" />',
		];
		for (const page of [...PAGES, HOSTILE]) {
			const tags = headTags(page, IMAGE);
			const at = tags.lastIndexOf(
				'<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0e1a20" />',
			);
			expect(tags.slice(at + 1, at + 5), page.id).toEqual(links);
			const html = shell(TEMPLATE, page, IMAGE);
			for (const link of links) expect(html.split(link), link).toHaveLength(2);
		}
	});

	it("give the not-found page noindex, and no canonical, og:url or JSON-LD", () => {
		const html = shell(TEMPLATE, byId("not-found"), IMAGE);
		expect(html).toContain('<meta name="robots" content="noindex" />');
		expect(html).not.toContain('rel="canonical"');
		expect(html).not.toContain("og:url");
		expect(jsonLd(html)).toEqual([]);
		expect(html).toContain(
			'<meta property="og:title" content="Page not found" />',
		);
	});
});

describe("a shell", () => {
	it("holds each tag once, and the template's scripts and #app unchanged", () => {
		const html = shell(TEMPLATE, byId("salary"), IMAGE);
		expect(count(html, /<title>/)).toBe(1);
		expect(count(html, /name="description"/)).toBe(1);
		expect(count(html, /rel="canonical"/)).toBe(1);
		expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/salary" />`);
		expect(html).toContain('<html lang="en-MY">');
		expect(html).toContain('<script src="/preferences.js"></script>');
		expect(html).toContain('src="/assets/index-abc.js"');
		expect(html).toContain('<div id="app"></div>');
		// The tags sit before the scripts, so a crawler reads them first.
		expect(html.indexOf("<title>")).toBeLessThan(
			html.indexOf("preferences.js"),
		);
	});

	it("carries the registry's JSON-LD, parsed back exactly", () => {
		const salary = byId("salary");
		const [text] = jsonLd(shell(TEMPLATE, salary, IMAGE));
		expect(JSON.parse(text)).toEqual(salary.jsonLd);
	});

	it("sets the page's language", () => {
		const html = shell(
			TEMPLATE.replace('lang="en-MY"', 'lang="en"'),
			byId("salary"),
			IMAGE,
		);
		expect(html).toContain('<html lang="en-MY">');
	});

	it("adds no script that could run: only the JSON-LD data block is inline", () => {
		for (const page of PAGES)
			expect(runnable(shell(TEMPLATE, page, IMAGE))).toEqual([]);
		// The check itself finds a script in capitals, or one that hides "src" in a value.
		expect(
			runnable('<SCRIPT>x</SCRIPT><script data-x=" src=">y</script>'),
		).toHaveLength(2);
	});

	it("refuses a template that still has a title, or nowhere to put the tags", () => {
		for (const title of [
			"<title>x</title>",
			"<TITLE>x</TITLE>",
			"<title data-x>x</title>",
		])
			expect(() =>
				shell(
					TEMPLATE.replace("<head>", `<head>${title}`),
					byId("salary"),
					IMAGE,
				),
			).toThrow(/title/);
		expect(() =>
			shell(
				TEMPLATE.replace('<html lang="en-MY">', "<html>"),
				byId("salary"),
				IMAGE,
			),
		).toThrow(/html lang/);
		expect(() =>
			shell(
				TEMPLATE.replace(/<meta name="viewport"[^>]*>/, ""),
				byId("salary"),
				IMAGE,
			),
		).toThrow(/viewport/);
	});
});

describe("a shell with a page's text (ADR-0009)", () => {
	const page = {
		...byId("salary"),
		body: '<p class="text-body">A $& text</p>',
	};

	it("puts an article's text in #app, and leaves every other page's #app empty", () => {
		const html = shell(TEMPLATE, page, IMAGE);
		expect(html).toContain(
			'<div id="app"><p class="text-body">A $& text</p></div>',
		);
		expect(html.replace(page.body, "")).toBe(
			shell(TEMPLATE, byId("salary"), IMAGE),
		);
		expect(shell(TEMPLATE, byId("salary"), IMAGE)).toContain(
			'<div id="app"></div>',
		);
	});

	it("fails rather than lose the text, when the template has no single empty #app", () => {
		const without = TEMPLATE.replace('<div id="app"></div>', "<div></div>");
		expect(() => shell(without, page, IMAGE)).toThrow(
			'seo-shells: index.html has no single <div id="app"></div>',
		);
		// A page without text doesn't need it.
		expect(() => shell(without, byId("salary"), IMAGE)).not.toThrow();
	});
});

describe("escaping", () => {
	const html = shell(TEMPLATE, HOSTILE, HOSTILE_IMAGE);

	it("keeps quotes, ampersands and angle brackets from breaking attributes or text", () => {
		expect(html).toContain(
			"<title>Tom &amp; &quot;Jerry&quot; &lt;b&gt; · Petawang</title>",
		);
		expect(html).toContain(
			'<meta name="description" content="A &quot;quoted&quot; &amp; &lt;tagged&gt; description" />',
		);
		expect(html).toContain(
			'<meta property="og:title" content="og &amp; &quot;title&quot; &lt;i&gt;" />',
		);
		expect(html).toContain(
			`<meta property="og:image" content="${ORIGIN}/og/x.png?a=1&amp;b=&quot;2&quot;" />`,
		);
		expect(html).toContain(
			'<meta property="og:image:alt" content="Alt &amp; &quot;quoted&quot; &lt;b&gt;" />',
		);
		expect(html).not.toMatch(/<(b|i|tagged)>/);
	});

	it("keeps a string holding </script> inside the JSON-LD block", () => {
		const blocks = jsonLd(html);
		expect(blocks).toHaveLength(1);
		expect(blocks[0]).not.toContain("<");
		expect(JSON.parse(blocks[0])).toEqual(HOSTILE.jsonLd);
		// Only the shell's own scripts: none was opened by the string.
		expect(count(html, /<script/)).toBe(3);
	});

	it("is what the helpers do on their own", () => {
		expect(escapeHtml(`a&"<>'`)).toBe("a&amp;&quot;&lt;&gt;'");
		expect(jsonLdText({ a: "</script>" })).toBe('{"a":"\\u003c/script>"}');
	});
});

describe("the language versions in the heads and the sitemap (#113)", () => {
	const ON = builtPages(true);
	const OFF = builtPages(false);
	const twin = (id: string) => ON.find((p) => p.id === `ms-${id}`) as PageEntry;
	/** A head's `hreflang` links, as [hreflang, href]. */
	const alternates = (tags: string[]) =>
		tags.flatMap((tag) => {
			const m = tag.match(
				/^<link rel="alternate" hreflang="([^"]+)" href="([^"]+)" \/>$/,
			);
			return m ? [[m[1], m[2]]] : [];
		});
	const metaOf = (tags: string[], property: string) =>
		tags.flatMap((tag) => {
			const m = tag.match(
				new RegExp(`^<meta property="${property}" content="([^"]+)" />$`),
			);
			return m ? [m[1]] : [];
		});

	it("on: each pair lists the same set, with full https addresses, both languages and x-default to English, and a self-canonical", () => {
		for (const page of PAGES.filter((p) => p.path)) {
			const malay = twin(page.id);
			const set = [
				["en-MY", `${ORIGIN}${page.path}`],
				["ms-MY", `${ORIGIN}/ms${page.path}`],
				["x-default", `${ORIGIN}${page.path}`],
			];
			const en = headTags(page, IMAGE, ON);
			const ms = headTags(malay, IMAGE, ON);
			expect(alternates(en), page.id).toEqual(set);
			expect(alternates(ms), page.id).toEqual(set);
			for (const [, href] of set) expect(href).toMatch(/^https:\/\//);
			expect(en).toContain(
				`<link rel="canonical" href="${ORIGIN}${page.path}" />`,
			);
			expect(ms).toContain(
				`<link rel="canonical" href="${ORIGIN}/ms${page.path}" />`,
			);
			expect(metaOf(en, "og:locale")).toEqual(["en_MY"]);
			expect(metaOf(en, "og:locale:alternate")).toEqual(["ms_MY"]);
			expect(metaOf(ms, "og:locale")).toEqual(["ms_MY"]);
			expect(metaOf(ms, "og:locale:alternate")).toEqual(["en_MY"]);
			expect(hreflangs(page, ON)).toEqual(hreflangs(malay, ON));
		}
	});

	it("on: the not-found pages have no hreflang set and no og:locale", () => {
		for (const page of ON.filter((p) => p.path === undefined)) {
			const tags = headTags(page, IMAGE, ON);
			expect(alternates(tags), page.id).toEqual([]);
			expect(tags.join("\n")).not.toContain("og:locale");
		}
	});

	it("off: no English head names an address under /ms, or a locale, and every head is as it was before #113", () => {
		for (const page of OFF) {
			const tags = headTags(page, IMAGE, OFF);
			expect(tags, page.id).toEqual(headTags(page, IMAGE));
			expect(tags.join("\n"), page.id).not.toMatch(/\/ms\b|hreflang|og:locale/);
		}
	});

	it("puts the language links after the canonical, and the locales after og:site_name", () => {
		const names = headTags(byId("salary"), IMAGE, ON).map(
			(tag) => tag.match(/(?:name|property|rel)="([^"]+)"/)?.[1],
		);
		expect(names.indexOf("alternate")).toBe(names.indexOf("canonical") + 1);
		expect(names.indexOf("og:locale")).toBe(names.indexOf("og:site_name") + 1);
		expect(names.indexOf("og:locale:alternate")).toBe(
			names.indexOf("og:locale") + 1,
		);
	});

	it("writes a Malay shell's head in Malay: title, description, og:title and ms-MY JSON-LD", () => {
		const malay = twin("salary");
		const html = shell(TEMPLATE, malay, IMAGE, ON);
		expect(html).toContain('<html lang="ms-MY">');
		expect(html).toContain(`<title>${escapeHtml(malay.title)}</title>`);
		expect(html).toContain(
			`<meta name="description" content="${escapeHtml(malay.description)}" />`,
		);
		expect(html).toContain(
			`<meta property="og:title" content="${escapeHtml(malay.og.title)}" />`,
		);
		const [ld] = jsonLd(html);
		expect(ld).toContain('"inLanguage":"ms-MY"');
		// en-MY only in the site's node, which names both languages (QA113-1).
		expect(ld).toContain('"inLanguage":["en-MY","ms-MY"]');
		expect(ld.match(/en-MY/g)).toHaveLength(1);
	});

	it("on: the sitemap lists both addresses of each pair, with no hreflang lines: the heads are the one source (spec #105)", () => {
		const xml = sitemapXml(ON);
		for (const page of PAGES.filter((p) => p.path && !p.robots))
			for (const loc of [page.path, `/ms${page.path}`])
				expect(xml, loc).toContain(`<loc>${ORIGIN}${loc}</loc>`);
		expect(xml).not.toMatch(/xhtml|hreflang|rel="alternate"/);
		expect(xml).not.toContain("404");
		// The same shape as the English sitemap: only the Malay addresses are added.
		expect(xml).toContain(
			'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		);
		expect(xml.match(/<url>/g)).toHaveLength(
			2 * (sitemapXml(OFF).match(/<url>/g) ?? []).length,
		);
	});

	it("off: the sitemap is as before #113, with no address under /ms", () => {
		const xml = sitemapXml(OFF);
		expect(xml).toBe(sitemapXml(PAGES));
		expect(xml).not.toMatch(/xhtml|hreflang|\/ms\//);
		expect(xml).toContain(
			'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		);
	});

	it("the page at / names the English Salary page as its canonical, with no hreflang set or noindex, and is in no sitemap", () => {
		const html = homePage(TEMPLATE);
		expect(HOME_CANONICAL).toBe("/salary");
		expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/salary" />`);
		expect(html).not.toContain('rel="alternate"');
		expect(html).not.toContain("noindex");
		expect(sitemapXml(ON)).not.toContain(`<loc>${ORIGIN}/</loc>`);
	});
});

describe("the Malay share cards (#113)", () => {
	let dir: string;
	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "cards-"));
	});
	afterEach(() => rmSync(dir, { recursive: true, force: true }));

	it("are drawn with Malay text, not copies of the English cards, with one Malay default for ms/404.html", async () => {
		// It draws every card, about 4 of the default 5 seconds on a slow GitHub machine.
		const pages = builtPages(true);
		const images = await writeCards(dir, pages);
		const files = readdirSync(join(dir, "og"));
		const hashOf = (id: string) =>
			files.find((f) => f.startsWith(`${id}.`))?.split(".")[1];
		// Every page with its own card: the list of articles shows the default until #168.
		for (const page of PAGES.filter((p) => p.path && p.og.line)) {
			expect(hashOf(`ms-${page.id}`), page.id).toBeDefined();
			expect(hashOf(`ms-${page.id}`), page.id).not.toBe(hashOf(page.id));
		}
		expect(files.filter((f) => f.startsWith("ms-default."))).toHaveLength(1);
		const list = images.find(([p]) => p.id === "ms-articles");
		expect(list?.[1].url).toMatch(/\/og\/ms-default\.[0-9a-f]{8}\.png$/);
		const notFound = images.find(([p]) => p.id === "ms-not-found");
		expect(notFound?.[1].url).toMatch(/\/og\/ms-default\.[0-9a-f]{8}\.png$/);
		expect(notFound?.[1].alt).toBe(MALAY_DEFAULT_CARD.alt);
		for (const [page, image] of images.filter(([p]) => p.lang === "ms"))
			expect(image.alt, page.id).toBe(cardFor(page).alt);
	}, 30_000);

	it("refuse a page id that would take the Malay default's name", async () => {
		await expect(
			writeCards(dir, [{ ...malayTwins()[0], id: "ms-default" }]),
		).rejects.toThrow("can't name a card: ms-default");
	});
});
