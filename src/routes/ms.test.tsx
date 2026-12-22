// The Malay pages' addresses (#105, #108): every English page has a twin under /ms, each twin is
// the same screen in the Malay layout, and its links stay under /ms. Malay wording modules
// held the English text until #110 to #112, so they're all marked here (`markWords`): a Malay
// page's words read "‹ms›…", which shows they came through the Malay layout's language.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getRouter } from "#/router";
import { salaryStorageKey } from "#/salary/storage";
import { malayTwins } from "#/seo/pages";
import { articleTitle, pageTitle } from "#/seo/titles";
import { MS_MARK } from "#/site/test/mark-words";
import { loadArticles } from "../../articles";
import { routePaths } from "../../seo-shells";

vi.mock("#/devtools", () => ({ default: () => null }));
vi.mock("#/site/wording.ms", async (actual) =>
	(await import("#/site/test/mark-words")).markWords(await actual()),
);
vi.mock("#/salary/wording.ms", async (actual) =>
	(await import("#/site/test/mark-words")).markWords(await actual()),
);
vi.mock("#/education/wording.ms", async (actual) =>
	(await import("#/site/test/mark-words")).markWords(await actual()),
);
vi.mock("#/map/wording.ms", async (actual) =>
	(await import("#/site/test/mark-words")).markWords(await actual()),
);
vi.mock("#/about/wording.ms", async (actual) =>
	(await import("#/site/test/mark-words")).markWords(await actual()),
);
vi.mock("#/commitments/wording.ms", async (actual) =>
	(await import("#/site/test/mark-words")).markWords(await actual()),
);
vi.mock("#/guides/wording.ms", async (actual) =>
	(await import("#/site/test/mark-words")).markWords(await actual()),
);
vi.mock("#/tax/wording.ms", async (actual) =>
	(await import("#/site/test/mark-words")).markWords(await actual()),
);
vi.mock("#/what-you-own/wording.ms", async (actual) =>
	(await import("#/site/test/mark-words")).markWords(await actual()),
);
vi.mock("#/simulator/wording.ms", async (actual) =>
	(await import("#/site/test/mark-words")).markWords(await actual()),
);

/** The Malay words themselves, unmarked, for the names a Malay page's controls have. */
const siteMs =
	await vi.importActual<typeof import("#/site/wording.ms")>(
		"#/site/wording.ms",
	);
const salaryMs = await vi.importActual<typeof import("#/salary/wording.ms")>(
	"#/salary/wording.ms",
);

/** The Malay part of the one article so far: its page's h1 is its own title, not a wording module's. */
const articleMs = loadArticles().articles[0].text.ms as { title: string };
/** The Malay h1s of the pages whose words aren't marked: the articles' (#166). */
const MALAY_HEADINGS: Record<string, string> = {
	"/articles": "Artikel",
	"/articles/belanjawan-2027": articleMs.title,
};

const ROUTES_DIR = import.meta.dirname;
const TREE = readFileSync(join(ROUTES_DIR, "../routeTree.gen.ts"), "utf8");

/**
 * What's wrong with a route tree's Malay twins: an English page (any address but `/`, the
 * showcase and /ms itself) with no `/ms` twin, a Malay page with no English original, or no /ms
 * home. `paths` is the tree's `fullPaths`; the default is the committed tree's. Every page has its
 * twin from the start: the one exception, the article route before its Malay twin (#165), went
 * with #166.
 */
function twinProblems(paths: readonly string[] = routePaths(TREE)) {
	const isMalay = (p: string) => /^\/ms(?:\/|$)/.test(p);
	const english = paths.filter(
		(p) => p !== "/" && !isMalay(p) && !/^\/showcase(?:\/|$)/.test(p),
	);
	const malay = paths.filter((p) => isMalay(p) && p !== "/ms" && p !== "/ms/");
	return [
		...english
			.filter((p) => !paths.includes(`/ms${p}`))
			.map((p) => `${p} has no Malay twin at /ms${p}`),
		...malay
			.filter((p) => !paths.includes(p.slice(3)))
			.map((p) => `${p} has no English page at ${p.slice(3)}`),
		...(paths.includes("/ms/") ? [] : ["/ms has no index route"]),
	];
}

/** The page files in a routes folder: every `.tsx` but the root, the index and the tests. */
const pageFiles = (dir: string) =>
	readdirSync(dir, { withFileTypes: true })
		.filter(
			(f) =>
				f.isFile() &&
				f.name.endsWith(".tsx") &&
				!f.name.includes(".test.") &&
				!["__root.tsx", "index.tsx", "route.tsx"].includes(f.name),
		)
		.map((f) => f.name)
		.sort();

/** Each English page's route, from the committed tree. */
const ENGLISH = routePaths(TREE).filter(
	(p) => p !== "/" && !/^\/(?:ms|showcase)(?:\/|$)/.test(p),
);

