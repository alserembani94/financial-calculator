// Salary in two columns from lg (#417, spec #415 "Wider layout"): the Details on the left, the
// take-home on the right in a column that stays in view while the Details and the cards under
// them scroll, only while it fits the window. Below lg it's one column, as before. Reading and
// keyboard order are Details, take-home, the rest, at every width.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { savedRecord } from "./map";
import { SALARY_KEY, setTextSize } from "./page";
import { SALARY_LABELS } from "./words";

const PATHS = ["/salary", "/ms/salary"] as const;
const labels = (path: string) =>
	path.startsWith("/ms") ? SALARY_LABELS.ms : SALARY_LABELS.en;

/** Opens Salary on a return visit (saved Details), or empty, at a size and text size. */
async function open(
	page: Page,
	path: string,
	{
		width,
		height,
		textSize = 100,
		empty = false,
	}: { width: number; height: number; textSize?: number; empty?: boolean },
) {
	await page.setViewportSize({ width, height });
	await setTextSize(page, textSize);
	if (!empty)
		await page.addInitScript(
			([key, value]) => {
				if (sessionStorage.getItem("seeded")) return;
				sessionStorage.setItem("seeded", "1");
				localStorage.setItem(key, value);
			},
			[SALARY_KEY, savedRecord()],
		);
	await page.goto(path);
	await page.getByRole("contentinfo").waitFor();
	if (!empty)
		await expect(
			page.getByRole("region", { name: labels(path).takeHome }),
		).toBeVisible();
}

const column = (page: Page) => page.locator("[data-column='result']");
const position = (page: Page) =>
	column(page).evaluate((c) => getComputedStyle(c).position);
const top = (page: Page) =>
	column(page).evaluate((c) => c.getBoundingClientRect().top);

/** Scrolls by `y` with the wheel, as a person would, and waits until the page has moved. */
async function scrollBy(page: Page, y: number) {
	const from = await page.evaluate(() => window.scrollY);
	await page.mouse.wheel(0, y);
	await expect
		.poll(() => page.evaluate(() => window.scrollY))
		.toBeGreaterThan(from + y / 2);
}

for (const path of PATHS) {
	test(`${path} at 1440×900: the take-home stays in view while the Details and the cards under them scroll`, async ({
		page,
	}) => {
		await open(page, path, { width: 1440, height: 900 });
		const { salary, takeHome } = labels(path);
		const field = page.getByRole("textbox", { name: salary });
		const result = page.getByRole("region", { name: takeHome });
		// Side by side: the take-home to the right of the Details, its top level with theirs.
		const [f, r] = [await field.boundingBox(), await result.boundingBox()];
		expect(r && f && r.x).toBeGreaterThan((f?.x ?? 0) + (f?.width ?? 0));
		expect(await position(page)).toBe("sticky");

		await scrollBy(page, 1500);
		await expect(field).not.toBeInViewport();
		await expect(result).toBeInViewport({ ratio: 1 });
		// Stuck 2rem from the top.
		expect(await top(page)).toBeCloseTo(32, 0);
		// The cards under the Details are what's in view, all on the left: nothing scrolls under
		// the take-home's column.
		const columnLeft = (await column(page).boundingBox())?.x ?? 0;
		const others = await page.evaluate((name) => {
			const inView = [...document.querySelectorAll("main h2")].filter((h) => {
				const r = h.getBoundingClientRect();
				return (
					r.bottom > 0 && r.top < window.innerHeight && h.textContent !== name
				);
			});
			return inView.map((h) => h.getBoundingClientRect().right);
		}, takeHome);
		expect(others.length).toBeGreaterThan(0);
		for (const right of others) expect(right).toBeLessThan(columnLeft);
	});
}

test("/salary at 1440×900: reading and keyboard order are the Details, the take-home, then the rest", async ({
	page,
}) => {
	await open(page, "/salary", { width: 1440, height: 900 });
	await page.getByRole("textbox", { name: "Monthly salary" }).focus();
	const seen: string[] = [];
	for (let i = 0; i < 40; i++) {
		const place = await page.evaluate(
			() =>
				(document.activeElement?.closest("[data-column]") as HTMLElement | null)
					?.dataset.column ?? "outside",
		);
		if (seen.at(-1) !== place) seen.push(place);
		if (place === "outside" && seen.includes("more")) break;
		await page.keyboard.press("Tab");
	}
	expect(seen.slice(0, 3)).toEqual(["inputs", "result", "more"]);
	// And the markup is in that order, so a screen reader reads it so.
	const order = await page.evaluate(() =>
		[...document.querySelectorAll<HTMLElement>("main [data-column]")].map(
			(c) => c.dataset.column,
		),
	);
	expect(order).toEqual(["inputs", "result", "more"]);
});

