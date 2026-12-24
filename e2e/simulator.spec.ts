// The Simulator in a real browser (#317): one journey in each language, on a laptop from the Tools
// panel and on a phone; the settings beside the result from laptop width, in view and scrolling
// inside themselves when they're taller than the window (#318); and the chart readable at 320px in
// both languages. The figures, the lines each age and amount brings, what's kept and what never is
// are in the unit tests (src/simulator). axe and the 44px targets are a11y.spec.ts's; the rest of the
// page at 200% text is stress.spec.ts's.

import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { measureMap } from "./map";
import { fixClock, forbidOffsite, setTextSize, sideways } from "./page";
import { ready } from "./settle";
import { chartTextProblems, SIMULATOR_ITEMS, seedSimulator } from "./simulator";

const WORDS = {
	en: {
		path: "/simulator",
		settings: "Your settings",
		retire: "Retirement age",
		at: (age: number) => `At ${age}, in today's money`,
		chart: "Projection to 60",
		yourAmount: "Your amount",
		yourAmountAbove: "Your amount, above the chart",
		beyond: "More than RM 1,000,000,000,000",
	},
	ms: {
		path: "/ms/simulator",
		settings: "Tetapan anda",
		retire: "Umur persaraan",
		at: (age: number) => `Pada umur ${age}, dalam nilai wang hari ini`,
		chart: "Unjuran hingga umur 60",
		yourAmount: "Jumlah anda",
		yourAmountAbove: "Jumlah anda, di atas carta",
		beyond: "Lebih daripada RM 1,000,000,000,000",
	},
} as const;

/**
 * Leaves a field by Tab, through the page's keyboard, which waits for the page to settle first
 * (settle.ts): a locator's own press doesn't.
 */
async function leave(page: Page, field: Locator) {
	await field.focus();
	await page.keyboard.press("Tab");
}
/** Scrolls the window to `y` and waits until it has stopped there, two frames running (#318). */
async function scrollTo(page: Page, y: number) {
	await page.evaluate((to) => window.scrollTo(0, to), y);
	await page.waitForFunction(
		() =>
			new Promise<boolean>((done) => {
				const at = window.scrollY;
				requestAnimationFrame(() =>
					requestAnimationFrame(() => done(at > 0 && window.scrollY === at)),
				);
			}),
	);
}

test("on a laptop: from Tools, an age and an include box kept after a reload, a what-if, and an entry's form on What you own", async ({
	page,
}) => {
	const W = WORDS.en;
	const offsite = forbidOffsite(page);
	await fixClock(page);
	await seedSimulator(page, {
		items: [
			...SIMULATOR_ITEMS,
			{
				id: 4,
				kind: "unittrust",
				name: "",
				asAt: "2026-12",
				units: "100",
				price: "2",
			},
		],
	});
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto("/salary");
	await page.getByRole("banner").getByRole("button", { name: "Tools" }).click();
	// Its card stops moving before the click (settle.ts).
	await ready(page);
	await page
		.getByRole("menu", { name: "Tools" })
		.getByRole("menuitem", { name: "Simulator" })
		.click();
	await expect(page).toHaveURL(/\/simulator$/);

	const total = page.locator('[data-figure="total"]');
	const field = page.getByRole("textbox", { name: W.retire });
	await field.fill("55");
	await expect(page.getByRole("region", { name: W.at(55) })).toBeVisible();
	const withAll = await total.getAttribute("data-sen");
	const row = page.locator('[data-row="2"]');
	const box = row.getByRole("checkbox", { name: "Include Bank account" });
	// Its box, then its name: both tick it (#527). React Aria's input sits under its drawn box.
	await row.locator("label").first().click();
	await expect(total).not.toHaveAttribute("data-sen", withAll ?? "");
	await page.reload();
	await expect(field).toHaveValue("55");
	await expect(box).not.toBeChecked();
	await row.getByRole("rowheader").getByText("Bank account").click();
	await expect(total).toHaveAttribute("data-sen", withAll ?? "");

	await row
		.getByRole("button", { name: "Try other numbers here: Bank account" })
		.click();
	const extra = row.getByRole("textbox", { name: "Extra a month" });
	await extra.fill("1000");
	await leave(page, extra);
	await expect(total).not.toHaveAttribute("data-sen", withAll ?? "");

	// An entry with no rate links to its own form on What you own, where the rate goes (#527). Closed,
	// focus goes to its Edit there.
	await page
		.getByRole("link", { name: "Edit on What you own: Unit trust" })
		.click();
	await expect(page).toHaveURL(/\/what-you-own$/);
	const form = page.getByRole("dialog", { name: /Unit trust/ });
	await expect(form.getByRole("textbox", { name: /units/i })).toHaveValue(
		"100",
	);
	await page.keyboard.press("Escape");
	await expect(form).toHaveCount(0);
	await expect(page.locator("#own-4-edit")).toBeFocused();
	expect(offsite).toEqual([]);
});

