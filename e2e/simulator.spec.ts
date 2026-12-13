// The Simulator in a real browser (#317), in English and Malay: reached from the Tools card on
// laptop and from the Menu drawer's Tools tile on a phone; layout B, the settings beside the result
// from laptop width and above it on a phone; a retirement age typed, kept after a reload, and one
// not above the age giving its message and no projection; and the chart's labels readable at 320px,
// at 100% and 200% text: EPF's benchmark labels apart, inside the plot and the card, at 12px or more.
// axe and the 44px targets are a11y.spec.ts's; 200% text at 314px and 320px is stress.spec.ts's.

import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { measureMap } from "./map";
import { forbidOffsite, setTextSize, sideways } from "./page";
import { SIMULATOR_KEY, seedSimulator } from "./simulator";

const WORDS = {
	en: {
		path: "/simulator",
		from: "/salary",
		title: "Simulator: try a retirement age · Petawang",
		heading: "Simulator",
		tools: "Tools",
		card: "Simulator",
		menu: "Menu",
		settings: "Your settings",
		retire: "Retirement age",
		at: (age: number) => `At ${age}, in today's money`,
		chart: (age: number) => `Projection to ${age}`,
		notAbove:
			"Your retirement age has to be above your age. Change it to see a projection.",
	},
	ms: {
		path: "/ms/simulator",
		from: "/ms/salary",
		title: "Simulator: cuba umur persaraan berbeza · Petawang",
		heading: "Simulator",
		tools: "Alatan",
		card: "Simulator",
		menu: "Menu",
		settings: "Tetapan anda",
		retire: "Umur persaraan",
		at: (age: number) => `Pada umur ${age}, dalam nilai wang hari ini`,
		chart: (age: number) => `Unjuran hingga umur ${age}`,
		notAbove:
			"Umur persaraan mesti lebih tinggi daripada umur anda. Ubah umur persaraan untuk melihat unjuran.",
	},
} as const;
const LANGS = ["en", "ms"] as const;

const fixClock = (page: Page) =>
	page.clock.setFixedTime(new Date("2026-12-10T09:00:00"));
const kept = (page: Page) =>
	page.evaluate(
		(key) => JSON.parse(localStorage.getItem(key) ?? "null"),
		SIMULATOR_KEY,
	);