test("/salary at 1440×900: the breakdown is still one region in the browser's accessibility tree, holding its content", async ({
	page,
}) => {
	// From lg the section is display: contents, so its two parts are the page's columns. Chromium's
	// own tree, not Playwright's reading of the markup, must still have it as a named region, with
	// the take-home and the cards under the Details inside it (CR417-4).
	await open(page, "/salary", { width: 1440, height: 900 });
	const cdp = await page.context().newCDPSession(page);
	const { nodes } = (await cdp.send("Accessibility.getFullAXTree")) as {
		nodes: {
			nodeId: string;
			childIds?: string[];
			role?: { value: string };
			name?: { value: string };
			ignored: boolean;
		}[];
	};
	const byId = new Map(nodes.map((n) => [n.nodeId, n]));
	/** Every node under `node`, ignored ones walked through, as the tree's own childIds give them. */
	const under = (node: (typeof nodes)[number]): typeof nodes =>
		(node.childIds ?? []).flatMap((id) => {
			const child = byId.get(id);
			return child ? [child, ...under(child)] : [];
		});
	const named = (role: string, name: string) => (n: (typeof nodes)[number]) =>
		!n.ignored && n.role?.value === role && n.name?.value === name;
	const breakdown = nodes.find(named("region", "Your breakdown"));
	expect(breakdown).toBeDefined();
	const inside = under(breakdown as (typeof nodes)[number]);
	expect(inside.some(named("region", "Take-home a month"))).toBe(true);
	expect(inside.some(named("heading", "Where your salary goes"))).toBe(true);
	expect(inside.some(named("region", "Sources"))).toBe(true);
	// And the Details aren't in it.
	expect(inside.some(named("region", "Your details"))).toBe(false);
});

for (const path of PATHS)
	test(`${path} at 1920×480 with 150% text: the take-home is taller than the window can hold with 2rem to spare, so it scrolls with the page`, async ({
		page,
	}) => {
		// 150% text keeps lg (72.5rem is 1740px); the column is about 415px, over 480 − 4rem (96px).
		await open(page, path, { width: 1920, height: 480, textSize: 150 });
		const inputs = await page.locator("[data-column='inputs']").boundingBox();
		const result = await column(page).boundingBox();
		expect(result?.x).toBeGreaterThan((inputs?.x ?? 0) + (inputs?.width ?? 0));
		expect(await position(page)).not.toBe("sticky");
		const before = await top(page);
		await scrollBy(page, 400);
		const after = await top(page);
		// Moved with the page, and each part of it can be brought into view.
		expect(before - after).toBeGreaterThan(200);
		const last = column(page).locator(":scope > *").last();
		await last.scrollIntoViewIfNeeded();
		await expect(last).toBeInViewport();
	});

for (const path of PATHS)
	test(`${path} at 1159px: one column, the Details then the take-home, and nothing of it sticks`, async ({
		page,
	}) => {
		await open(page, path, { width: 1159, height: 900 });
		const { takeHome } = labels(path);
		const details = await page.locator("[data-column='inputs']").boundingBox();
		const result = await page
			.getByRole("region", { name: takeHome })
			.boundingBox();
		expect(result?.y).toBeGreaterThan(
			(details?.y ?? 0) + (details?.height ?? 0),
		);
		expect(await position(page)).not.toBe("sticky");
		expect(
			await page
				.locator("[data-column='inputs']")
				.evaluate((c) => getComputedStyle(c).position),
		).not.toBe("sticky");
	});

test("/salary at 1440×900: a result taller than the inputs opens no gap between the inputs and the rest", async ({
	page,
}) => {
	// Salary's result is shorter than its Details, so the case is built in the page from the
	// columns' own classes, as the production CSS has them (CR417-1: with two auto rows the
	// result's extra height was spread over both, and the rest dropped 188px below the inputs).
	await open(page, "/salary", { width: 1440, height: 900 });
	const gap = await page.evaluate(() => {
		const classOf = (selector: string) =>
			document.querySelector(selector)?.className ?? "";
		const root = document.createElement("div");
		root.className = classOf("main");
		const place = (column: string, height: number) => {
			const el = document.createElement("div");
			el.className = classOf(`[data-column='${column}']`);
			el.style.height = `${height}px`;
			root.append(el);
			return el;
		};
		const inputs = place("inputs", 100);
		place("result", 600);
		const more = place("more", 100);
		document.body.append(root);
		const rowGap = Number.parseFloat(getComputedStyle(root).rowGap);
		const found =
			more.getBoundingClientRect().top - inputs.getBoundingClientRect().bottom;
		root.remove();
		return { found, rowGap };
	});
	expect(gap.rowGap).toBe(24);
	expect(gap.found).toBeCloseTo(gap.rowGap, 0);
});

test("/salary at 1440×450: opening the year in the stuck take-home keeps the focus in view when the column outgrows the window", async ({
	page,
}) => {
	// The picker makes the column too tall to stick, so it goes back to its place in the page,
	// far above the window after a scroll: the focused button is brought back into view (QA417-1).
	await open(page, "/salary", { width: 1440, height: 450 });
	await scrollBy(page, 1200);
	expect(await position(page)).toBe("sticky");
	const year = page.getByRole("button", { name: /change the year/ });
	await year.focus();
	await page.keyboard.press("Enter");
	await expect(column(page)).not.toHaveAttribute("data-sticks");
	await expect(year).toBeFocused();
	await expect(year).toBeInViewport();
	// And the picker it opened, under it (the radio's own input is visually hidden: its label).
	await expect(
		page
			.locator("label")
			.filter({ has: page.getByRole("radio", { name: /2025/ }) }),
	).toBeInViewport();
});

for (const path of PATHS)
	test(`${path} empty at 1920: the "no salary yet" card sticks while it fits, and scrolls with the page in a 480px window`, async ({
		page,
	}) => {
		// The card is about 500px tall in Malay at 100% text: over 480 − 4rem (QA417-2, Q7).
		await open(page, path, { width: 1920, height: 1000, empty: true });
		await expect(column(page)).toHaveAttribute("data-sticks");
		expect(await position(page)).toBe("sticky");
		await page.setViewportSize({ width: 1920, height: 480 });
		await expect(column(page)).not.toHaveAttribute("data-sticks");
		expect(await position(page)).not.toBe("sticky");
	});
