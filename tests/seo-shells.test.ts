import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
	escapeHtml,
	headTags,
	jsonLdText,
	redirectSources,
	robotsTxt,
	routePaths,
	routeProblems,
	seoShells,
	shell,
	sitemapXml,
} from "../seo-shells.ts";
import { ORIGIN, PAGES, type PageEntry } from "../src/seo/pages.ts";

const TEMPLATE = `<!doctype html>
<html lang="en-MY">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="/preferences.js"></script>
    <script type="module" crossorigin src="/assets/index-abc.js"></script>
  </head>
  <body>
    <div id="app"></div>
  </body>
</html>
`;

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

const byId = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;
const count = (html: string, pattern: RegExp) =>
	(html.match(new RegExp(pattern, "g")) ?? []).length;
/** The text of every JSON-LD block. */
const jsonLd = (html: string) =>
	[
		...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs),
	].map((m) => m[1]);

/** Each tag's name: the element, or its name, property, rel or type. */
const tagNames = (entry: PageEntry) =>
	headTags(entry).map((tag) =>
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
			"twitter:card",
			"theme-color",
			"theme-color",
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
			"twitter:card",
			"theme-color",
			"theme-color",
		]);
	});

	it("give the not-found page noindex, and no canonical, og:url or JSON-LD", () => {
		const html = shell(TEMPLATE, byId("not-found"));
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
		const html = shell(TEMPLATE, byId("salary"));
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
		const [text] = jsonLd(shell(TEMPLATE, salary));
		expect(JSON.parse(text)).toEqual(salary.jsonLd);
	});

	it("sets the page's language", () => {
		const html = shell(
			TEMPLATE.replace('lang="en-MY"', 'lang="en"'),
			byId("salary"),
		);
		expect(html).toContain('<html lang="en-MY">');
	});

	it("adds no script that could run: only the JSON-LD data block is inline", () => {
		for (const page of PAGES)
			expect(runnable(shell(TEMPLATE, page))).toEqual([]);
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
				shell(TEMPLATE.replace("<head>", `<head>${title}`), byId("salary")),
			).toThrow(/title/);
		expect(() =>
			shell(TEMPLATE.replace('<html lang="en-MY">', "<html>"), byId("salary")),
		).toThrow(/html lang/);
		expect(() =>
			shell(
				TEMPLATE.replace(/<meta name="viewport"[^>]*>/, ""),
				byId("salary"),
			),
		).toThrow(/viewport/);
	});
});