test("in Malay on a phone: an age kept after a reload, and one not above the person's own gives no projection", {
	tag: "@safari",
}, async ({ page }) => {
	const W = WORDS.ms;
	await fixClock(page);
	await seedSimulator(page);
	await page.setViewportSize({ width: 390, height: 900 });
	await page.goto(W.path);
	const field = page.getByRole("textbox", { name: W.retire });
	await field.fill("55");
	await expect(page.getByRole("region", { name: W.at(55) })).toBeVisible();
	await page.reload();
	await expect(field).toHaveValue("55");
	await expect(page.locator('[data-chart="projection"]')).toBeVisible();
	await field.fill("30");
	await leave(page, field);
	await expect(
		page.getByText(
			"Umur persaraan mesti lebih tinggi daripada umur anda. Ubah umur persaraan untuk melihat unjuran.",
		),
	).toBeVisible();
	await expect(page.locator('[data-chart="projection"]')).toHaveCount(0);
	expect(await sideways(page)).toBe(0);
});

test("the settings stay in view beside the result on a laptop, whatever its height, and come first on a phone", {
	tag: "@safari",
}, async ({ page }) => {
	const W = WORDS.en;
	await fixClock(page);
	await seedSimulator(page);
	await page.emulateMedia({ reducedMotion: "reduce" });
	// The settings stick (#284, 6), and when they're taller than
	// the window with 2rem above and below, they scroll inside themselves, and take focus then.
	// At 700px they always are, so the scrolling is always checked.
	for (const height of [700, 900, 1080]) {
		const at = `${height}px tall`;
		await page.setViewportSize({ width: 1160, height });
		await page.goto(W.path);
		const region = page.getByRole("region", { name: W.settings });
		const settings = await region.boundingBox();
		const result = await page
			.getByRole("region", { name: W.at(60) })
			.boundingBox();
		if (!settings || !result) throw new Error("not on the page");
		expect(result.x, at).toBeGreaterThan(settings.x + settings.width);
		expect(Math.abs(result.y - settings.y), at).toBeLessThan(2);
		await expect(region).toHaveAttribute("data-sticks", "");
		// The settings stay in view, whole, while the page scrolls: measured once the
		// scroll has stopped, so the check can't pass by reading before it lands.
		await scrollTo(page, 600);
		const box = await region.evaluate((el) => {
			const r = el.getBoundingClientRect();
			return {
				top: r.top,
				bottom: r.bottom,
				window: window.innerHeight,
				scrolls: el.scrollHeight > el.clientHeight + 1,
				tabIndex: el.getAttribute("tabindex"),
			};
		});
		expect(box.top, at).toBeGreaterThanOrEqual(0);
		expect(box.bottom, at).toBeLessThanOrEqual(box.window);
		if (height === 700) expect(box.scrolls, at).toBe(true);
		if (box.scrolls) {
			// A keyboard reaches it and scrolls it; a field focused in it is in view.
			expect(box.tabIndex, at).toBe("0");
			await region.focus();
			await page.keyboard.press("End");
			await expect
				.poll(() => region.evaluate((el) => el.scrollTop), { message: at })
				.toBeGreaterThan(0);
			const inflation = region.locator('[data-setting="inflation"] input');
			await inflation.focus();
			const [field, card] = await Promise.all([
				inflation.boundingBox(),
				region.boundingBox(),
			]);
			if (!field || !card) throw new Error("not on the page");
			expect(field.y, at).toBeGreaterThanOrEqual(card.y);
			expect(field.y + field.height, at).toBeLessThanOrEqual(
				card.y + card.height,
			);
		}
		expect(await sideways(page), at).toBe(0);
		// Back to the top, as the router keeps the scroll for the next visit.
		await page.evaluate(() => window.scrollTo(0, 0));
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
	}
	await page.setViewportSize({ width: 390, height: 900 });
	await page.goto(W.path);
	const settings = await page
		.getByRole("region", { name: W.settings })
		.boundingBox();
	const result = await page
		.getByRole("region", { name: W.at(60) })
		.boundingBox();
	if (!settings || !result) throw new Error("not on the page");
	expect(result.y).toBeGreaterThan(settings.y + settings.height);
	await expect(
		page.getByRole("region", { name: W.settings }),
	).not.toHaveAttribute("data-sticks");
});

for (const lang of ["en", "ms"] as const)
	test(`${lang}: at 1440×900 the settings have no scroll bar of their own (#526)`, async ({
		page,
	}) => {
		await fixClock(page);
		await seedSimulator(page);
		await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto(WORDS[lang].path);
		const region = page.getByRole("region", { name: WORDS[lang].settings });
		await expect(region).toHaveAttribute("data-sticks", "");
		await page.evaluate(() => document.fonts.ready);
		expect(
			await region.evaluate((el) => el.scrollHeight - el.clientHeight),
		).toBe(0);
		await expect(region).not.toHaveAttribute("data-scrolls");
	});

