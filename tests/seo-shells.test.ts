import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { faviconSvg, ICON_FILES, manifest } from "../icons.ts";
import {
	buildHasMalay,
	ENGLISH_ONLY_BLOCK,
	ignoredRouteFolders,
	MALAY_BLOCK,
	MALAY_LAUNCHED,
	malayDefine,
	withoutBlock,
	withoutEnglishOnlyRules,
	withoutMalayRules,
} from "../launch-switch.ts";
import {
	type CardImage,
	checkNoMalay,
	devPage,
	escapeHtml,
	HOME_CANONICAL,
	HOST_FILES,
	hasMalayRule,
	headTags,
	homePage,
	homeScript,
	hostRedirects,
	hreflangs,
	jsonLdText,
	redirectSources,
	robotsTxt,
	rootRules,
	routePaths,
	routePattern,
	routeProblems,
	type ShellSources,
	seoShells,
	shell,
	sitemapXml,
	writeCards,
} from "../seo-shells.ts";
import {
	builtPages,
	cardFor,
	DEFAULT_CARD,
	MALAY_DEFAULT_CARD,
	malayTwins,
	ORIGIN,
	PAGES,
	type PageEntry,
} from "../src/seo/pages.ts";
import { homeAddress, LANGUAGE_KEY } from "../src/site/saved-language.ts";
import { MALAY_PREFIX } from "../src/site/twin-href.ts";
import { HOME, LANGUAGE_NAMES, NOT_FOUND } from "../src/site/wording.ts";

