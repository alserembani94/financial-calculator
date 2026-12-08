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
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { faviconSvg, ICON_FILES, manifest } from "../icons.ts";
import {
	buildHasMalay,
	ignoredRouteFolders,
	MALAY_BLOCK,
	MALAY_LAUNCHED,
	withoutMalayRules,
} from "../launch-switch.ts";
import {
	type CardImage,
	checkNoMalay,
	devPage,
	escapeHtml,
	HOST_FILES,
	hasMalayRule,
	headTags,
	jsonLdText,
	redirectSources,
	robotsTxt,
	routePaths,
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
	ORIGIN,
	PAGES,
	type PageEntry,
} from "../src/seo/pages.ts";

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

	it("lists the real registry's indexable pages, Your map, the education and About pages with their lastmod, in the 0.9 namespace", () => {
		const dated = (name: string) => [
			"  <url>",
			`    <loc>${ORIGIN}/${name}</loc>`,
			`    <lastmod>${byId(name).dateModified}</lastmod>`,
			"  </url>",
		];
		expect(byId("epf").dateModified).toBe("2026-12-06");
		expect(byId("map").dateModified).toBe("2026-12-07");
		expect(sitemapXml(PAGES)).toBe(
			[
				'<?xml version="1.0" encoding="UTF-8"?>',
				'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
				"  <url>",
				`    <loc>${ORIGIN}/salary</loc>`,
				"  </url>",
				// Your map (#88), dated the day its data last changed (#68).
				...dated("map"),
				...dated("epf"),
				...dated("socso"),
				...dated("eis"),
				...dated("pcb"),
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
		// With the launch switch on: every page and its Malay twin.
		expect(
			routeProblems(routes, builtPages(true), redirectSources(redirects)),
		).toEqual([]);
		// Off, as a production build before launch: no ms/ routes, entries or redirects.
		expect(
			routeProblems(
				routes.filter((path) => !/^\/ms(?:\/|$)/.test(path)),
				builtPages(false),
				redirectSources(withoutMalayRules(redirects)),
			),
		).toEqual([]);
		// And each half alone fails: the check reaches the Malay routes.
		expect(
			routeProblems(routes, builtPages(false), redirectSources(redirects)),
		).toContain(
			"the route /ms/salary has no registry entry, so a visit to it is a 404",
		);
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
			"/map",
			"/epf",
			"/socso",
			"/eis",
			"/pcb",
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
	});
	afterEach(() => rmSync(dir, { recursive: true }));

	/** Runs the plugin's hooks in Vite's order, as Vite calls them: generateBundle, then writeBundle. */
	const write = async (bundle: object, pages = PAGES, out?: string) => {
		const plugin = seoShells(sources, pages);
		await (plugin.generateBundle as Hook)({ dir: out }, bundle);
		await (plugin.writeBundle as Hook)({ dir: out }, bundle);
	};
	/** What a build leaves in the output folder, apart from Vite's index.html. */
	const written = () =>
		readdirSync(out()).filter((file) => file !== "index.html");
	const out = () => join(dir, "dist");

	it("writes each page's shell with its own card, robots.txt and the sitemap, and removes Vite's index.html", async () => {
		await write(built, PAGES, out());
		// One card per page with its own strings, plus the site default, named by their bytes.
		const cards = readdirSync(join(out(), "og")).sort();
		expect(cards).toEqual(
			["about", "default", "eis", "epf", "map", "pcb", "salary", "socso"].map(
				(id) =>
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
			const own = page.id !== "not-found";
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
		expect(existsSync(join(out(), "index.html"))).toBe(false);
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
		// Vite writes index.html again on every build.
		writeFileSync(join(out(), "index.html"), TEMPLATE);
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

		it("on: writes each Malay shell to ms/<slug>.html in ms-MY, ms/404.html, their cards and sitemap lines, and leaves the host files as written", async () => {
			writeFileSync(
				sources.routeTree,
				routeTree("/", ...PATHS, "/ms", "/ms/", ...MALAY_PATHS),
			);
			const pages = builtPages(true);
			await write(built, pages, out());
			for (const slug of [
				"salary",
				"epf",
				"socso",
				"eis",
				"pcb",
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
				MALAY_REDIRECTS,
			);
			expect(readFileSync(join(out(), "_headers"), "utf8")).toBe(HEADERS);
		});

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

		it("checkNoMalay names each way Malay could reach a build that's switched off", () => {
			const write = (file: string, text = "") => {
				mkdirSync(join(out(), file, ".."), { recursive: true });
				writeFileSync(join(out(), file), text);
			};
			write("sitemap.xml", `<loc>${ORIGIN}/salary</loc>`);
			write("_redirects", REDIRECTS);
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
					"a rule for /ms in _redirects",
					() => write("_redirects", "/ms /ms/salary 302\n"),
					() => write("_redirects", REDIRECTS),
				],
				[
					"a rule for /ms in _headers",
					() => write("_headers", "/ms/*\n  Cache-Control: no-cache\n"),
					() => write("_headers", ""),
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

	it("is off until launch, so a production build has no Malay pages", () => {
		// Turned on by #114. When it is, this line changes with it.
		expect(MALAY_LAUNCHED).toBe(false);
		expect(buildHasMalay({})).toBe(false);
		expect(buildHasMalay({ MALAY_PAGES: "" })).toBe(false);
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
				"expected one Malay block",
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
		expect(redirectSources(root("public/_redirects"))).toEqual([
			"/",
			"/ms",
			"/ms/",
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