/**
 * A route's address to visit: an index route's without its trailing slash (`/articles/`), and a
 * route with a parameter at its one real page so far (`/articles/$slug`, #166).
 */
const ADDRESSES: Record<string, string> = {
	"/articles/": "/articles",
	"/articles/$slug": "/articles/belanjawan-2027",
};
const PAGES_TO_VISIT = ENGLISH.map((route) => ADDRESSES[route] ?? route);
/** The route id a visit to an English address matches: the route it came from. */
const routeOf = (address: string) =>
	ENGLISH[PAGES_TO_VISIT.indexOf(address)] ?? address;

/** A Malay page's tab title, from the registry, or an article's own from its Malay part. */
const malayTitle = (address: string) =>
	address === "/articles/belanjawan-2027"
		? articleTitle(articleMs.title)
		: pageTitle(address.slice(1) as "salary", "ms");

describe("every English page has a Malay twin (#108)", () => {
	it("in the committed route tree", () => {
		expect(ENGLISH).toEqual([
			"/about",
			"/ccris",
			"/check-a-firm",
			"/commitments",
			"/eis",
			"/epf",
			"/interest",
			"/map",
			"/pcb",
			"/reliefs",
			"/salary",
			"/savings-and-investments",
			"/simulator",
			"/socso",
			"/tax-relief",
			"/what-you-own",
			"/articles/$slug",
			"/articles/",
		]);
		expect(twinProblems()).toEqual([]);
	});

	it("for the article pages and the list too, with no route left out (#166)", () => {
		expect(twinProblems(["/", "/ms", "/ms/", "/articles/$slug"])).toEqual([
			"/articles/$slug has no Malay twin at /ms/articles/$slug",
		]);
		expect(twinProblems(["/", "/ms", "/ms/", "/articles/"])).toEqual([
			"/articles/ has no Malay twin at /ms/articles/",
		]);
		expect(
			twinProblems([
				"/",
				"/ms",
				"/ms/",
				"/articles/",
				"/articles/$slug",
				"/ms/articles/",
				"/ms/articles/$slug",
			]),
		).toEqual([]);
	});

	it("as one thin file per page in src/routes/ms/", () => {
		expect(pageFiles(join(ROUTES_DIR, "ms"))).toEqual(pageFiles(ROUTES_DIR));
		// And in its folders: the list and the article (#166).
		expect(readdirSync(join(ROUTES_DIR, "ms", "articles")).sort()).toEqual(
			readdirSync(join(ROUTES_DIR, "articles")).sort(),
		);
	});

	it("fails for a page with no twin, a twin with no page, or no /ms home", () => {
		const twins = ["/ms", "/ms/", "/ms/salary"];
		expect(twinProblems(["/", "/salary", ...twins])).toEqual([]);
		expect(twinProblems(["/", "/salary", "/help", ...twins])).toEqual([
			"/help has no Malay twin at /ms/help",
		]);
		expect(twinProblems(["/", "/salary", ...twins, "/ms/help"])).toEqual([
			"/ms/help has no English page at /help",
		]);
		expect(twinProblems(["/", "/salary", "/ms", "/ms/salary"])).toEqual([
			"/ms has no index route",
		]);
		// The showcase is a development tool, not a page.
		expect(
			twinProblems(["/", "/salary", "/showcase", "/showcase/", ...twins]),
		).toEqual([]);
	});
});

/** The whole app at an address, as a visit to it would load it. */
async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	// The root sets the title in an effect, after the render.
	await act(async () => {});
	return { router, ...view };
}
const routeId = (router: ReturnType<typeof getRouter>) =>
	router.state.matches.at(-1)?.routeId;
const h1 = () => screen.getByRole("heading", { level: 1 }).textContent ?? "";

/**
 * The page's links to this site in its own language: every link but the language switch's, the
 * one link with `hreflang`, which goes to the other language by design (#109). Only `href`s that
 * start with one `/`.
 */
const siteLinks = (container: HTMLElement) =>
	[...container.querySelectorAll("a[href]:not([hreflang])")]
		.map((a) => a.getAttribute("href") ?? "")
		.filter((href) => href.startsWith("/") && !href.startsWith("//"));
/** Each link to another language, as its `hreflang` and address: the language switch's. */
const languageLinks = (container: HTMLElement) =>
	[...container.querySelectorAll("a[hreflang]")].map((a) => [
		a.getAttribute("hreflang"),
		a.getAttribute("href"),
	]);
/** Files, not pages: they stay English and have no /ms address (#105). */
const FILES = ["/rules.json", "/llms.txt"];