const TEMPLATE = `<!doctype html>
<html lang="en-MY">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="/preferences.js"></script>
    <script type="module" crossorigin src="/assets/index-abc.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/index-abc.css">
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

/** A card as the plugin passes it to the writer. */
const IMAGE: CardImage = {
	url: `${ORIGIN}/og/salary.0123abcd.png`,
	alt: "Petawang: a card",
};
const HOSTILE_IMAGE: CardImage = {
	url: `${ORIGIN}/og/x.png?a=1&b="2"`,
	alt: `Alt & "quoted" <b>`,
};

const byId = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;
/** Every registry address: the routes a build with no problems has (/ is redirected). */
const PATHS = PAGES.flatMap((p) => (p.path ? [p.path] : []));
const count = (html: string, pattern: RegExp) =>
	(html.match(new RegExp(pattern, "g")) ?? []).length;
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

describe("robots.txt", () => {
	it("allows everything but /go/, and points to the sitemap at ORIGIN (spec #27 §6.4, #186)", () => {
		expect(robotsTxt()).toBe(
			`User-agent: *\nAllow: /\nDisallow: /go/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`,
		);
		// Scripts and styles stay crawlable, so search engines can render the pages: the one
		// Disallow is the prefilled links' redirects.
		expect(robotsTxt().match(/Disallow:.*/gi)).toEqual(["Disallow: /go/"]);
	});
});

describe("sitemap.xml", () => {
	const page = (more: Partial<PageEntry>): PageEntry => ({
		...byId("salary"),
		...more,
	});

	it("lists the real registry's indexable pages, Your map, the education and About pages with their lastmod, in the 0.9 namespace", () => {
		const dated = (name: string) => [
			"  <url>",
			`    <loc>${ORIGIN}/${name}</loc>`,
			`    <lastmod>${byId(name).dateModified}</lastmod>`,
			"  </url>",
		];
		// EPF's own day: "Your EPF accounts" was added (#321). The other education pages keep theirs.
		expect(byId("epf").dateModified).toBe("2026-12-13");
		expect(byId("socso").dateModified).toBe("2026-12-06");
		// Your map's own day: its text as the overview (#423).
		expect(byId("map").dateModified).toBe("2026-12-21");
		// Kinds of savings and investments (#308), as its own literal (QA308-6): `dated` reads the
		// same registry value it checks.
		expect(byId("savings-and-investments").dateModified).toBe("2026-12-13");
		expect(sitemapXml(PAGES)).toBe(
			[
				'<?xml version="1.0" encoding="UTF-8"?>',
				'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
				"  <url>",
				`    <loc>${ORIGIN}/salary</loc>`,
				"  </url>",
				// Commitments (#218), dated the day its text last changed.
				...dated("commitments"),
				// Tax relief (#326), dated the day its text last changed.
				...dated("tax-relief"),
				// What you own (#307), dated the day its text last changed.
				...dated("what-you-own"),
				// The Simulator (#317), dated the day its text last changed.
				...dated("simulator"),
				// Your map (#88), dated the day its data last changed (#68).
				...dated("map"),
				...dated("epf"),
				...dated("socso"),
				...dated("eis"),
				...dated("pcb"),
				// How tax relief works (#334), right after PCB, dated the day its text last changed.
				...dated("reliefs"),
				// What is CCRIS? (#224) and How loan interest works (#225), dated the day their text
				// last changed.
				...dated("ccris"),
				...dated("interest"),
				// Kinds of savings and investments (#308), dated the day its text last changed.
				...dated("savings-and-investments"),
				// How to check a firm or scheme (#321).
				...dated("check-a-firm"),
				// The list of articles (#166), with no lastmod yet (#168).
				"  <url>",
				`    <loc>${ORIGIN}/articles</loc>`,
				"  </url>",
				// The About page (#39), with its own lastmod.
				...dated("about"),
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

	it.each(["/a&b", "/a'b", "/a b", "/gaji-é", "/Salary", "/a\nb", "/a\u0000b"])(
		"fails the build on the path %j, which the registry's rule rejects",
		(path) => {
			// Workers Builds deploys without running the tests, so the build itself checks (SEC-1, QA-4).
			expect(() => sitemapXml([page({ path })])).toThrow(/unsafe path/);
		},
	);

	it.each([
		"2026-02-30",
		"2026-13-01",
		"2026-1-01",
		"01-11-2026",
		"2026-11-01T00:00:00Z",
		"2026-11-01<",
	])(
		"fails the build on the dateModified %j, which isn't a real day",
		(date) => {
			expect(() => sitemapXml([page({ dateModified: date })])).toThrow(
				/not a real day/,
			);
		},
	);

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
/** `_redirects` as the switch's off state ships it: / to /salary, in the English-only block. */
const REDIRECTS = `# A comment\n\n${ENGLISH_ONLY_BLOCK.start}\n/ /salary 302\n${ENGLISH_ONLY_BLOCK.end}\n`;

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

	it("passes the real registry against the real routes and _redirects (spec #27 §6.1), with the Malay pages and without", () => {
		const read = (path: string) =>
			readFileSync(join(import.meta.dirname, "..", path), "utf8");
		// The committed route tree, as TanStack Router writes it. The showcase is left out of
		// production builds (vite.config.ts).
		const routes = routePaths(read("src/routeTree.gen.ts")).filter(
			(path) => !/^\/showcase(?:\/|$)/.test(path),
		);
		expect(routes).toContain("/salary");
		expect(routes).toContain("/ms/salary");
		const redirects = read("public/_redirects");
		// With the launch switch on: every page and its Malay twin, and / is the page at / (#109),
		// which the plugin passes as sending a person elsewhere; no rule redirects it.
		const on = redirectSources(hostRedirects(redirects, true));
		expect(on).not.toContain("/");
		expect(routeProblems(routes, builtPages(true), [...on, "/"])).toEqual([]);
		// Off, as a production build before launch: no ms/ routes, entries or redirects, and
		// _redirects sends / to /salary.
		const off = redirectSources(hostRedirects(redirects, false));
		expect(off).toContain("/");
		expect(
			routeProblems(
				routes.filter((path) => !/^\/ms(?:\/|$)/.test(path)),
				builtPages(false),
				off,
			),
		).toEqual([]);
		// And each half alone fails: the check reaches the Malay routes, and /.
		expect(routeProblems(routes, builtPages(false), off)).toContain(
			"the route /ms/salary has no registry entry, so a visit to it is a 404",
		);
		expect(routeProblems(routes, builtPages(true), on)).toEqual([
			"the route / has no registry entry, so a visit to it is a 404",
		]);
	});

	it("finds a route with no entry, unless _redirects sends it elsewhere", () => {
		expect(routeProblems(["/", ...PATHS, "/help"], PAGES, ["/"])).toEqual([
			"the route /help has no registry entry, so a visit to it is a 404",
		]);
		expect(routeProblems(["/", ...PATHS], PAGES, [])).toEqual([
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
			routeProblems(["/", "/guides", ...PATHS, "/guides/"], pages, ["/"]),
		).toEqual([]);
		expect(routeProblems(["/", ...PATHS, "/help/"], PAGES, ["/"])).toEqual([
			"the route /help has no registry entry, so a visit to it is a 404",
		]);
	});

	it("lets a route with a parameter serve the entries it matches, and needs none of its own (#165)", () => {
		const article = {
			...PAGES[0],
			id: "article-a",
			path: "/articles/a",
			file: "articles/a.html",
		};
		const routes = ["/", ...PATHS, "/articles/$slug"];
		// No entry under it: every address it matches is a 404 at the host, as in the app.
		expect(routeProblems(routes, PAGES, ["/"])).toEqual([]);
		expect(routeProblems(routes, [...PAGES, article], ["/"])).toEqual([]);
		// An entry it doesn't match still needs its own route: one segment per parameter.
		const deeper = {
			...article,
			path: "/articles/a/b",
			file: "articles/a/b.html",
		};
		expect(routeProblems(routes, [...PAGES, deeper], ["/"])).toEqual([
			"the registry entry for /articles/a/b has no route",
		]);
		expect(routeProblems(["/", ...PATHS], [...PAGES, article], ["/"])).toEqual([
			"the registry entry for /articles/a has no route",
		]);
		// And its file must still be the one the host serves at its path.
		expect(
			routeProblems(routes, [...PAGES, { ...article, file: "a.html" }], ["/"]),
		).toEqual([
			"the registry entry for /articles/a is written to a.html, not articles/a.html, so a visit to it is a 404",
		]);
		expect(routePattern("/articles/$slug").test("/articles/x.y")).toBe(true);
		expect(routePattern("/a.b/$slug").test("/aXb/x")).toBe(false);
	});

	it("finds an entry whose file isn't the one Cloudflare serves at its path", () => {
		const pages = PAGES.map((p) =>
			p.id === "salary" ? { ...p, file: "salary-page.html" } : p,
		);
		expect(routeProblems(["/", ...PATHS], pages, ["/"])).toEqual([
			"the registry entry for /salary is written to salary-page.html, not salary.html, so a visit to it is a 404",
		]);
	});

	it("finds an entry with no route", () => {
		expect(routeProblems(["/"], PAGES, ["/"])).toEqual(
			PATHS.map((path) => `the registry entry for ${path} has no route`),
		);
		expect(PATHS).toEqual([
			"/salary",
			"/commitments",
			"/tax-relief",
			"/what-you-own",
			"/simulator",
			"/map",
			"/epf",
			"/socso",
			"/eis",
			"/pcb",
			"/reliefs",
			"/ccris",
			"/interest",
			"/savings-and-investments",
			"/check-a-firm",
			"/articles",
			"/about",
		]);
	});
});