/** What each chart is drawn from, at the text size it's tightest at. */
const CHARTS = [
	["EPF's benchmarks, at 100% text", 100, {}],
	["EPF's benchmarks, at 200% text", 200, {}],
	["an amount to compare with", 200, { settings: { compare: 30_000_000 } }],
	// RM 100,000,000.00, the most it takes: named at the top, with no line (#318).
	[
		"an amount far above the projection",
		200,
		{ settings: { compare: 10_000_000_000 } },
	],
	// PRS at the most an entry takes, at 50% a year: past RM 1 trillion in every scenario, which the
	// readout and the table say once, not three times (#438).
	[
		"a projection past RM 1 trillion",
		100,
		{
			items: [
				{
					id: 1,
					kind: "prs",
					name: "",
					asAt: "2026-12",
					value: 10_000_000_000,
					ownRate: 5_000,
				},
			],
		},
	],
] as const;

/** The chart's labels that touch its lines, run off its plot, or are under 12px. */
const labelProblems = (card: Locator) =>
	card.evaluate((el) => {
		const plot = (
			el.querySelector('[data-chart="projection"] [role="img"]') as Element
		).getBoundingClientRect();
		const problems: string[] = [];
		const read = (label: Element) =>
			(label.textContent ?? "").replace(/\s+/g, " ").trim();
		// Beside the plot, where the lines and band are drawn, so none runs under it (#317).
		for (const label of el.querySelectorAll("[data-tier-label]")) {
			const range = document.createRange();
			range.selectNodeContents(label);
			for (const r of [...range.getClientRects()].filter((r) => r.width > 0)) {
				if (r.left < plot.right)
					problems.push(`"${read(label)}" starts over the plot`);
				if (r.top < plot.top - 0.5 || r.bottom > plot.bottom + 0.5)
					problems.push(`"${read(label)}" runs above or below the plot`);
			}
		}
		const labels = el.querySelectorAll(
			'[data-chart="projection"] [data-tier-label], [data-chart="projection"] [aria-hidden="true"] > span',
		);
		if (labels.length < 2) problems.push("no labels to measure");
		for (const label of labels) {
			const size = Number.parseFloat(getComputedStyle(label).fontSize);
			if (size < 12) problems.push(`"${read(label)}" is ${size}px`);
		}
		return problems;
	});

for (const lang of ["en", "ms"] as const)
	for (const [name, textSize, saved] of CHARTS)
		test(`${lang}: the chart can be read at 320px: ${name}`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			const { settings, items } = saved as {
				settings?: { compare: number };
				items?: readonly object[];
			};
			await fixClock(page);
			await seedSimulator(page, { settings, items });
			await page.emulateMedia({ reducedMotion: "reduce" });
			await setTextSize(page, textSize);
			await page.setViewportSize({ width: 320, height: 900 });
			await page.goto(W.path);
			const card = page.getByRole("region", { name: W.chart });
			await card.waitFor();
			await ready(page);

			// EPF's three benchmarks, and the person's amount when there's one, each apart from the rest.
			const m = await page.evaluate(measureMap);
			expect(m.tierLabels).toBe(settings ? 4 : 3);
			expect(m.overlapping).toEqual([]);
			expect(m.pastCard).toEqual([]);
			expect(m.sideways).toBe(0);
			expect(await labelProblems(card)).toEqual([]);
			// The axis's two ends apart, and every label inside the chart, line by line (#318).
			expect(await page.evaluate(chartTextProblems)).toEqual([]);

			if (items) {
				await expect(
					card.locator('[data-slot="reading"][data-figure="beyond"]'),
				).toHaveText(W.beyond);
				// The table's row at 60, in the one form that shows at this width.
				await expect(
					page.locator('[data-by-age] [data-figure="60-across"]:visible'),
				).toHaveText(W.beyond);
			}
			if (settings) {
				const above = settings.compare > 30_000_000;
				await expect(card.locator("[data-compare-label]")).toHaveText(
					above ? W.yourAmountAbove : W.yourAmount,
				);
				await expect(card.locator("[data-compare-line]")).toHaveCount(
					above ? 0 : 1,
				);
				// The projection keeps its height: its top is in the plot's upper half.
				const upper = await card.evaluate((el) => {
					const plot = el.querySelector(
						'[data-chart="projection"] [role="img"]',
					) as Element;
					const box = plot.getBoundingClientRect();
					const band = plot.querySelector('[data-line="high"]') as Element;
					return band.getBoundingClientRect().top < box.top + box.height / 2;
				});
				expect(upper).toBe(true);
			}
		});
