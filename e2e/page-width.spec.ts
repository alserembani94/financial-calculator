// The page's width steps and the reading measure in a real browser (#416, spec #415 "Wider layout
// (whole app)"). From xl (85rem, 1360px) the header, the footer and every page's content are up to
// 80rem wide with their edges lined up; below it the 42rem and 72rem steps are unchanged, but for
// Your map's content from md to lg (#419, wideMap). Reading text keeps to about 68ch at every width
// the page grows to.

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
	"/pay-changes",
].flatMap((path) => [`${path}#${LINK}`, `/ms${path}#${LINK}`]);

/** The page's width at a screen width: 42rem, 72rem from lg (72.5rem), 80rem from xl (85rem). */
function pageStep(width: number): number {
	if (width >= 85 * REM) return 80 * REM;
	if (width >= 72.5 * REM) return 72 * REM;
	return 42 * REM;
}

/**
 * Your map's content from md (52.5rem, 840px) to lg: the screen less its gutters, up to 70rem, so
 * its overview gets 3 columns from 840px (#419, the owner's decision on #411's columns). Its header
 * and footer keep the page's step; from lg Your map is the page's width again.
 */
const WIDE = /^(\/ms)?\/map(#|$)/;
function wideMap(path: string, width: number): boolean {
	return WIDE.test(path) && width >= 52.5 * REM && width < 72.5 * REM;
}

/** The content's (main's) width on a page at a screen width. */
function mainStep(path: string, width: number): number {
	return wideMap(path, width)
		? Math.min(70 * REM, width)
		: Math.min(pageStep(width), width);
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
					// Your map's content fills a screen under 70rem from md, so it has no margins.
					(Number.parseFloat(s.marginLeft) > 0 || el.matches("main")) &&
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
	for (const b of blocks) {
		// Your map's wider content (md to lg) is centred on its own step, its edges not lined up.
		const own = b.what === "main" && wideMap(path, width);
		const want = own ? mainStep(path, width) : step;
		if (Math.abs(b.width - want) > 0.5)
			problems.push(
				`${path} ${width}px: ${b.what} is ${b.width}px, not ${want}px`,
			);
		if (Math.abs(b.left - (width - want) / 2) > 0.5)
			problems.push(`${path} ${width}px: ${b.what} isn't centred (${b.left})`);
		if (!own)
			edges.add(`${b.contentLeft.toFixed(1)}..${b.contentRight.toFixed(1)}`);
	}
	if (edges.size !== 1)
		problems.push(`${path} ${width}px: content edges differ: ${[...edges]}`);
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

// No change below xl: the 42rem and 72rem steps, at each side of each step, as before #416, but for
// Your map's content from md to lg (wideMap).
for (const width of [768, 839, 840, 1159, 1160, 1280, 1359] as const)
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
			// Your map's starts at md, where its content gets wider than 42rem (#419), and a block alone
			// in its row keeps to it from lg, where the row is wider than a line should be (#523).
			const ownMeasure = WIDE.test(path) && width >= 52.5 * REM;
			const rows = width >= 72.5 * REM;
			const paragraphs = await page.evaluate(() =>
				[...document.querySelectorAll("main p")].map((p) => ({
					text: p.textContent?.slice(0, 40),
					fullRow: p.closest("[data-span='12']") !== null,
					capped: getComputedStyle(p).maxWidth !== "none",
				})),
			);
			for (const p of paragraphs)
				if (p.capped !== (ownMeasure || (rows && p.fullRow)))
					problems.push(
						`${path} ${width}px: paragraph ${p.capped ? "capped" : "not capped"}: ${p.text}`,
					);
		}
		expect(problems).toEqual([]);
	});

// The exception is used: between md and lg Your map's content is wider than its header (so a
// change that drops page-width-wide fails here, not only in map-overview's column count).
for (const width of [840, 1000, 1159] as const)
	test(`${width}px: Your map's content is wider than the page, its header and footer aren't`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		for (const path of ["/map", "/ms/map"]) {
			await open(page, path);
			const blocks = await centredBlocks(page);
			const main = blocks.find((b) => b.what === "main");
			expect(main?.width, path).toBeCloseTo(mainStep(path, width), 0);
			expect(main?.width ?? 0, path).toBeGreaterThan(42 * REM);
			for (const b of blocks.filter((b) => b.what !== "main"))
				expect(b.width, `${path} ${b.what}`).toBeCloseTo(42 * REM, 0);
		}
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

// Your map's wider content from md to lg keeps its text to the measure too (#419), empty, from a
// link, and with saved details.
for (const width of [840, 1159] as const)
	test(`${width}px: no line of text on Your map is over 70ch`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 900 });
		const long: string[] = [];
		const paths = ["/map", "/ms/map"];
		for (const path of [...paths, ...paths.map((p) => `${p}#${LINK}`)]) {
			await open(page, path);
			for (const line of await longLines(page)) long.push(`${path}: ${line}`);
		}
		await page.goto(`/salary#${LINK}`);
		await page.getByRole("button", { name: "Save as my details" }).click();
		await expect(
			page.getByText("Saved as your details on this device"),
		).toBeVisible();
		for (const path of paths) {
			await open(page, path);
			for (const line of await longLines(page))
				long.push(`${path} saved: ${line}`);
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
			"/pay-changes",
			"/map",
		].flatMap((p) => [p, `/ms${p}`])) {
			await open(page, path);
			// What's folded too: "How it's worked out" is as wide as the page (#524). Each fold clicked
			// leaves the list, so it's always the first that's next.
			const folds = page.locator(
				"main :is(h2, h3) > button[aria-expanded=false], [data-parts] button[aria-expanded=false]",
			);
			for (let left = await folds.count(); left > 0; left--)
				await folds.first().click();
			await expect(folds).toHaveCount(0);
			for (const line of await longLines(page)) long.push(`${path}: ${line}`);
		}
		expect(long).toEqual([]);
	});