describe("a Malay page", () => {
	it.each(PAGES_TO_VISIT)(
		"/ms%s is the same screen as the English page, in the Malay layout, with every link under /ms",
		async (path) => {
			const ms = await visit(`/ms${path}`);
			expect(ms.router.state.location.pathname).toBe(`/ms${path}`);
			expect(routeId(ms.router)).toBe(`/ms${routeOf(path)}`);
			const malayHeading = h1();
			// The articles' words aren't marked: an article's sentences hold its links as elements, which
			// marking would change (#166). Their h1s are the Malay ones instead.
			if (path in MALAY_HEADINGS)
				expect(malayHeading).toBe(MALAY_HEADINGS[path]);
			else expect(malayHeading.startsWith(MS_MARK)).toBe(true);
			// The site's own words too: the header's display button.
			expect(
				screen.getByRole("button", {
					name: `${MS_MARK}${siteMs.DISPLAY.button}`,
				}),
			).toBeInTheDocument();
			// The tab's title, for an address the lookup knows: the Malay page's own (#113).
			expect(document.title).toBe(malayTitle(path));
			if (path !== "/articles/belanjawan-2027")
				expect(document.title).toBe(
					malayTwins().find((p) => p.path === `/ms${path}`)?.title,
				);
			const msLinks = siteLinks(ms.container);
			// The header's wordmark and the footer at least.
			expect(msLinks.length).toBeGreaterThanOrEqual(2);
			for (const href of msLinks.filter((h) => !FILES.includes(h)))
				expect(href).toMatch(/^\/ms(?:\/|$)/);
			// One link leaves the language: the switch, to this page in English.
			expect(languageLinks(ms.container)).toEqual([["en", path]]);
			ms.unmount();

			const en = await visit(path);
			expect(routeId(en.router)).toBe(routeOf(path));
			expect(h1()).not.toBe("");
			expect(h1().startsWith(MS_MARK)).toBe(false);
			expect(
				screen.getByRole("button", { name: "Change display" }),
			).toBeInTheDocument();
			for (const href of siteLinks(en.container))
				expect(href).not.toMatch(/^\/ms(?:\/|$)/);
			expect(languageLinks(en.container)).toEqual([["ms", `/ms${path}`]]);
			en.unmount();
		},
	);

	describe("with saved details, so the Salary page shows a breakdown", () => {
		afterEach(() => localStorage.clear());

		// The empty pages above don't show the breakdown's links: See Your map shows only with
		// figures (#108 QC, QA108-1).
		it("/ms/salary links See Your map, and every other link, under /ms", async () => {
			localStorage.setItem(
				salaryStorageKey,
				JSON.stringify({
					salary: 500000,
					age: 30,
					status: "single",
					children: 0,
					skbbk: true,
					zakat: false,
					wifeDeduction: false,
					savedOn: "2026-12-01",
				}),
			);
			const ms = await visit("/ms/salary");
			expect(
				await screen.findByRole("link", {
					name: `${MS_MARK}${salaryMs.SALARY_CARD.link}`,
				}),
			).toHaveAttribute("href", "/ms/map");
			for (const href of siteLinks(ms.container).filter(
				(h) => !FILES.includes(h),
			))
				expect(href).toMatch(/^\/ms(?:\/|$)/);
			ms.unmount();

			await visit("/salary");
			expect(
				await screen.findByRole("link", { name: "See Your map" }),
			).toHaveAttribute("href", "/map");
		});
	});

	it.each(["/ms", "/ms/"])(
		"%s lands on /ms/salary before anything renders",
		async (path) => {
			const { router } = await visit(path);
			expect(router.state.location.pathname).toBe("/ms/salary");
			expect(routeId(router)).toBe("/ms/salary");
			expect(h1()).toBe(`${MS_MARK}${salaryMs.SCREEN.heading}`);
		},
	);

	it.each(["/ms/nope", "/ms/salary/more", "/ms/Salary", "/ms/ms/salary"])(
		"%s shows the Malay not-found page",
		async (path) => {
			const { router } = await visit(path);
			expect(router.state.location.pathname).toBe(path);
			expect(h1()).toBe(`${MS_MARK}${siteMs.NOT_FOUND.heading}`);
			expect(document.title).toBe(pageTitle("not-found", "ms"));
			// Its link to the Salary page stays in Malay.
			expect(
				screen.getByRole("link", {
					name: `${MS_MARK}${siteMs.NOT_FOUND.link}`,
				}),
			).toHaveAttribute("href", "/ms/salary");
		},
	);

	it.each([
		"/Ms/salary",
		"/MS/salary",
		"/xx/salary",
		"/msx/salary",
		"/en/salary",
	])("%s is not a Malay page: the English not-found page", async (path) => {
		await visit(path);
		expect(h1()).toBe("Page not found");
		expect(
			screen.getByRole("link", { name: "Go to the Salary page" }),
		).toHaveAttribute("href", "/salary");
	});
});
