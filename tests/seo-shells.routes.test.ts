// The addresses the site answers to: robots.txt, sitemap.xml, the check that every route has an
// entry, and the page at / (#109).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import {
	ENGLISH_ONLY_BLOCK,
	malayDefine,
	withoutBlock,
	withoutEnglishOnlyRules,
} from "../launch-switch.ts";
import {
	hasMalayRule,
	homePage,
	homeScript,
	hostRedirects,
	redirectSources,
	robotsTxt,
	routePaths,
	routePattern,
	routeProblems,
	sitemapXml,
} from "../seo-shells.ts";
import { builtPages, ORIGIN, PAGES, type PageEntry } from "../src/seo/pages.ts";
import { homeAddress, LANGUAGE_KEY } from "../src/site/saved-language.ts";
import { HOME, LANGUAGE_NAMES, NOT_FOUND } from "../src/site/wording.ts";
import {
	byId,
	PATHS,
	REDIRECTS,
	routeTree,
	TEMPLATE,
} from "./seo-shells-setup.ts";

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
				// Pay changes (#586), dated the day its text last changed.
				...dated("pay-changes"),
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
			"/pay-changes",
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