describe("the plugin", () => {
	type Hook = (options: { dir?: string }, bundle: object) => Promise<void>;
	const built = { "index.html": { type: "asset", source: TEMPLATE } };
	let sources: ShellSources;
	let dir: string;

	beforeEach(() => {
		dir = mkdtempSync(join(tmpdir(), "seo-shells-"));
		sources = {
			routeTree: join(dir, "routeTree.gen.ts"),
			redirects: join(dir, "_redirects"),
			publicDir: join(dir, "public"),
			// As the e2e build: the switch's off state has its own tests below.
			malay: true,
		};
		mkdirSync(sources.publicDir);
		writeFileSync(sources.routeTree, routeTree("/", ...PATHS));
		writeFileSync(sources.redirects, REDIRECTS);
		mkdirSync(join(dir, "dist"));
		writeFileSync(join(dir, "dist", "index.html"), TEMPLATE);
		// Vite copies public/ into the output folder before the plugin runs.
		writeFileSync(join(dir, "dist", "_redirects"), REDIRECTS);
	});
	afterEach(() => rmSync(dir, { recursive: true }));

	/** Runs the plugin's hooks in Vite's order, as Vite calls them: generateBundle, then writeBundle. */
	const write = async (bundle: object, pages = PAGES, out?: string) => {
		const plugin = seoShells(sources, pages);
		await (plugin.generateBundle as Hook)({ dir: out }, bundle);
		await (plugin.writeBundle as Hook)({ dir: out }, bundle);
	};
	/** What a build leaves in the output folder, apart from Vite's index.html and public/'s copy. */
	const written = () =>
		readdirSync(out()).filter(
			(file) => file !== "index.html" && file !== "_redirects",
		);
	const out = () => join(dir, "dist");

	it("writes each page's shell with its own card, robots.txt, the sitemap and the page at /", async () => {
		await write(built, PAGES, out());
		// One card per page with its own strings, plus the site default, named by their bytes.
		const cards = readdirSync(join(out(), "og")).sort();
		expect(cards).toEqual(
			[
				"about",
				"ccris",
				"check-a-firm",
				"commitments",
				"default",
				"eis",
				"epf",
				"interest",
				"map",
				"pcb",
				"reliefs",
				"salary",
				"savings-and-investments",
				"simulator",
				"socso",
				"tax-relief",
				"what-you-own",
			].map((id) =>
				expect.stringMatching(new RegExp(`^${id}\\.[0-9a-f]{8}\\.png$`)),
			),
		);
		for (const name of cards) {
			const hash = createHash("sha256")
				.update(readFileSync(join(out(), "og", name)))
				.digest("hex");
			expect(name.split(".")[1]).toBe(hash.slice(0, 8));
		}
		const card = (prefix: string) =>
			`${ORIGIN}/og/${cards.find((c) => c.startsWith(prefix))}`;
		for (const page of PAGES) {
			// The not-found page and the list of articles show the site default (#166; its own card
			// comes with #168).
			const own = page.id !== "not-found" && page.id !== "articles";
			expect(readFileSync(join(out(), page.file), "utf8")).toBe(
				shell(TEMPLATE, page, {
					url: card(own ? `${page.id}.` : "default."),
					alt: cardFor(page).alt,
				}),
			);
		}
		// The 404 page shows the site default (spec #27 §4.3).
		expect(cardFor(byId("not-found"))).toBe(DEFAULT_CARD);
		// The icons and the manifest (#34), as icons.ts draws them.
		expect(readFileSync(join(out(), "favicon.svg"), "utf8")).toBe(faviconSvg());
		expect(readFileSync(join(out(), "manifest.webmanifest"), "utf8")).toBe(
			manifest(),
		);
		for (const file of [
			"favicon.ico",
			"apple-touch-icon.png",
			"icon-192.png",
			"icon-512.png",
			"icon-512-maskable.png",
		])
			expect(existsSync(join(out(), file)), file).toBe(true);
		expect(readFileSync(join(out(), "robots.txt"), "utf8")).toBe(robotsTxt());
		expect(readFileSync(join(out(), "sitemap.xml"), "utf8")).toBe(
			sitemapXml(PAGES),
		);
		// With the Malay pages (as here), the page at / and its script replace Vite's index.html,
		// and no rule sends / elsewhere first (#109).
		expect(readFileSync(join(out(), "index.html"), "utf8")).toBe(
			homePage(TEMPLATE),
		);
		expect(readFileSync(join(out(), "home.js"), "utf8")).toBe(homeScript());
		expect(readFileSync(join(out(), "_redirects"), "utf8")).toBe(
			"# A comment\n\n",
		);
	});

	it("fails the build when _redirects sends / elsewhere outside the English-only block, as the page at / would never show", async () => {
		writeFileSync(sources.redirects, `/ /about 302\n${REDIRECTS}`);
		await expect(write(built, PAGES, out())).rejects.toThrow(
			"seo-shells: _redirects sends / elsewhere, so the page at / would never show",
		);
		expect(written()).toEqual([]);
		// Any status, a 200 rewrite included, and the `/*` splat hide the page at / too.
		for (const rule of [
			"/ /about 200",
			"/ /about 301",
			"/ /about",
			"/* /about 302",
			"/* /index.html 200",
		]) {
			writeFileSync(sources.redirects, `${rule}\n${REDIRECTS}`);
			await expect(write(built, PAGES, out()), rule).rejects.toThrow(
				"seo-shells: _redirects sends / elsewhere, so the page at / would never show",
			);
		}
		// The positive control: the same rule inside the English-only block, which a build with the
		// Malay pages (as here) leaves out, so the page at / is written.
		writeFileSync(sources.redirects, REDIRECTS);
		await write(built, PAGES, out());
		expect(existsSync(join(out(), "index.html"))).toBe(true);
	});

	it("fails the build on a page id that can't name a card file, before writing any (SEC6-4)", async () => {
		const salary = byId("salary");
		for (const id of ["default", "Salary", "../x", "a/b", "a.b", "a b", ""])
			await expect(
				writeCards(out(), [{ ...salary, id }]),
				JSON.stringify(id),
			).rejects.toThrow(`a page id can't name a card: ${id}`);
		expect(existsSync(join(out(), "og"))).toBe(false);
		// Every id in the registry is one.
		expect((await writeCards(out(), PAGES)).map(([page]) => page.id)).toEqual(
			PAGES.map((p) => p.id),
		);
	});

	it("fails the build rather than write nothing, or pages with no 404 page", async () => {
		await expect(write({}, PAGES, out())).rejects.toThrow(/index.html/);
		await expect(write(built, PAGES)).rejects.toThrow(/output folder/);
		await expect(
			write(
				built,
				PAGES.filter((p) => p.id !== "not-found"),
				out(),
			),
		).rejects.toThrow(/not-found/);
	});

	it("fails the build before Vite writes anything when a route has no entry", async () => {
		writeFileSync(sources.routeTree, routeTree("/", ...PATHS, "/help"));
		expect(() => (seoShells(sources).generateBundle as () => void)()).toThrow(
			"seo-shells: the route /help has no registry entry, so a visit to it is a 404",
		);
		await expect(write(built, PAGES, out())).rejects.toThrow(
			"seo-shells: the route /help has no registry entry, so a visit to it is a 404",
		);
		expect(existsSync(join(out(), "salary.html"))).toBe(false);
	});

	it("fails the build before any page is written when the sitemap can't be (QA-2)", async () => {
		const pages = PAGES.map((p) =>
			p.id === "salary" ? { ...p, dateModified: "2026-02-30" } : p,
		);
		expect(() =>
			(seoShells(sources, pages).generateBundle as () => void)(),
		).toThrow(/not a real day/);
		await expect(write(built, pages, out())).rejects.toThrow(/not a real day/);
		// No page, card, icon or manifest (QA7-3).
		expect(written()).toEqual([]);
		for (const file of ["salary.html", "favicon.svg", "manifest.webmanifest"])
			expect(existsSync(join(out(), file)), file).toBe(false);
	});

	it("fails the build before anything is written when public/ holds a file it generates (#34)", async () => {
		expect(ICON_FILES).toHaveLength(7);
		for (const file of ICON_FILES) {
			writeFileSync(join(sources.publicDir, file), "from public/");
			// Vite has copied public/ into the output folder by the time the plugin runs.
			writeFileSync(join(out(), file), "from public/");
			const error = `seo-shells: public/ holds ${file}, which the build generates from the mark (icons.ts); remove it from public/`;
			expect(() =>
				(seoShells(sources).generateBundle as (o: object) => void)({
					dir: out(),
				}),
			).toThrow(error);
			await expect(write(built, PAGES, out())).rejects.toThrow(error);
			// Nothing else written: no page, card or other icon, and the copy is untouched.
			expect(written(), file).toEqual([file]);
			expect(readFileSync(join(out(), file), "utf8")).toBe("from public/");
			rmSync(join(sources.publicDir, file));
			rmSync(join(out(), file));
		}
		// Each clash is named.
		for (const file of ["favicon.ico", "icon-192.png"])
			writeFileSync(join(sources.publicDir, file), "");
		await expect(write(built, PAGES, out())).rejects.toThrow(
			"seo-shells: public/ holds favicon.ico, icon-192.png,",
		);
	});

	it("builds again into an output folder it isn't emptying, replacing its own icons (QA7-1)", async () => {
		await write(built, PAGES, out());
		const first = Object.fromEntries(
			ICON_FILES.map((file) => [file, readFileSync(join(out(), file))]),
		);
		// Vite writes index.html again on every build, and copies public/ again.
		writeFileSync(join(out(), "index.html"), TEMPLATE);
		writeFileSync(join(out(), "_redirects"), REDIRECTS);
		await write(built, PAGES, out());
		for (const file of ICON_FILES)
			expect(readFileSync(join(out(), file)).equals(first[file]), file).toBe(
				true,
			);
	});

	it("fails the build when the route tree or _redirects is missing", async () => {
		rmSync(sources.redirects);
		await expect(write(built, PAGES, out())).rejects.toThrow(/_redirects/);
		writeFileSync(sources.redirects, REDIRECTS);
		rmSync(sources.routeTree);
		await expect(write(built, PAGES, out())).rejects.toThrow(/routeTree/);
	});

	describe("the Malay launch switch (#108)", () => {
		const MALAY_REDIRECTS = `${REDIRECTS}${MALAY_BLOCK.start}\n/ms /ms/salary 302\n/ms/ /ms/salary 302\n${MALAY_BLOCK.end}\n`;
		const HEADERS = `/*\n  X-Frame-Options: DENY\n${MALAY_BLOCK.start}\n# The Malay pages.\n/ms/*\n  Cache-Control: no-cache\n${MALAY_BLOCK.end}\n/salary\n  Cache-Control: no-cache\n`;
		const MALAY_PATHS = PATHS.map((p) => `/ms${p}`);
		/** What Vite has copied from public/ by the time the plugin runs: the host files as written. */
		const copyHostFiles = () => {
			writeFileSync(join(out(), "_redirects"), MALAY_REDIRECTS);
			writeFileSync(join(out(), "_headers"), HEADERS);
		};
		beforeEach(() => {
			writeFileSync(sources.redirects, MALAY_REDIRECTS);
			copyHostFiles();
		});

		// It renders a card for every page in both languages: past the default 5 s on a loaded
		// machine, so it has longer.
		it("on: writes each Malay shell to ms/<slug>.html in ms-MY, ms/404.html, their cards and sitemap lines, and drops only the English-only rules from the host files", async () => {
			writeFileSync(
				sources.routeTree,
				routeTree("/", ...PATHS, "/ms", "/ms/", ...MALAY_PATHS),
			);
			const pages = builtPages(true);
			await write(built, pages, out());
			for (const slug of [
				"salary",
				"commitments",
				"epf",
				"socso",
				"eis",
				"pcb",
				"reliefs",
				"ccris",
				"interest",
				"savings-and-investments",
				"check-a-firm",
				"about",
				"map",
			]) {
				const html = readFileSync(join(out(), "ms", `${slug}.html`), "utf8");
				expect(html, slug).toContain('<html lang="ms-MY">');
				expect(html, slug).toContain(
					`<link rel="canonical" href="${ORIGIN}/ms/${slug}" />`,
				);
				expect(html, slug).toMatch(
					new RegExp(`og/ms-${slug}\\.[0-9a-f]{8}\\.png`),
				);
				expect(
					readFileSync(join(out(), `${slug}.html`), "utf8"),
					slug,
				).toContain('<html lang="en-MY">');
			}
			const notFound = readFileSync(join(out(), "ms", "404.html"), "utf8");
			expect(notFound).toContain('<html lang="ms-MY">');
			expect(notFound).toContain('content="noindex"');
			const sitemap = readFileSync(join(out(), "sitemap.xml"), "utf8");
			for (const path of [...PATHS, ...MALAY_PATHS])
				expect(sitemap, path).toContain(`<loc>${ORIGIN}${path}</loc>`);
			expect(readFileSync(join(out(), "_redirects"), "utf8")).toBe(
				`# A comment\n\n${MALAY_BLOCK.start}\n/ms /ms/salary 302\n/ms/ /ms/salary 302\n${MALAY_BLOCK.end}\n`,
			);
			expect(readFileSync(join(out(), "_headers"), "utf8")).toBe(HEADERS);
			expect(existsSync(join(out(), "index.html"))).toBe(true);
			expect(existsSync(join(out(), "home.js"))).toBe(true);
			// Every shell, English and Malay, is `shell` given every page the build writes, so each
			// head has its pair's language links (CR113-2). The cards are drawn the same again.
			const cards = mkdtempSync(join(tmpdir(), "seo-shells-cards-"));
			try {
				const images = await writeCards(cards, pages);
				expect(images.map(([page]) => page)).toEqual(pages);
				for (const [page, image] of images)
					expect(readFileSync(join(out(), page.file), "utf8"), page.file).toBe(
						shell(TEMPLATE, page, image, pages),
					);
			} finally {
				rmSync(cards, { recursive: true, force: true });
			}
		}, 10_000);

		it("off: writes no Malay shell, card or sitemap line, and drops the Malay rules from the copied host files", async () => {
			const off = { ...sources, malay: false };
			const plugin = seoShells(off, builtPages(false));
			await (plugin.generateBundle as Hook)({ dir: out() }, built);
			await (plugin.writeBundle as Hook)({ dir: out() }, built);
			expect(existsSync(join(out(), "ms"))).toBe(false);
			expect(
				readdirSync(join(out(), "og")).filter((f) => f.startsWith("ms-")),
			).toEqual([]);
			expect(readFileSync(join(out(), "sitemap.xml"), "utf8")).not.toContain(
				"/ms",
			);
			expect(readFileSync(join(out(), "_redirects"), "utf8")).toBe(REDIRECTS);
			expect(readFileSync(join(out(), "_headers"), "utf8")).toBe(
				"/*\n  X-Frame-Options: DENY\n/salary\n  Cache-Control: no-cache\n",
			);
			expect(readFileSync(join(out(), "salary.html"), "utf8")).toContain(
				'<html lang="en-MY">',
			);
			// No page at /: _redirects sends it to /salary (#109).
			expect(existsSync(join(out(), "index.html"))).toBe(false);
			expect(existsSync(join(out(), "home.js"))).toBe(false);
		});

		it("off: fails the build if its output has anything Malay by another route, such as a rule outside the block", async () => {
			// A /ms rule left outside the markers, as a hand edit might: the strip keeps it.
			writeFileSync(
				join(out(), "_headers"),
				`${HEADERS}/ms/about\n  Cache-Control: no-cache\n`,
			);
			const plugin = seoShells({ ...sources, malay: false }, builtPages(false));
			await (plugin.generateBundle as Hook)({ dir: out() }, built);
			await expect(
				(plugin.writeBundle as Hook)({ dir: out() }, built),
			).rejects.toThrow(
				"the Malay pages are switched off, but the build has a rule for /ms in _headers",
			);
		});

		it("off: fails the build if the registry or the routes still have Malay pages", async () => {
			const off = { ...sources, malay: false };
			expect(() =>
				(seoShells(off, builtPages(true)).generateBundle as () => void)(),
			).toThrow("the Malay pages are switched off, but the registry has them");
			// A route tree that kept the ms/ folder: its routes have no entry.
			writeFileSync(
				sources.routeTree,
				routeTree("/", ...PATHS, "/ms", "/ms/", ...MALAY_PATHS),
			);
			expect(() =>
				(seoShells(off, builtPages(false)).generateBundle as () => void)(),
			).toThrow("the route /ms/salary has no registry entry");
		});

		it("off: fails the build if nothing answers /: no page there, so _redirects must send it on", () => {
			const off = { ...sources, malay: false };
			writeFileSync(
				sources.redirects,
				MALAY_REDIRECTS.replace("/ /salary 302\n", ""),
			);
			expect(() =>
				(seoShells(off, builtPages(false)).generateBundle as () => void)(),
			).toThrow("the route / has no registry entry");
			// The positive control: with the rule, it passes.
			writeFileSync(sources.redirects, MALAY_REDIRECTS);
			expect(() =>
				(seoShells(off, builtPages(false)).generateBundle as () => void)(),
			).not.toThrow();
		});

		it("checkNoMalay names each way Malay could reach a build that's switched off", () => {
			const write = (file: string, text = "") => {
				mkdirSync(join(out(), file, ".."), { recursive: true });
				writeFileSync(join(out(), file), text);
			};
			write("sitemap.xml", `<loc>${ORIGIN}/salary</loc>`);
			write("_redirects", REDIRECTS);
			// An off build removes Vite's index.html.
			rmSync(join(out(), "index.html"));
			write("_headers", "/*\n  X-Frame-Options: DENY\n# no /ms rules here\n");
			// The positive control: a clean output passes.
			expect(() => checkNoMalay(out())).not.toThrow();
			const leaks: Array<[string, () => void, () => void]> = [
				[
					"the ms/ folder",
					() => write("ms/salary.html"),
					() => rmSync(join(out(), "ms"), { recursive: true }),
				],
				[
					"og/ms-salary.abcd1234.png",
					() => write("og/ms-salary.abcd1234.png"),
					() => rmSync(join(out(), "og"), { recursive: true }),
				],
				[
					"a sitemap line under /ms",
					() => write("sitemap.xml", `<loc>${ORIGIN}/ms/salary</loc>`),
					() => write("sitemap.xml", ""),
				],
				[
					"a Malay link in llms.txt",
					() => write("llms.txt", `- \`${ORIGIN}/go/ms/salary#…\`: in Malay.`),
					() => write("llms.txt", `- \`${ORIGIN}/go/salary#…\`: Salary.`),
				],
				[
					"a rule for /ms in _redirects",
					() => write("_redirects", "/ms /ms/salary 302\n"),
					() => write("_redirects", REDIRECTS),
				],
				[
					"a rule for /ms in _headers",
					() => write("_headers", "/ms/*\n  Cache-Control: no-cache\n"),
					() => write("_headers", ""),
				],
				// The page at / and its script, which can send a person to /ms/salary (#109).
				[
					"a page at / (index.html)",
					() => write("index.html", homePage(TEMPLATE)),
					() => rmSync(join(out(), "index.html")),
				],
				[
					"a page at / (home.js)",
					() => write("home.js", homeScript()),
					() => rmSync(join(out(), "home.js")),
				],
				// Under another name: a top-level page or script that reads the saved language or
				// names the Malay Salary page (SEC109-3).
				[
					"a page at / (start.js)",
					() => write("start.js", `localStorage.getItem("${LANGUAGE_KEY}")`),
					() => rmSync(join(out(), "start.js")),
				],
				// A top-level page or script that names the Malay pages, named as such (SEC113-1):
				// an English shell's head with their language links or locale, or a link under /ms.
				[
					"the Malay pages named in welcome.html",
					() => write("welcome.html", '<a href="/ms/salary">BM</a>'),
					() => rmSync(join(out(), "welcome.html")),
				],
				[
					"the Malay pages named in epf.html",
					() =>
						write(
							"epf.html",
							`<head>\n    <link rel="alternate" hreflang="ms-MY" href="${ORIGIN}/ms/epf" />\n</head>`,
						),
					() => write("epf.html", "<head></head>"),
				],
				[
					"the Malay pages named in epf.html",
					() =>
						write(
							"epf.html",
							'<link rel="alternate" hreflang="en-MY" href="/epf" />',
						),
					() => write("epf.html", "<head></head>"),
				],
				[
					"the Malay pages named in salary.html",
					() =>
						write(
							"salary.html",
							'<meta property="og:locale:alternate" content="ms_MY" />',
						),
					() => write("salary.html", "<head></head>"),
				],
				[
					"the Malay pages named in about.html",
					() =>
						write(
							"about.html",
							`<script type="application/ld+json">{"url":"${ORIGIN}/ms/about"}</script>`,
						),
					() => write("about.html", "<head></head>"),
				],
				[
					"the Malay pages named in chunk.js",
					() => write("chunk.js", 'location.assign("/ms/epf")'),
					() => rmSync(join(out(), "chunk.js")),
				],
				// The switch's code, hidden or not: its key, and its twin address (CR109-1).
				[
					"the language switch (assets/index-abc.js)",
					() =>
						write(
							"assets/index-abc.js",
							`localStorage.setItem("${LANGUAGE_KEY}","ms")`,
						),
					() => write("assets/index-abc.js", "console.log(1)"),
				],
				[
					"the language switch (assets/salary-abc.js)",
					() =>
						write("assets/salary-abc.js", `e.replace(${MALAY_PREFIX},\`\`)`),
					() => write("assets/salary-abc.js", "console.log(1)"),
				],
			];
			for (const [name, leak, undo] of leaks) {
				leak();
				expect(() => checkNoMalay(out()), name).toThrow(
					`the Malay pages are switched off, but the build has ${name}`,
				);
				undo();
				expect(() => checkNoMalay(out()), name).not.toThrow();
			}
			expect(HOST_FILES).toEqual(["_redirects", "_headers"]);
		});
	});
});

