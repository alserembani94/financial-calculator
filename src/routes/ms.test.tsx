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
import { pageTitle } from "#/seo/titles";
import { MS_MARK } from "#/site/test/mark-words";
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

/** The Malay words themselves, unmarked, for the names a Malay page's controls have. */
const siteMs =
	await vi.importActual<typeof import("#/site/wording.ms")>(
		"#/site/wording.ms",
	);
const salaryMs = await vi.importActual<typeof import("#/salary/wording.ms")>(
	"#/salary/wording.ms",
);

const ROUTES_DIR = import.meta.dirname;
const TREE = readFileSync(join(ROUTES_DIR, "../routeTree.gen.ts"), "utf8");

/**
 * English routes whose Malay twin comes in a later ticket, each with that ticket. There was no
 * such list before #165: the article route is the first page to land in English first. Remove its
 * line when the twin lands, and the twin is required like any other (a test below fails while a
 * listed route has its twin).
 */
const TWIN_PENDING: Record<string, string> = {
	"/articles/$slug":
		"#166: the Malay article route and the first Malay article",
};

/**
 * What's wrong with a route tree's Malay twins: an English page (any address but `/`, the
 * showcase, /ms itself and `TWIN_PENDING`) with no `/ms` twin, a Malay page with no English
 * original, or no /ms home. `paths` is the tree's `fullPaths`; the default is the committed tree's.
 */
function twinProblems(paths: readonly string[] = routePaths(TREE)) {
	const isMalay = (p: string) => /^\/ms(?:\/|$)/.test(p);
	const english = paths.filter(
		(p) =>
			p !== "/" &&
			!isMalay(p) &&
			!/^\/showcase(?:\/|$)/.test(p) &&
			!Object.hasOwn(TWIN_PENDING, p),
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

/** Each English page's address, from the committed tree, but those whose twin is pending. */
const ENGLISH = routePaths(TREE).filter(
	(p) =>
		p !== "/" &&
		!/^\/(?:ms|showcase)(?:\/|$)/.test(p) &&
		!Object.hasOwn(TWIN_PENDING, p),
);

describe("every English page has a Malay twin (#108)", () => {
	it("in the committed route tree", () => {
		expect(ENGLISH).toEqual([
			"/about",
			"/eis",
			"/epf",
			"/map",
			"/pcb",
			"/salary",
			"/socso",
		]);
		expect(twinProblems()).toEqual([]);
	});

	it("but a route listed as pending, which exists and has no twin yet", () => {
		for (const path of Object.keys(TWIN_PENDING)) {
			expect(routePaths(TREE)).toContain(path);
			expect(routePaths(TREE)).not.toContain(`/ms${path}`);
		}
		// A pending route is the only one left out.
		expect(twinProblems(["/", "/ms", "/ms/", "/articles/$slug"])).toEqual([]);
		expect(twinProblems(["/", "/ms", "/ms/", "/articles/$x"])).toEqual([
			"/articles/$x has no Malay twin at /ms/articles/$x",
		]);
	});

	it("as one thin file per page in src/routes/ms/", () => {
		expect(pageFiles(join(ROUTES_DIR, "ms"))).toEqual(pageFiles(ROUTES_DIR));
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
	it.each(
		ENGLISH,
	)("/ms%s is the same screen as the English page, in the Malay layout, with every link under /ms", async (path) => {
		const ms = await visit(`/ms${path}`);
		expect(ms.router.state.location.pathname).toBe(`/ms${path}`);
		expect(routeId(ms.router)).toBe(`/ms${path}`);
		const malayHeading = h1();
		expect(malayHeading.startsWith(MS_MARK)).toBe(true);
		// The site's own words too: the header's display button.
		expect(
			screen.getByRole("button", {
				name: `${MS_MARK}${siteMs.DISPLAY.button}`,
			}),
		).toBeInTheDocument();
		// The tab's title, for an address the lookup knows: the Malay page's own (#113).
		expect(document.title).toBe(pageTitle(path.slice(1) as "salary", "ms"));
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
		expect(routeId(en.router)).toBe(path);
		expect(h1()).not.toBe("");
		expect(h1().startsWith(MS_MARK)).toBe(false);
		expect(
			screen.getByRole("button", { name: "Change display" }),
		).toBeInTheDocument();
		for (const href of siteLinks(en.container))
			expect(href).not.toMatch(/^\/ms(?:\/|$)/);
		expect(languageLinks(en.container)).toEqual([["ms", `/ms${path}`]]);
		en.unmount();
	});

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

	it.each([
		"/ms",
		"/ms/",
	])("%s lands on /ms/salary before anything renders", async (path) => {
		const { router } = await visit(path);
		expect(router.state.location.pathname).toBe("/ms/salary");
		expect(routeId(router)).toBe("/ms/salary");
		expect(h1()).toBe(`${MS_MARK}${salaryMs.SCREEN.heading}`);
	});

	it.each([
		"/ms/nope",
		"/ms/salary/more",
		"/ms/Salary",
		"/ms/ms/salary",
	])("%s shows the Malay not-found page", async (path) => {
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
	});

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