describe("escaping", () => {
	const html = shell(TEMPLATE, HOSTILE);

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

describe("robots.txt", () => {
	it("allows everything and points to the sitemap at ORIGIN (spec #27 §6.4)", () => {
		expect(robotsTxt()).toBe(
			`User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`,
		);
		// Scripts and styles stay crawlable, so search engines can render the pages.
		expect(robotsTxt()).not.toMatch(/Disallow/i);
	});
});

describe("sitemap.xml", () => {
	const page = (more: Partial<PageEntry>): PageEntry => ({
		...byId("salary"),
		...more,
	});

	it("lists the real registry's one indexable page, /salary, in the 0.9 namespace", () => {
		expect(sitemapXml(PAGES)).toBe(
			[
				'<?xml version="1.0" encoding="UTF-8"?>',
				'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
				"  <url>",
				`    <loc>${ORIGIN}/salary</loc>`,
				"  </url>",
				"</urlset>",
				"",
			].join("\n"),
		);
	});

	it("leaves out pages with no address or with noindex, and adds lastmod only when set", () => {
		const xml = sitemapXml([
			page({ id: "a", path: "/a", file: "a.html" }),
			page({ id: "b", path: "/b", file: "b.html", dateModified: "2026-11-01" }),
			page({ id: "c", path: "/c", file: "c.html", robots: "noindex" }),
			// Indexable but with no address, unlike not-found, which is noindex too (QA-1).
			page({ id: "d", path: undefined, file: "d.html" }),
			byId("not-found"),
		]);
		expect([...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1])).toEqual([
			`${ORIGIN}/a`,
			`${ORIGIN}/b`,
		]);
		expect(
			[...xml.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map((m) => m[1]),
		).toEqual(["2026-11-01"]);
		// One url per page, each with one loc; nothing else the spec leaves out.
		expect(xml.match(/<url>/g)).toHaveLength(2);
		expect(xml).not.toMatch(/priority|changefreq/);
	});

	it.each([
		"/a&b",
		"/a'b",
		"/a b",
		"/gaji-é",
		"/Salary",
		"/a\nb",
		"/a\u0000b",
	])("fails the build on the path %j, which the registry's rule rejects", (path) => {
		// Workers Builds deploys without running the tests, so the build itself checks (SEC-1, QA-4).
		expect(() => sitemapXml([page({ path })])).toThrow(/unsafe path/);
	});

	it.each([
		"2026-02-30",
		"2026-13-01",
		"2026-1-01",
		"01-11-2026",
		"2026-11-01T00:00:00Z",
		"2026-11-01<",
	])("fails the build on the dateModified %j, which isn't a real day", (date) => {
		expect(() => sitemapXml([page({ dateModified: date })])).toThrow(
			/not a real day/,
		);
	});

	it("takes a real day, a leap day included", () => {
		expect(sitemapXml([page({ dateModified: "2028-02-29" })])).toContain(
			"<lastmod>2028-02-29</lastmod>",
		);
	});

	it("fails the build rather than write a sitemap with no page", () => {
		expect(() => sitemapXml([byId("not-found")])).toThrow(/no page/);
	});
});

/** The parts of a generated route tree the plugin reads, as TanStack Router writes them. */
const routeTree = (...paths: string[]) =>
	`export interface FileRouteTypes {\n  fileRoutesByFullPath: FileRoutesByFullPath\n  fullPaths: ${paths.map((p) => `'${p}'`).join(" | ")}\n  to: '/'\n}\n`;
const REDIRECTS = "# A comment\n\n/ /salary 302\n";

describe("the route check", () => {
	it("reads a route tree's addresses, on one line or wrapped over several", () => {
		expect(routePaths(routeTree("/", "/salary"))).toEqual(["/", "/salary"]);
		expect(
			routePaths(
				"  fullPaths:\n    | '/'\n    | '/salary'\n    | '/about'\n  fileRoutesByTo: X\n",
			),
		).toEqual(["/", "/salary", "/about"]);
		expect(() => routePaths("export const routeTree = {}")).toThrow(
			/fullPaths/,
		);
	});

	it("fails rather than drop a route it can't read", () => {
		// Prettier writes a path holding ' in double quotes.
		expect(() =>
			routePaths(`  fullPaths: '/' | "/it's" | '/salary'\n  to: '/'\n`),
		).toThrow(`can't read "/it's"`);
		expect(() => routePaths("  fullPaths: never\n  to: never\n")).toThrow(
			"can't read never",
		);
	});

	it("doesn't count a rule with no destination, or one that redirects an address to itself", () => {
		expect(redirectSources("/a\n/b /b 301\n/c /salary 301\n")).toEqual(["/c"]);
	});

	it("counts only a redirect as sending an address elsewhere, not a 200 rewrite", () => {
		expect(
			redirectSources("/a /x\n/b /x 301\n/c /x 308\n/d /x 200\n/e /x 404\n"),
		).toEqual(["/a", "/b", "/c"]);
	});

	it("reads each rule's source from _redirects, skipping comments and blank lines", () => {
		expect(redirectSources(`${REDIRECTS}  /old   /salary 301\n`)).toEqual([
			"/",
			"/old",
		]);
	});

	it("passes the real registry against the real routes and _redirects (spec #27 §6.1)", () => {
		const read = (path: string) =>
			readFileSync(join(import.meta.dirname, "..", path), "utf8");
		// The committed route tree, as TanStack Router writes it. The showcase is left out of
		// production builds (vite.config.ts).
		const routes = routePaths(read("src/routeTree.gen.ts")).filter(
			(path) => !/^\/showcase(?:\/|$)/.test(path),
		);
		expect(routes).toContain("/salary");
		expect(
			routeProblems(routes, PAGES, redirectSources(read("public/_redirects"))),
		).toEqual([]);
	});

	it("finds a route with no entry, unless _redirects sends it elsewhere", () => {
		expect(routeProblems(["/", "/salary", "/about"], PAGES, ["/"])).toEqual([
			"the route /about has no registry entry, so a visit to it is a 404",
		]);
		expect(routeProblems(["/", "/salary"], PAGES, [])).toEqual([
			"the route / has no registry entry, so a visit to it is a 404",
		]);
	});

	it("takes a layout's index address with a trailing slash as the same address", () => {
		// What the generator lists for routes/guides/route.tsx with routes/guides/index.tsx.
		const pages = [
			...PAGES,
			{ ...PAGES[0], id: "guides", path: "/guides", file: "guides.html" },
		];
		expect(
			routeProblems(["/", "/guides", "/salary", "/guides/"], pages, ["/"]),
		).toEqual([]);
		expect(routeProblems(["/", "/salary", "/about/"], PAGES, ["/"])).toEqual([
			"the route /about has no registry entry, so a visit to it is a 404",
		]);
	});

	it("finds an entry whose file isn't the one Cloudflare serves at its path", () => {
		const pages = PAGES.map((p) =>
			p.id === "salary" ? { ...p, file: "salary-page.html" } : p,
		);
		expect(routeProblems(["/", "/salary"], pages, ["/"])).toEqual([
			"the registry entry for /salary is written to salary-page.html, not salary.html, so a visit to it is a 404",
		]);
	});

	it("finds an entry with no route", () => {
		expect(routeProblems(["/"], PAGES, ["/"])).toEqual([
			"the registry entry for /salary has no route",
		]);
	});
});

describe("the plugin", () => {
	type Hook = (options: { dir?: string }, bundle: object) => void;
	const built = { "index.html": { type: "asset", source: TEMPLATE } };
	let sources: { routeTree: string; redirects: string };
	let dir: string;

	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "seo-shells-"));
		sources = {
			routeTree: join(dir, "routeTree.gen.ts"),
			redirects: join(dir, "_redirects"),
		};
		writeFileSync(sources.routeTree, routeTree("/", "/salary"));
		writeFileSync(sources.redirects, REDIRECTS);
		mkdirSync(join(dir, "dist"));
		writeFileSync(join(dir, "dist", "index.html"), TEMPLATE);
	});
	afterEach(() => rmSync(dir, { recursive: true }));

	/** Runs the plugin's hooks in Vite's order: generateBundle, then writeBundle. */
	const write = (bundle: object, pages = PAGES, out?: string) => {
		const plugin = seoShells(sources, pages);
		(plugin.generateBundle as () => void)();
		(plugin.writeBundle as Hook)({ dir: out }, bundle);
	};
	const out = () => join(dir, "dist");

	it("writes each page's shell, robots.txt and the sitemap, and removes Vite's index.html", () => {
		write(built, PAGES, out());
		for (const page of PAGES)
			expect(readFileSync(join(out(), page.file), "utf8")).toBe(
				shell(TEMPLATE, page),
			);
		expect(readFileSync(join(out(), "robots.txt"), "utf8")).toBe(robotsTxt());
		expect(readFileSync(join(out(), "sitemap.xml"), "utf8")).toBe(
			sitemapXml(PAGES),
		);
		expect(existsSync(join(out(), "index.html"))).toBe(false);
	});

	it("fails the build rather than write nothing, or pages with no 404 page", () => {
		expect(() => write({}, PAGES, out())).toThrow(/index.html/);
		expect(() => write(built, PAGES)).toThrow(/output folder/);
		expect(() =>
			write(
				built,
				PAGES.filter((p) => p.id !== "not-found"),
				out(),
			),
		).toThrow(/not-found/);
	});

	it("fails the build before Vite writes anything when a route has no entry", () => {
		writeFileSync(sources.routeTree, routeTree("/", "/salary", "/about"));
		expect(() => (seoShells(sources).generateBundle as () => void)()).toThrow(
			"seo-shells: the route /about has no registry entry, so a visit to it is a 404",
		);
		expect(() => write(built, PAGES, out())).toThrow(
			"seo-shells: the route /about has no registry entry, so a visit to it is a 404",
		);
		expect(existsSync(join(out(), "salary.html"))).toBe(false);
	});

	it("fails the build before any page is written when the sitemap can't be (QA-2)", () => {
		const pages = PAGES.map((p) =>
			p.id === "salary" ? { ...p, dateModified: "2026-02-30" } : p,
		);
		expect(() =>
			(seoShells(sources, pages).generateBundle as () => void)(),
		).toThrow(/not a real day/);
		expect(() => write(built, pages, out())).toThrow(/not a real day/);
		expect(existsSync(join(out(), "salary.html"))).toBe(false);
	});

	it("fails the build when the route tree or _redirects is missing", () => {
		rmSync(sources.redirects);
		expect(() => write(built, PAGES, out())).toThrow(/_redirects/);
		writeFileSync(sources.redirects, REDIRECTS);
		rmSync(sources.routeTree);
		expect(() => write(built, PAGES, out())).toThrow(/routeTree/);
	});
});