describe("the launch switch (launch-switch.ts, #108)", () => {
	const root = (path: string) =>
		readFileSync(join(import.meta.dirname, "..", path), "utf8");

	it("is on since launch (#114), so every production build has the Malay pages", () => {
		expect(MALAY_LAUNCHED).toBe(true);
		expect(buildHasMalay({})).toBe(true);
		expect(buildHasMalay({ MALAY_PAGES: "" })).toBe(true);
	});

	it("before launch, left a production build without the Malay pages unless MALAY_PAGES=on", () => {
		expect(buildHasMalay({}, false)).toBe(false);
		expect(buildHasMalay({ MALAY_PAGES: "" }, false)).toBe(false);
		expect(buildHasMalay({ MALAY_PAGES: "on" }, false)).toBe(true);
	});

	// The host files as each build ships them, read as Cloudflare reads them: the first rule that
	// matches wins. The served suite runs the build with the Malay pages, so production's / is
	// checked here (CR109-4).
	it("a build without the Malay pages answers / with a 302 to /salary that nothing keeps; one with them has no rule for /", () => {
		const shipped = (malay: boolean) =>
			hostRedirects(root("public/_redirects"), malay)
				.split("\n")
				.map((line) => line.trim().split(/\s+/))
				.filter(([source]) => source && !source.startsWith("#"));
		const first = shipped(false).find(
			([source]) => source === "/" || source === "/*",
		);
		expect(first).toEqual(["/", "/salary", "302"]);
		expect(rootRules(hostRedirects(root("public/_redirects"), true))).toEqual(
			[],
		);
		// Never kept, so / can become a page with no stale redirect left in caches.
		expect(withoutMalayRules(root("public/_headers"))).toMatch(
			/^\/\n {2}Cache-Control: no-cache$/m,
		);
	});

	it("is on for a build with MALAY_PAGES=on, and for every build once launched", () => {
		expect(buildHasMalay({ MALAY_PAGES: "on" })).toBe(true);
		expect(buildHasMalay({}, true)).toBe(true);
		expect(buildHasMalay({ MALAY_PAGES: "on" }, true)).toBe(true);
	});

	it("throws on any other MALAY_PAGES, rather than guess", () => {
		for (const value of ["off", "ON", "On", "1", "true", "yes", " on", "on "])
			expect(() => buildHasMalay({ MALAY_PAGES: value }), value).toThrow(
				`MALAY_PAGES is "${value}"`,
			);
	});

	it("leaves the ms/ route folder out of a build that's off, and the showcase out of every build", () => {
		const ignored = (malay: boolean, name: string) =>
			new RegExp(ignoredRouteFolders(malay)).test(name);
		expect(ignored(false, "ms")).toBe(true);
		expect(ignored(true, "ms")).toBe(false);
		for (const malay of [true, false]) {
			expect(ignored(malay, "showcase")).toBe(true);
			// Only those folders: not a page's own file, nor a name that starts the same.
			for (const name of [
				"salary.tsx",
				"ms.tsx",
				"msx",
				"mss",
				"xms",
				"showcases",
				"__root.tsx",
			])
				expect(ignored(malay, name), `${malay} ${name}`).toBe(false);
		}
	});

	it("drops exactly the Malay block from a host file, markers included", () => {
		const text = `a\n${MALAY_BLOCK.start}\n/ms /ms/salary 302\n${MALAY_BLOCK.end}\nb\n`;
		expect(withoutMalayRules(text)).toBe("a\nb\n");
		// Indented markers count, as a hand edit might leave them.
		expect(
			withoutMalayRules(
				`a\n  ${MALAY_BLOCK.start}\nx\n${MALAY_BLOCK.end}  \nb`,
			),
		).toBe("a\nb");
	});

	it("throws on a host file without exactly one Malay block in order", () => {
		const { start, end } = MALAY_BLOCK;
		for (const text of [
			"a\nb\n",
			`${start}\nx\n`,
			`x\n${end}\n`,
			`${end}\nx\n${start}\n`,
			`${start}\n${end}\n${start}\n${end}\n`,
			`${start}\n${start}\n${end}\n`,
		])
			expect(() => withoutMalayRules(text), text).toThrow(
				`expected one block, "${start}" then "${end}"`,
			);
	});

	it("finds the Malay rules in the real host files, and nothing Malay outside them", () => {
		for (const file of HOST_FILES) {
			const text = root(`public/${file}`);
			expect(hasMalayRule(text), file).toBe(true);
			const without = withoutMalayRules(text);
			expect(hasMalayRule(without), file).toBe(false);
			// Every other line is kept, in order.
			const kept = text.split("\n");
			const start = kept.findIndex((l) => l.trim() === MALAY_BLOCK.start);
			const end = kept.findIndex((l) => l.trim() === MALAY_BLOCK.end);
			expect(without.split("\n"), file).toEqual([
				...kept.slice(0, start),
				...kept.slice(end + 1),
			]);
		}
		// The rules the ticket asks for: /ms and /ms/ to /ms/salary, one /ms/* headers rule.
		// The prefilled links' /go/ rules too (#186): the Malay pair inside the Malay block.
		expect(redirectSources(root("public/_redirects"))).toEqual([
			"/go/salary",
			"/go/map",
			"/go/commitments",
			"/go/what-you-own",
			"/",
			"/ms",
			"/ms/",
			"/go/ms/salary",
			"/go/ms/map",
			"/go/ms/commitments",
			"/go/ms/what-you-own",
		]);
		expect(root("public/_redirects")).toMatch(/^\/ms \/ms\/salary 302$/m);
		expect(root("public/_redirects")).toMatch(/^\/ms\/ \/ms\/salary 302$/m);
		expect(root("public/_headers").match(/^\/ms\S*$/gm)).toEqual(["/ms/*"]);
	});

	it("reads a rule for /ms as source or destination, and not a comment or a longer name", () => {
		for (const line of [
			"/ms /ms/salary 302",
			"/ms/ /x",
			"/ms/*",
			"/old /ms/salary",
			"  /ms",
			// Every shape a rule can take (#108 QC: CR108-2, SEC108-1): a splat with no slash, an
			// absolute destination, a query, a placeholder, and a header value naming /ms.
			"/ms*",
			"/ms* /x 302",
			"/old https://petawang.my/ms/salary 301",
			"/x https://example.com/ms 301",
			"/old /ms?x 302",
			"/ms:lang /x 302",
			"  Link: </ms/salary>; rel=preload",
			"  Content-Location: /ms/salary",
			"/MS/* /x",
		])
			expect(hasMalayRule(line), line).toBe(true);
		for (const line of [
			"# /ms /ms/salary",
			"/msx /y",
			"/x /msx",
			"/ms-old /x",
			"/x /ms-old",
			"/salary",
			"/x/ms /y",
			"/x https://ms.example.com/salary 301",
			"  # /ms/*",
			"# Link: </ms/salary>",
		])
			expect(hasMalayRule(line), line).toBe(false);
	});

	it("lists every Malay address in the sitemap only when on", () => {
		const on = sitemapXml(builtPages(true));
		const off = sitemapXml(builtPages(false));
		for (const page of PAGES.filter((p) => p.path)) {
			expect(on).toContain(`<loc>${ORIGIN}/ms${page.path}</loc>`);
			expect(off).toContain(`<loc>${ORIGIN}${page.path}</loc>`);
		}
		expect(off).not.toContain("/ms");
		expect(off).toBe(sitemapXml(PAGES));
	});
});

