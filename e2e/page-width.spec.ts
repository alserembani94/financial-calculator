// The page's width steps and the reading measure in a real browser (#416, spec #415 "Wider layout
// (whole app)"). From xl (85rem, 1360px) the header, the footer and every page's content are up to
// 80rem wide with their edges lined up; below it the 42rem and 72rem steps are unchanged. Reading
// text keeps to about 68ch at every width the page grows to.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { siteWords } from "./words";

const REM = 16;
const ROUTES = join(import.meta.dirname, "..", "src", "routes");
const ARTICLES = join(import.meta.dirname, "..", "content", "articles");

/**
 * Every page, read from the route files so a new page is checked too: each top-level route but the
 * root layout and `/` (it sends a person on to /salary), the article list and every article, in
 * English and Malay, and the not-found page.
 */
const ENGLISH = [
	...readdirSync(ROUTES)
		.filter((f) => f.endsWith(".tsx") && !f.includes(".test."))
		.map((f) => f.replace(/\.tsx$/, ""))
		.filter((name) => name !== "__root" && name !== "index")
		.map((name) => `/${name}`),
	"/articles",
	...readdirSync(ARTICLES).map((slug) => `/articles/${slug}`),
];
const PAGES = [
	...ENGLISH,
	...ENGLISH.map((path) => `/ms${path}`),
	"/no-such-page",
];

/** The calculator pages with figures in them: a prefilled link fills them (#183). */
const LINK = "gross=5000&age=30&pay=insurance:250&loan=house:1850&epf=67891";
const FILLED = [
	"/salary",
	"/commitments",
	"/tax-relief",
	"/what-you-own",
	"/simulator",
].flatMap((path) => [`${path}#${LINK}`, `/ms${path}#${LINK}`]);

/**
 * Your map's content is still 42rem at every width: #419 makes it the overview, at the page's
 * width. Only its `main` is let off, and only at exactly that width, so this fails once Map's
 * content lines up: then delete it.
 */