for (const lang of LANGS)
	for (const width of [390, 1280] as const)
		test(`${WORDS[lang].path} at ${width}px: from Tools, a retirement age typed and kept after a reload`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			const offsite = forbidOffsite(page);
			await fixClock(page);
			await seedSimulator(page);
			await page.setViewportSize({ width, height: 900 });
			await page.goto(W.from);
			await page.getByRole("heading", { level: 1 }).waitFor();
			if (width >= 1160) {
				await page
					.getByRole("banner")
					.getByRole("button", { name: W.tools })
					.click();
				await page
					.getByRole("menu", { name: W.tools })
					.getByRole("menuitem", { name: W.card })
					.click();
			} else {
				await page
					.getByRole("banner")
					.getByRole("button", { name: W.menu, exact: true })
					.click();
				await page
					.getByRole("dialog", { name: W.menu })
					.getByRole("list", { name: W.tools })
					.getByRole("link", { name: new RegExp(`^${W.card}`) })
					.click();
			}
			await expect(page).toHaveURL(new RegExp(`${W.path}$`));
			await expect(page.getByRole("heading", { level: 1 })).toHaveText(
				W.heading,
			);
			await expect(page).toHaveTitle(W.title);
			await expect(page.getByRole("region", { name: W.at(60) })).toBeVisible();
			const field = page.getByRole("textbox", { name: W.retire });
			await field.fill("55");
			await expect(page.getByRole("region", { name: W.at(55) })).toBeVisible();
			expect(await kept(page)).toMatchObject({ version: 1, retire: 55 });
			await page.reload();
			await expect(field).toHaveValue("55");
			await expect(page.getByRole("region", { name: W.at(55) })).toBeVisible();
			// Not above the age (30): kept once the field is left (CR317-11); the message, and no
			// figure or chart.
			await field.fill("30");
			await field.press("Tab");
			await expect(page.getByText(W.notAbove)).toBeVisible();
			await expect(page.getByRole("region", { name: W.at(30) })).toHaveCount(0);
			await expect(page.locator('[data-chart="projection"]')).toHaveCount(0);
			expect(await sideways(page)).toBe(0);
			expect(offsite).toEqual([]);
		});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: from laptop width, the settings on the left and the result beside them, level; on a phone, the settings first`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		await fixClock(page);
		await seedSimulator(page);
		// 1080px tall: the settings card, with the salary increase's note (CR317-2), sticks only
		// while it fits the window with 2rem above and below it (fits-window.ts).
		for (const width of [1160, 1440]) {
			await page.setViewportSize({ width, height: 1080 });
			await page.goto(W.path);
			const settings = await page
				.getByRole("region", { name: W.settings })
				.boundingBox();
			const result = await page
				.getByRole("region", { name: W.at(60) })
				.boundingBox();
			if (!settings || !result) throw new Error("not on the page");
			expect(result.x, `${width}`).toBeGreaterThan(settings.x + settings.width);
			expect(Math.abs(result.y - settings.y), `${width}`).toBeLessThan(2);
			// The settings stay in view while the page scrolls.
			await page.mouse.wheel(0, 600);
			await expect
				.poll(async () =>
					page
						.getByRole("region", { name: W.settings })
						.evaluate((el) => el.getBoundingClientRect().top),
				)
				.toBeGreaterThanOrEqual(0);
			expect(await sideways(page), `${width}`).toBe(0);
			// Back to the top, as the router keeps the scroll for the next width's visit.
			await page.mouse.wheel(0, -2000);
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
	});

// The chart's labels at 320px (#284's polish, spec #306 story 83): EPF's three benchmark labels at
// 60, the 55 mark and the axis, at 100% and 200% text, in both languages. EPF's own line is drawn,
// dotted, with the benchmarks as short marks at 60 beside it (PM317-1). Each benchmark label is
// drawn, apart from the others, in its column beside the plot, so no line or band runs under it
// (QA317-2), within the plot's height, and nothing runs past its card; every label is at least 12px.
for (const lang of LANGS)
	for (const textSize of [100, 200] as const)
		test(`${WORDS[lang].path} at 320px with ${textSize}% text: the chart's labels are readable`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			await fixClock(page);
			await seedSimulator(page);
			await page.emulateMedia({ reducedMotion: "reduce" });
			await setTextSize(page, textSize);
			await page.setViewportSize({ width: 320, height: 900 });
			await page.goto(W.path);
			const card = page.getByRole("region", { name: W.chart(60) });
			await card.waitFor();
			await page.evaluate(() => document.fonts.ready);
			await page.waitForFunction(() =>
				document.getAnimations().every((a) => a.playState !== "running"),
			);
			const m = await page.evaluate(measureMap);
			expect(m.tierLabels).toBe(3);
			expect(m.overlapping).toEqual([]);
			expect(m.pastCard).toEqual([]);
			expect(m.sideways).toBe(0);
			await expect(card.locator('[data-line="also"]')).toHaveCount(1);
			await expect(card.locator("[data-tier-mark]")).toHaveCount(3);
			// Every label's text sits right of the plot (where the lines and band are drawn), and
			// between its top and bottom.
			const clear = await card.evaluate((el) => {
				const plot = (
					el.querySelector('[data-chart="projection"] [role="img"]') as Element
				).getBoundingClientRect();
				const problems: string[] = [];
				for (const label of el.querySelectorAll("[data-tier-label]")) {
					const range = document.createRange();
					range.selectNodeContents(label);
					const text = (label.textContent ?? "").replace(/\s+/g, " ").trim();
					for (const r of [...range.getClientRects()].filter(
						(r) => r.width > 0,
					)) {
						if (r.left < plot.right)
							problems.push(
								`"${text}" starts ${plot.right - r.left}px over the plot`,
							);
						if (r.top < plot.top - 0.5 || r.bottom > plot.bottom + 0.5)
							problems.push(`"${text}" runs above or below the plot`);
					}
				}
				return problems;
			});
			expect(clear).toEqual([]);
			// The axis's first and last labels sit apart: "Bersara pada umur 60" wraps, not over "Kini".
			const [start, end] = await card
				.locator('[data-chart="projection"] [aria-hidden="true"] > span')
				.evaluateAll((els) =>
					els.slice(-2).map((el) => el.getBoundingClientRect().toJSON()),
				);
			expect(end.left).toBeGreaterThanOrEqual(start.right);
			const sizes = await card
				.locator(
					'[data-chart="projection"] [data-tier-label], [data-chart="projection"] [aria-hidden="true"] > span',
				)
				.evaluateAll((els) =>
					els.map((el) => [
						(el.textContent ?? "").trim(),
						Number.parseFloat(getComputedStyle(el).fontSize),
					]),
				);
			expect(sizes.length).toBeGreaterThanOrEqual(5);
			for (const [text, size] of sizes)
				expect(size, String(text)).toBeGreaterThanOrEqual(12);
		});
