// /about in a real browser, under the enforced policy (#39): it loads with no CSP violation and
// nothing sent off the machine, the footer link reaches it from /salary in the app with the tab's
// title following, and the golden-case count is in the page but the fixture isn't in dist/.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PAGES, type PageEntry } from "../src/seo/pages";
import { expect, test } from "./fixtures";
import { forbidOffsite } from "./page";

const entry = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;
const dist = join(import.meta.dirname, "../dist");
const golden = JSON.parse(
	readFileSync(
		join(import.meta.dirname, "../tests/fixtures/golden.json"),
		"utf8",
	),
) as { $comment: string; cases: unknown[] };

test("/about loads under the policy, with every section and the fixture's count", async ({
	page,
}) => {
	const offsite = forbidOffsite(page);
	const res = await page.goto("/about");
	expect(res?.status()).toBe(200);
	await expect(page).toHaveTitle(entry("about").title);
	await expect(page.getByRole("heading", { level: 2 })).toHaveText([
		"What Petawang is",
		"Who's behind it",
		"What it isn't",
		"How the figures are worked out",
		"Your data",
		"Calculator tool",
		"Reusing the rules and the text",
		"Petawang's pages",
	]);
	await expect(page.locator("main")).toContainText(
		`checked against ${new Intl.NumberFormat("en-MY").format(golden.cases.length)} worked cases`,
	);
	// The calculator tool's address is on the page, and "MCP" isn't (#242).
	await expect(
		page.getByRole("region", { name: "Calculator tool" }),
	).toContainText("https://finance.alserembani.com/mcp");
	expect(await page.locator("body").innerText()).not.toMatch(/\bMCP\b/);
	expect(offsite).toEqual([]);
});

test("from the Salary screen's footer to /about and on to an education page, the title follows", async ({
	page,
}) => {
	await page.goto("/salary");
	// Marks this document: an in-app navigation keeps it.
	await page.evaluate(() => {
		(window as unknown as { stayed: boolean }).stayed = true;
	});
	const about = page
		.locator("footer")
		.getByRole("link", { name: "About Petawang and how it works things out" });
	await about.click();
	await expect(page).toHaveURL(/\/about$/);
	await expect(page).toHaveTitle(entry("about").title);
	await expect(about).toHaveAttribute("aria-current", "page");
	await page
		.getByRole("region", { name: "Petawang's pages" })
		.getByRole("link", { name: "Income tax (PCB)" })
		.click();
	await expect(page).toHaveURL(/\/pcb$/);
	await expect(page).toHaveTitle(entry("pcb").title);
	expect(
		await page.evaluate(
			() => (window as unknown as { stayed?: boolean }).stayed,
		),
	).toBe(true);
});

test("the golden fixture isn't shipped: no file in dist/ holds it", () => {
	const marker = golden.$comment;
	const walk = (dir: string): string[] =>
		readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
			d.isDirectory()
				? walk(join(dir, d.name))
				: readFileSync(join(dir, d.name), "latin1").includes(marker)
					? [d.name]
					: [],
		);
	expect(walk(dist)).toEqual([]);
	// The count reaches /about's script as a number, not as the fixture. With the Malay pages
	// (#108), /about and /ms/about each have a route chunk that imports the page's own chunk.
	const routeChunks = readdirSync(join(dist, "assets")).filter((f) =>
		/^about-.*\.js$/.test(f),
	);
	expect(routeChunks).toHaveLength(2);
	const script = [
		...new Set(
			routeChunks.flatMap((f) => [
				f,
				...[
					...readFileSync(join(dist, "assets", f), "utf8").matchAll(
						/from"\.\/([^"]+\.js)"/g,
					),
				].map((m) => m[1]),
			]),
		),
	].filter((f) =>
		new RegExp(`\\b${golden.cases.length}\\b`).test(
			readFileSync(join(dist, "assets", f), "utf8"),
		),
	);
	expect(script).toHaveLength(1);
});
