// The Simulator in a real browser (#317), in English and Malay: reached from the Tools card on
// laptop and from the Menu drawer's Tools tile on a phone; layout B, the settings beside the result
// from laptop width and above it on a phone; a retirement age typed, kept after a reload, and one
// not above the age giving its message and no projection; and the chart's labels readable at 320px,
// at 100% and 200% text: EPF's benchmark labels apart, inside the plot and the card, at 12px or more.
// axe and the 44px targets are a11y.spec.ts's; 200% text at 314px and 320px is stress.spec.ts's.
// #318 adds what's in it, at the end: an include box unticked and kept after a reload, what-ifs that
// change the total and are never written to storage (gone after a reload), "Edit on What you own"
// opening that entry's form, and the amount to compare with marked on the chart, its label apart
// from EPF's benchmark labels at 320px.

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
		parts: "What's in it",
		include: (name: string) => `Include ${name}`,
		bank: "Bank account",
		tryOther: "Try other numbers here",
		extra: "Extra a month",
		rate: "Rate a year",
		reset: "Go back to What you own's figures",
		compare: "Amount to compare with (optional)",
		yourAmount: "Your amount",
		reached:
			/^Amount to compare: RM\s300,000\.00 Reached at \d+ in the middle scenario\.$/,
		edit: (name: string) => `Edit on What you own: ${name}`,
		ownHeading: "What you own",
		bankForm: "Bank account",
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
		parts: "Kandungannya",
		include: (name: string) => `Masukkan ${name}`,
		bank: "Akaun bank",
		tryOther: "Cuba angka lain di sini",
		extra: "Tambahan sebulan",
		rate: "Kadar setahun",
		reset: "Kembali kepada angka Harta anda",
		compare: "Jumlah untuk dibandingkan (pilihan)",
		yourAmount: "Jumlah anda",
		reached:
			/^Jumlah untuk dibandingkan: RM\s300,000\.00 Dicapai pada umur \d+ dalam senario pertengahan\.$/,
		edit: (name: string) => `Ubah di Harta anda: ${name}`,
		ownHeading: "Harta anda",
		bankForm: "Akaun bank",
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
			expect(await kept(page)).toMatchObject({ version: 2, retire: 55 });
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

// What's in it (#318): an include box unticked leaves the total and is kept after a reload; what-ifs
// change the total and are never written to storage, so a reload brings back What you own's figures;
// "Edit on What you own" opens that entry's form there.
for (const lang of LANGS)
	test(`${WORDS[lang].path}: include boxes kept, what-ifs never saved, and Edit on What you own (#318)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		const offsite = forbidOffsite(page);
		await fixClock(page);
		await seedSimulator(page);
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto(W.path);
		const total = page.locator('[data-figure="total"]');
		await total.waitFor();
		const asOwn = await total.getAttribute("data-sen");
		const list = page.getByRole("region", { name: W.parts });
		const box = list.getByRole("checkbox", { name: W.include(W.bank) });
		// The box's whole row is its target: React Aria's input sits under its drawn box.
		const boxRow = list.locator('[data-part="2"] label');
		await expect(box).toBeChecked();
		await boxRow.click();
		await expect(total).not.toHaveAttribute("data-sen", asOwn ?? "");
		expect(await kept(page)).toEqual({ version: 2, off: [2] });
		await page.reload();
		await expect(box).not.toBeChecked();
		await boxRow.click();
		await expect(total).toHaveAttribute("data-sen", asOwn ?? "");

		// What-ifs: storage as it was, whatever is tried.
		const before = await page.evaluate(() =>
			JSON.stringify([
				Object.entries(localStorage).sort(),
				Object.entries(sessionStorage).sort(),
			]),
		);
		const row = list.locator('[data-part="2"]');
		await row.getByRole("button", { name: W.tryOther }).click();
		await row.getByRole("textbox", { name: W.extra }).fill("1000");
		await row.getByRole("textbox", { name: W.rate }).fill("6");
		await row.getByRole("textbox", { name: W.rate }).press("Tab");
		await expect(total).not.toHaveAttribute("data-sen", asOwn ?? "");
		await expect(page.getByRole("button", { name: W.reset })).toBeVisible();
		const after = await page.evaluate(() =>
			JSON.stringify([
				Object.entries(localStorage).sort(),
				Object.entries(sessionStorage).sort(),
			]),
		);
		expect(after).toBe(before);
		await page.getByRole("button", { name: W.reset }).click();
		await expect(total).toHaveAttribute("data-sen", asOwn ?? "");
		await expect(
			page.getByRole("heading", { level: 2, name: W.parts }),
		).toBeFocused();
		// Tried again, then a reload: gone.
		await row.getByRole("button", { name: W.tryOther }).click();
		await row.getByRole("textbox", { name: W.extra }).fill("1000");
		await row.getByRole("textbox", { name: W.extra }).press("Tab");
		await expect(total).not.toHaveAttribute("data-sen", asOwn ?? "");
		await page.reload();
		await expect(total).toHaveAttribute("data-sen", asOwn ?? "");
		await expect(page.getByRole("button", { name: W.reset })).toHaveCount(0);

		// Edit on What you own: that entry's form, open.
		await list.getByRole("link", { name: W.edit(W.bank) }).click();
		await expect(page).toHaveURL(
			new RegExp(`${W.path.replace("simulator", "what-you-own")}$`),
		);
		await expect(page.getByRole("dialog")).toBeVisible();
		await expect(
			page.getByRole("dialog").getByRole("textbox").first(),
		).toBeVisible();
		expect(await sideways(page)).toBe(0);
		expect(offsite).toEqual([]);
	});

// The amount to compare with (#318): kept, marked on the chart as "Your amount" with the age it's
// reached, and its label apart from EPF's benchmark labels at 320px with 200% text.
for (const lang of LANGS)
	test(`${WORDS[lang].path}: the amount to compare with, marked and readable at 320px (#318)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		await fixClock(page);
		await seedSimulator(page);
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto(W.path);
		const field = page.getByRole("textbox", { name: W.compare });
		await field.fill("300000");
		await field.press("Tab");
		await expect(page.locator('[data-line="compare"]')).toHaveText(W.reached);
		expect(await kept(page)).toEqual({ version: 2, compare: 30_000_000 });
		await setTextSize(page, 200);
		await page.setViewportSize({ width: 320, height: 900 });
		await page.reload();
		const card = page.getByRole("region", { name: W.chart(60) });
		await card.waitFor();
		await page.evaluate(() => document.fonts.ready);
		await page.waitForFunction(() =>
			document.getAnimations().every((a) => a.playState !== "running"),
		);
		await expect(card.locator("[data-compare-line]")).toHaveCount(1);
		await expect(card.locator("[data-compare-label]")).toHaveText(W.yourAmount);
		const m = await page.evaluate(measureMap);
		// EPF's three and "Your amount", each apart from the others.
		expect(m.tierLabels).toBe(4);
		expect(m.overlapping).toEqual([]);
		expect(m.pastCard).toEqual([]);
		expect(m.sideways).toBe(0);
	});