describe("the development server's page (devPage)", () => {
	it("is in ms-MY under /ms and en-MY elsewhere, with the site's name as its title", () => {
		for (const url of ["/ms", "/ms/", "/ms/salary", "/ms/nope", "/ms?x=1"]) {
			const html = devPage(TEMPLATE, url);
			expect(html, url).toContain('<html lang="ms-MY">');
			expect(count(html, /<title>Petawang<\/title>/), url).toBe(1);
		}
		for (const url of [
			"/",
			"/salary",
			"/msx",
			"/Ms/salary",
			"/xx/salary",
			"/about",
		]) {
			const html = devPage(TEMPLATE, url);
			expect(html, url).toContain('<html lang="en-MY">');
			expect(count(html, /<title>Petawang<\/title>/), url).toBe(1);
		}
	});
});

describe("the page at / (#109, #82 R2)", () => {
	/**
	 * Runs `/home.js` as a browser would, in a context of its own with only `location` and
	 * `localStorage`: the address it replaces the page with, or every one if it did more than once.
	 * `storage` is what `localStorage` gives: a saved value, or a getter that throws (blocked).
	 */
	const runHome = (
		storage: { saved: string | null } | "blocked" | "no getItem",
		address: { search?: string; hash?: string } = {},
	) => {
		const replaced: string[] = [];
		const context = {
			location: {
				search: address.search ?? "",
				hash: address.hash ?? "",
				replace: (url: string) => replaced.push(url),
			},
		};
		Object.defineProperty(context, "localStorage", {
			get() {
				if (storage === "blocked")
					throw new Error("SecurityError: storage is blocked");
				if (storage === "no getItem") return {};
				return {
					getItem: (key: string) =>
						key === LANGUAGE_KEY ? storage.saved : null,
				};
			},
		});
		runInNewContext(homeScript(), context);
		return replaced;
	};

	it.each([
		["nothing saved", null, "/salary"],
		["English", "en", "/salary"],
		["Malay", "ms", "/ms/salary"],
		["a junk value", "bahasa", "/salary"],
		["another case", "MS", "/salary"],
		["a locale code", "ms-MY", "/salary"],
		["an empty value", "", "/salary"],
		["another site", "//evil.example", "/salary"],
	])("with %s saved, replaces / with %s", (_, saved, to) => {
		expect(runHome({ saved })).toEqual([to]);
		// The same as the function it's written from.
		expect(homeAddress(() => saved)).toBe(to);
	});

	it.each([
		["a query", { search: "?x=1" }, "?x=1"],
		["a fragment", { hash: "#top" }, "#top"],
		["both", { search: "?a=1&b=2", hash: "#top" }, "?a=1&b=2#top"],
		["neither", {}, ""],
	])(
		"keeps %s, as the 302 without the Malay pages keeps the query",
		(_, address, kept) => {
			expect(runHome({ saved: "ms" }, address)).toEqual([`/ms/salary${kept}`]);
			expect(runHome({ saved: null }, address)).toEqual([`/salary${kept}`]);
			expect(runHome("blocked", address)).toEqual([`/salary${kept}`]);
		},
	);

	it("sends a person to English when storage is blocked or broken", () => {
		expect(runHome("blocked")).toEqual(["/salary"]);
		expect(runHome("no getItem")).toEqual(["/salary"]);
	});

	it("reads the switch's key, and makes no global", () => {
		expect(homeScript()).toContain(`localStorage.getItem("${LANGUAGE_KEY}")`);
		const context = {
			location: { search: "", hash: "", replace: () => {} },
			localStorage: { getItem: () => null },
		};
		runInNewContext(homeScript(), context);
		expect(Object.keys(context)).toEqual(["location", "localStorage"]);
	});

	it("is a page in English whose only scripts are same-origin files, home.js before the stylesheet", () => {
		const html = homePage(TEMPLATE);
		expect(html.startsWith('<!doctype html>\n<html lang="en-MY">')).toBe(true);
		const scripts = [
			...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script[^>]*>/gi),
		];
		// No inline script: the policy's script-src 'self' runs only files (public/_headers).
		expect(scripts.map((m) => m[0])).toEqual([
			'<script src="/preferences.js"></script>',
			'<script src="/home.js"></script>',
		]);
		// Not the app: nothing to load before the script sends a person on.
		expect(html).not.toContain('type="module"');
		expect(html).not.toContain('id="app"');
		expect(html.indexOf("/home.js")).toBeLessThan(
			html.indexOf('rel="stylesheet"'),
		);
		expect(html).toContain(
			'<link rel="stylesheet" crossorigin href="/assets/index-abc.css">',
		);
		expect(html).toContain("<title>Petawang</title>");
		expect(() =>
			homePage(TEMPLATE.replace(/<link rel="stylesheet"[^>]*>/, "")),
		).toThrow("no stylesheet");
	});

	it("shows a plain link to each language's Salary page without scripts, from the site's words", () => {
		const html = homePage(TEMPLATE);
		const links = [...html.matchAll(/<a ([^>]*)>([^<]*)<\/a>/g)].map(
			([, attrs, text]) => ({
				href: attrs.match(/href="([^"]*)"/)?.[1],
				lang: attrs.match(/ lang="([^"]*)"/)?.[1],
				hreflang: attrs.match(/hreflang="([^"]*)"/)?.[1],
				text,
			}),
		);
		expect(links).toEqual([
			{
				href: "/salary",
				lang: undefined,
				hreflang: undefined,
				text: HOME.link,
			},
			{
				href: "/ms/salary",
				lang: "ms",
				hreflang: "ms",
				text: LANGUAGE_NAMES.ms.name,
			},
		]);
		expect(HOME.link).toBe(NOT_FOUND.link);
		expect(LANGUAGE_NAMES.ms.name).toBe("Bahasa Melayu");
	});

	it("keeps / in the real _redirects only for a build without the Malay pages", () => {
		const text = readFileSync(
			join(import.meta.dirname, "..", "public/_redirects"),
			"utf8",
		);
		// The English-only block holds exactly / to /salary.
		const lines = text.split("\n");
		const start = lines.indexOf(ENGLISH_ONLY_BLOCK.start);
		const end = lines.indexOf(ENGLISH_ONLY_BLOCK.end);
		expect(redirectSources(lines.slice(start + 1, end).join("\n"))).toEqual([
			"/",
		]);
		expect(lines.slice(start + 1, end)).toContain("/ /salary 302");
		expect(redirectSources(hostRedirects(text, false))).toEqual([
			"/go/salary",
			"/go/map",
			"/go/commitments",
			"/go/what-you-own",
			"/",
		]);
		expect(redirectSources(hostRedirects(text, true))).toEqual([
			"/go/salary",
			"/go/map",
			"/go/commitments",
			"/go/what-you-own",
			"/ms",
			"/ms/",
			"/go/ms/salary",
			"/go/ms/map",
			"/go/ms/commitments",
			"/go/ms/what-you-own",
		]);
		expect(withoutEnglishOnlyRules(text)).toBe(
			withoutBlock(text, ENGLISH_ONLY_BLOCK),
		);
		// No Malay rule in the English-only block, so dropping the Malay block leaves none.
		expect(hasMalayRule(hostRedirects(text, false))).toBe(false);
	});

	it("throws on a _redirects without exactly one English-only block", () => {
		const { start, end } = ENGLISH_ONLY_BLOCK;
		for (const text of [
			"/ /salary 302\n",
			`${start}\n/ /salary 302\n`,
			`${start}\n${end}\n${start}\n${end}\n`,
		])
			expect(() => hostRedirects(text, true), text).toThrow(
				`expected one block, "${start}" then "${end}"`,
			);
	});

	it("tells the app whether this build has the Malay pages", () => {
		expect(malayDefine(true)).toEqual({ __MALAY_PAGES__: "true" });
		expect(malayDefine(false)).toEqual({ __MALAY_PAGES__: "false" });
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
	});

	it("refuse a page id that would take the Malay default's name", async () => {
		await expect(
			writeCards(dir, [{ ...malayTwins()[0], id: "ms-default" }]),
		).rejects.toThrow("can't name a card: ms-default");
	});
});