const MAP_MAIN = 42 * REM;
const isMap = (path: string) => /^(\/ms)?\/map(#|$)/.test(path);

/** The page's width at a screen width: 42rem, 72rem from lg (72.5rem), 80rem from xl (85rem). */
function pageStep(width: number): number {
	if (width >= 85 * REM) return 80 * REM;
	if (width >= 72.5 * REM) return 72 * REM;
	return 42 * REM;
}

interface Box {
	what: string;
	left: number;
	width: number;
	contentLeft: number;
	contentRight: number;
}

/**
 * Opens a page once its app has drawn, fonts loaded. Every page but /no-such-page must be found:
 * a path that matches no route shows the not-found page, which would pass every check here.
 */
async function open(page: Page, path: string) {
	await page.goto(path);
	const h1 = page.locator("main h1").first();
	await expect(h1).toBeAttached();
	if (path !== "/no-such-page") {
		await expect(h1).not.toHaveText(siteWords(path).NOT_FOUND.heading);
		// An article's prerendered shell has its h1 before the app draws the header and footer.
		await page.getByRole("contentinfo").waitFor();
	}
	await page.evaluate(() => document.fonts.ready);
}

/**
 * The page's centred, width-capped blocks: the header's row, the footer, the content (`main`) and
 * a prefilled link's band. Found by what they do (a max-width, centred with equal margins), not by
 * class names.
 */
function centredBlocks(page: Page): Promise<Box[]> {
	return page.evaluate(() =>
		[...document.body.querySelectorAll<HTMLElement>("*")]
			.filter((el) => {
				const s = getComputedStyle(el);
				return (
					el.checkVisibility() &&
					s.maxWidth !== "none" &&
					s.marginLeft === s.marginRight &&
					Number.parseFloat(s.marginLeft) > 0 &&
					(el.closest("header, footer") !== null ||
						el.matches("main, footer, section[aria-labelledby] > div"))
				);
			})
			.map((el) => {
				const s = getComputedStyle(el);
				const r = el.getBoundingClientRect();
				const where = el.closest("header")
					? "header"
					: el.tagName.toLowerCase();
				return {
					what: where,
					left: r.left,
					width: r.width,
					contentLeft: r.left + Number.parseFloat(s.paddingLeft),
					contentRight: r.right - Number.parseFloat(s.paddingRight),
				};
			}),
	);
}

/**
 * Checks each block is the page's width, centred, and that all share the same content edges.
 * Returns what's wrong, one line each.
 */
async function widthProblems(page: Page, path: string, width: number) {
	const step = Math.min(pageStep(width), width);
	const blocks = await centredBlocks(page);
	const problems: string[] = [];
	const found = new Set(blocks.map((b) => b.what));
	for (const what of ["header", "main"])
		if (!found.has(what)) problems.push(`${path} ${width}px: no ${what} found`);
	// The not-found page has no footer.
	if (!path.startsWith("/no-such-page") && !found.has("footer"))
		problems.push(`${path} ${width}px: no footer found`);
	const edges = new Set<string>();
	let mapAllowanceUsed = false;
	for (const b of blocks) {
		if (isMap(path) && b.what === "main") {
			mapAllowanceUsed = true;
			if (Math.abs(b.width - Math.min(MAP_MAIN, width)) > 0.5)
				problems.push(`${path} ${width}px: Map's main is ${b.width}px`);
			continue;
		}
		if (Math.abs(b.width - step) > 0.5)
			problems.push(
				`${path} ${width}px: ${b.what} is ${b.width}px, not ${step}px`,
			);
		if (Math.abs(b.left - (width - step) / 2) > 0.5)
			problems.push(`${path} ${width}px: ${b.what} isn't centred (${b.left})`);
		edges.add(`${b.contentLeft.toFixed(1)}..${b.contentRight.toFixed(1)}`);
	}
	if (edges.size !== 1)
		problems.push(`${path} ${width}px: content edges differ: ${[...edges]}`);
	if (isMap(path) && !mapAllowanceUsed)
		problems.push(`${path} ${width}px: Map's allowance unused: delete it`);
	return problems;
}

for (const width of [1360, 1440, 1920] as const)
	test(`${width}px: the header, the footer and every page's content are the same width, edges lined up`, async ({
		page,
	}) => {
		test.setTimeout(240_000);
		await page.setViewportSize({ width, height: 900 });
		const problems: string[] = [];
		for (const path of [...PAGES, ...FILLED]) {
			await open(page, path);
			problems.push(...(await widthProblems(page, path, width)));
		}
		expect(problems).toEqual([]);
	});

// No change below xl: the 42rem and 72rem steps, at each side of each step, as before #416.
for (const width of [768, 1159, 1160, 1280, 1359] as const)
	test(`${width}px: the page keeps its ${pageStep(width) / REM}rem step`, async ({
		page,
	}) => {
		test.setTimeout(240_000);
		await page.setViewportSize({ width, height: 900 });
		const problems: string[] = [];
		for (const path of PAGES) {
			await open(page, path);
			problems.push(...(await widthProblems(page, path, width)));
			// The reading measure starts at xl: below it no paragraph has a width of its own (QA416-3).
			for (const capped of await page.evaluate(() =>
				[...document.querySelectorAll("main p")]
					.filter((p) => getComputedStyle(p).maxWidth !== "none")
					.map((p) => p.textContent?.slice(0, 40)),
			))
				problems.push(`${path} ${width}px: paragraph capped: ${capped}`);
		}
		expect(problems).toEqual([]);
	});

/**
 * Paragraphs whose longest line is over 70ch of the body text (the reading measure is 68ch). A line
 * is measured on its words, so a short sentence in a wide box passes, and in the body text's ch, so
 * the same line length counts the same at any text size.
 */
function longLines(page: Page): Promise<string[]> {
	return page.evaluate(() => {
		const probe = document.createElement("span");
		probe.textContent = "0".repeat(100);
		probe.style.font = getComputedStyle(document.body).font;
		probe.style.position = "absolute";
		document.body.append(probe);
		const ch = probe.getBoundingClientRect().width / 100;
		probe.remove();
		const long: string[] = [];
		// Each run of text's lines, grouped by the block it flows in (a p, an li, a cell...).
		const blocks = new Map<Element, Map<number, [number, number]>>();
		const main = document.querySelector("main");
		if (!main) return long;
		const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
		for (let n = texts.nextNode(); n; n = texts.nextNode()) {
			let block = n.parentElement;
			while (block && getComputedStyle(block).display.startsWith("inline"))
				block = block.parentElement;
			// Hidden, or visually hidden (a 1px clip, such as a table's caption).
			if (!block?.checkVisibility() || block.getBoundingClientRect().width <= 1)
				continue;
			const lines = blocks.get(block) ?? new Map<number, [number, number]>();
			blocks.set(block, lines);
			const range = document.createRange();
			range.selectNodeContents(n);
			for (const r of range.getClientRects()) {
				if (r.width === 0) continue;
				const line = Math.round(r.top + r.height / 2);
				const [a, b] = lines.get(line) ?? [r.left, r.right];
				lines.set(line, [Math.min(a, r.left), Math.max(b, r.right)]);
			}
		}
		for (const [block, lines] of blocks) {
			const longest = Math.max(
				0,
				...[...lines.values()].map(([a, b]) => b - a),
			);
			if (longest / ch > 70)
				long.push(
					`${(longest / ch).toFixed(1)}ch: ${block.textContent?.slice(0, 40)}`,
				);
		}
		return long;
	});
}

for (const width of [1440, 1920] as const)
	test(`${width}px: no line of text is over 70ch on any page, with figures or without`, async ({
		page,
	}) => {
		test.setTimeout(240_000);
		await page.setViewportSize({ width, height: 900 });
		const long: string[] = [];
		for (const path of [...PAGES, ...FILLED]) {
			await open(page, path);
			for (const line of await longLines(page)) long.push(`${path}: ${line}`);
		}
		expect(long).toEqual([]);
	});

test("the page list is every page", () => {
	// Guards the list itself: a broken read would make every test above pass on nothing.
	expect(PAGES).toEqual(
		expect.arrayContaining(["/salary", "/ms/map", "/articles/belanjawan-2027"]),
	);
	expect(PAGES.length).toBeGreaterThanOrEqual(37);
	expect(readFileSync(join(ROUTES, "index.tsx"), "utf8")).toContain(
		'redirect({ to: "/salary" })',
	);
});

// With saved details: the Simulator's chart key and EPF benchmarks, and Your map's lines, only show
// once Details are saved, which a prefilled link alone doesn't do (QA416-1).
for (const width of [1440, 1920] as const)
	test(`${width}px: no line of text is over 70ch with saved details`, async ({
		page,
	}) => {
		test.setTimeout(240_000);
		await page.setViewportSize({ width, height: 900 });
		await page.goto(`/salary#${LINK}`);
		await page.getByRole("button", { name: "Save as my details" }).click();
		await expect(
			page.getByText("Saved as your details on this device"),
		).toBeVisible();
		const long: string[] = [];
		for (const path of [
			"/salary",
			"/commitments",
			"/tax-relief",
			"/what-you-own",
			"/simulator",
			"/map",
		].flatMap((p) => [p, `/ms${p}`])) {
			await open(page, path);
			for (const line of await longLines(page)) long.push(`${path}: ${line}`);
		}
		expect(long).toEqual([]);
	});
