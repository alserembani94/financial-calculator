// The Simulator in a real browser (#317), in English and Malay: reached from the Tools card on
// laptop and from the Menu drawer's Tools tile on a phone; layout B, the settings beside the result
// from laptop width and above it on a phone; a retirement age typed, kept after a reload, and one
// not above the age giving its message and no projection; and the chart's labels readable at 320px,
// at 100% and 200% text: EPF's benchmark labels apart, inside the plot and the card, at 12px or more.
// axe and the 44px targets are a11y.spec.ts's; 200% text at 314px and 320px is stress.spec.ts's.
// #318 adds what's in it, at the end: an include box unticked and kept after a reload, what-ifs that
// change the total and are never written to storage (gone after a reload), "Edit on What you own"
// opening that entry's form, and the amount to compare with marked on the chart, its label apart
// from EPF's benchmark labels at 320px, and named at the top when far above the projection. The
// settings stay in view on laptops, at 900px and 1080px tall, scrolling inside themselves when
// they're taller than the window (QA318-1); the chart's axis labels and every label beside the plot
// stay apart and inside the chart at 320px with 200% text (QA318-9). #322 adds a retirement age
// before 55, past 75 and over 100, and an amount to compare with not reached, at the end.

import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { measureMap } from "./map";
import { forbidOffsite, setTextSize, sideways } from "./page";
import { ready } from "./settle";
import { chartTextProblems, SIMULATOR_KEY, seedSimulator } from "./simulator";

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
		tryOther: (name: string) => `Try other numbers here: ${name}`,
		extra: "Extra a month",
		rate: "Rate a year",
		reset: "Go back to What you own's figures",
		compare: "Amount to compare with (optional)",
		yourAmount: "Your amount",
		yourAmountAbove: "Your amount, above the chart",
		reached:
			/^Amount to compare: RM\s300,000\.00 Reached at \d+ in the middle scenario\.$/,
		edit: (name: string) => `Edit on What you own: ${name}`,
		bankForm: /Bank account/,
		bankValue: "RM 8,000.00",
		at: (age: number) => `At ${age}, in today's money`,
		chart: (age: number) => `Projection to ${age}`,
		notAbove:
			"Your retirement age has to be above your age. Change it to see a projection.",
		retireError: "Enter a whole number of years, from 1 to 100.",
		before55:
			/^EPF keeps growing by dividends only: about RM\s.+ at 55 and RM\s.+ at 60, when it can be taken out\.$/,
		above75:
			"EPF contributions stop at 75; after that it grows by dividends only.",
		notReached:
			/^Amount to compare: RM\s100,000,000\.00 Not reached by 60 in the middle scenario\.$/,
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
		include: (name: string) => `Sertakan ${name}`,
		bank: "Akaun bank",
		tryOther: (name: string) => `Cuba angka lain di sini: ${name}`,
		extra: "Tambahan sebulan",
		rate: "Kadar setahun",
		reset: "Kembali kepada angka Harta anda",
		compare: "Jumlah untuk dibandingkan (pilihan)",
		yourAmount: "Jumlah anda",
		yourAmountAbove: "Jumlah anda, di atas carta",
		reached:
			/^Jumlah untuk dibandingkan: RM\s300,000\.00 Dicapai pada umur \d+ dalam senario pertengahan\.$/,
		edit: (name: string) => `Ubah di Harta anda: ${name}`,
		bankForm: /Akaun bank/,
		bankValue: "RM 8,000.00",
		at: (age: number) => `Pada umur ${age}, dalam nilai wang hari ini`,
		chart: (age: number) => `Unjuran hingga umur ${age}`,
		notAbove:
			"Umur persaraan mesti lebih tinggi daripada umur anda. Ubah umur persaraan untuk melihat unjuran.",
		retireError: "Sila masukkan umur sebagai nombor bulat, dari 1 hingga 100.",
		before55:
			/^KWSP terus bertambah melalui dividen sahaja: kira-kira RM\s.+ pada umur 55 dan RM\s.+ pada umur 60, apabila simpanan itu boleh dikeluarkan\.$/,
		above75:
			"Caruman KWSP berhenti pada umur 75; selepas itu simpanan hanya bertambah melalui dividen.",
		notReached:
			/^Jumlah untuk dibandingkan: RM\s100,000,000\.00 Belum dicapai pada umur 60 dalam senario pertengahan\.$/,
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
/** Everything kept on the device, both storages, as text (CR318-12). */
const everything = (page: Page) =>
	page.evaluate(() =>
		JSON.stringify([
			Object.entries(localStorage).sort(),
			Object.entries(sessionStorage).sort(),
		]),
	);
/**
 * Leaves a field by Tab, through the page's keyboard, which waits for the page to settle first
 * (settle.ts): a locator's own press doesn't.
 */
async function leave(page: Page, field: Locator) {
	await field.focus();
	await page.keyboard.press("Tab");
}
/** Scrolls the window to `y` and waits until it has stopped there, two frames running (QA318-1). */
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
				// Its card stops moving before the click (settle.ts).
				await ready(page);
				await page
					.getByRole("menu", { name: W.tools })
					.getByRole("menuitem", { name: W.card })
					.click();
			} else {
				await page
					.getByRole("banner")
					.getByRole("button", { name: W.menu, exact: true })
					.click();
				await ready(page);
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
			// Nothing version 2 added: version 1, which a #317 build still writes (CR318-8).
			expect(await kept(page)).toEqual({ version: 1, retire: 55 });
			await page.reload();
			await expect(field).toHaveValue("55");
			await expect(page.getByRole("region", { name: W.at(55) })).toBeVisible();
			// Not above the age (30): kept once the field is left (CR317-11); the message, and no
			// figure or chart.
			await field.fill("30");
			await leave(page, field);
			await expect(page.getByText(W.notAbove)).toBeVisible();
			await expect(page.getByRole("region", { name: W.at(30) })).toHaveCount(0);
			await expect(page.locator('[data-chart="projection"]')).toHaveCount(0);
			expect(await sideways(page)).toBe(0);
			expect(offsite).toEqual([]);
		});

for (const lang of LANGS)
	test(`${WORDS[lang].path}: from laptop width, the settings on the left and the result beside them, level, and in view as the page scrolls; on a phone, the settings first`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		await fixClock(page);
		await seedSimulator(page);
		await page.emulateMedia({ reducedMotion: "reduce" });
		// 900px and 1080px tall (QA318-1): the settings stick (#284, 6), and when they're taller than
		// the window with 2rem above and below, they scroll inside themselves, and take focus then.
		// At 700px they always are, so the scrolling is always checked; at 900px it depends on the
		// language.
		for (const height of [700, 900, 1080])
			for (const width of [1160, 1440]) {
				const at = `${width}x${height}`;
				await page.setViewportSize({ width, height });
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
				console.log("SCROLLS", at, box.scrolls);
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
			// The axis's first and last labels never drawn over each other ("Kini, 30" and "Bersara
			// pada umur 60"), and no label runs past the chart into the card's padding ("RM 650
			// ribu"), measured line by line (QA318-9).
			expect(await page.evaluate(chartTextProblems)).toEqual([]);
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
		const before = await everything(page);
		const row = list.locator('[data-part="2"]');
		await row.getByRole("button", { name: W.tryOther(W.bank) }).click();
		await row.getByRole("textbox", { name: W.extra }).fill("1000");
		await row.getByRole("textbox", { name: W.rate }).fill("6");
		await leave(page, row.getByRole("textbox", { name: W.rate }));
		await expect(total).not.toHaveAttribute("data-sen", asOwn ?? "");
		// "Go back" heads What's in it, where the what-ifs are typed (QA318-1).
		await expect(list.getByRole("button", { name: W.reset })).toBeVisible();
		expect(await everything(page)).toBe(before);
		await list.getByRole("button", { name: W.reset }).click();
		await expect(total).toHaveAttribute("data-sen", asOwn ?? "");
		await expect(
			page.getByRole("heading", { level: 2, name: W.parts }),
		).toBeFocused();
		// Tried again, then a reload: gone.
		await row.getByRole("button", { name: W.tryOther(W.bank) }).click();
		await row.getByRole("textbox", { name: W.extra }).fill("1000");
		await leave(page, row.getByRole("textbox", { name: W.extra }));
		await expect(total).not.toHaveAttribute("data-sen", asOwn ?? "");
		await page.reload();
		await expect(total).toHaveAttribute("data-sen", asOwn ?? "");
		await expect(page.getByRole("button", { name: W.reset })).toHaveCount(0);

		// Edit on What you own: that entry's form, the bank account's, open with its value (CR318-10).
		await list.getByRole("link", { name: W.edit(W.bank) }).click();
		await expect(page).toHaveURL(
			new RegExp(`${W.path.replace("simulator", "what-you-own")}$`),
		);
		const form = page.getByRole("dialog", { name: W.bankForm });
		await expect(form).toBeVisible();
		await expect
			.poll(() =>
				form
					.getByRole("textbox")
					.evaluateAll((els) =>
						els.map((el) => (el as HTMLInputElement).value.replace(/\s/g, " ")),
					),
			)
			.toContain(W.bankValue);
		// Closed, focus goes to that entry's Edit there (CR318-3).
		await page.keyboard.press("Escape");
		await expect(form).toHaveCount(0);
		await expect(page.locator("#own-2-edit")).toBeFocused();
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
		await leave(page, field);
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
		expect(await page.evaluate(chartTextProblems)).toEqual([]);
	});

// The most it can be, RM 100,000,000.00 (CR318-9), at 320px with 200% text: far above the
// projection, it's named at the top of the chart with no line, so the projection keeps its height.
for (const lang of LANGS)
	test(`${WORDS[lang].path}: the most amount to compare with at 320px with 200% text: named at the top, and the chart readable (#318)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		await fixClock(page);
		await seedSimulator(page, {
			settings: { compare: 10_000_000_000 },
		});
		await page.emulateMedia({ reducedMotion: "reduce" });
		await setTextSize(page, 200);
		await page.setViewportSize({ width: 320, height: 900 });
		await page.goto(W.path);
		const card = page.getByRole("region", { name: W.chart(60) });
		await card.waitFor();
		await page.evaluate(() => document.fonts.ready);
		await page.waitForFunction(() =>
			document.getAnimations().every((a) => a.playState !== "running"),
		);
		await expect(card.locator("[data-compare-line]")).toHaveCount(0);
		await expect(card.locator("[data-compare-label]")).toHaveText(
			W.yourAmountAbove,
		);
		// The band keeps its height: its top is in the plot's upper half.
		const { band, plot } = await card.evaluate((el) => {
			const image = el.querySelector(
				'[data-chart="projection"] [role="img"]',
			) as Element;
			return {
				band: (image.querySelector('[data-line="high"]') as Element)
					.getBoundingClientRect()
					.toJSON(),
				plot: image.getBoundingClientRect().toJSON(),
			};
		});
		expect(band.top).toBeLessThan(plot.top + plot.height / 2);
		const m = await page.evaluate(measureMap);
		expect(m.tierLabels).toBe(4);
		expect(m.overlapping).toEqual([]);
		expect(m.pastCard).toEqual([]);
		expect(m.sideways).toBe(0);
		expect(await page.evaluate(chartTextProblems)).toEqual([]);
	});

// The retirement age's cases (#322): before 55, EPF's line on growing by dividends to 55 and 60;
// past 75, the line on contributions stopping; over 100, the field's error with the last good age
// kept; and an amount to compare with far above the projection, not reached.
for (const lang of LANGS)
	test(`${WORDS[lang].path}: a retirement age before 55, past 75 and over 100, and an amount not reached (#322)`, async ({
		page,
	}) => {
		const W = WORDS[lang];
		await fixClock(page);
		await seedSimulator(page, { settings: { compare: 10_000_000_000 } });
		await page.setViewportSize({ width: 1280, height: 900 });
		await page.goto(W.path);
		const line = (name: string) => page.locator(`[data-line="${name}"]`);
		/** A line's text as read: word joiners out, spaces as one. */
		const said = (name: string) =>
			line(name).evaluate((el) =>
				(el.textContent ?? "").replaceAll("\u2060", "").replace(/\s+/g, " "),
			);
		await expect(page.getByRole("region", { name: W.at(60) })).toBeVisible();
		// Far above the projection: not reached by the retirement age.
		await expect
			.poll(async () =>
				(await line("compare").innerText()).replace(/\s+/g, " "),
			)
			.toMatch(W.notReached);
		await expect(line("compare")).not.toHaveAttribute("data-reached");

		const field = page.getByRole("textbox", { name: W.retire });
		await field.fill("50");
		await leave(page, field);
		await expect(page.getByRole("region", { name: W.at(50) })).toBeVisible();
		await expect(line("before-55")).toBeVisible();
		expect(await said("before-55")).toMatch(W.before55);
		await expect(line("above-75")).toHaveCount(0);
		expect((await kept(page)).retire).toBe(50);

		await field.fill("80");
		await leave(page, field);
		await expect(page.getByRole("region", { name: W.at(80) })).toBeVisible();
		await expect(line("above-75")).toHaveText(W.above75);
		await expect(line("before-55")).toHaveCount(0);
		expect((await kept(page)).retire).toBe(80);

		// Over 100: the error, and the last good age still kept and shown.
		await field.fill("101");
		await leave(page, field);
		await expect(page.getByText(W.retireError)).toBeVisible();
		await expect(field).toHaveAttribute("aria-invalid", "true");
		expect((await kept(page)).retire).toBe(80);
		await page.reload();
		await expect(field).toHaveValue("80");
		await expect(page.getByRole("region", { name: W.at(80) })).toBeVisible();
		expect(await sideways(page)).toBe(0);
	});

/** #438's words at the cap (drafts): said once under the chart and across the table's row. */
const CAP = {
	en: { beyond: "More than RM 1,000,000,000,000", low: "Low" },
	ms: { beyond: "Lebih daripada RM 1,000,000,000,000", low: "Rendah" },
} as const;

// At the cap, low, middle and high read alike: the readout under the chart and the table's row
// say "More than RM 1,000,000,000,000" once, never the same figure three times (PM438-1, QA438-2).
for (const lang of LANGS)
	for (const width of [390, 1280] as const)
		test(`${WORDS[lang].path} at ${width}px: at RM 1 trillion, the readout and the table say "more than" it once (#438)`, async ({
			page,
		}) => {
			const W = WORDS[lang];
			const C = CAP[lang];
			await fixClock(page);
			// PRS at the most an entry takes, at 50% a year (a market item keeps rates up to 50%,
			// #444): past the cap in every scenario.
			await seedSimulator(page, {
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
			});
			await page.setViewportSize({ width, height: 900 });
			await page.goto(W.path);
			const card = page.getByRole("region", { name: W.chart(60) });
			await expect(card).toBeVisible();
			await expect(
				card.locator('[data-slot="reading"][data-figure="beyond"]'),
			).toHaveText(C.beyond);
			await expect(
				card.locator('[data-slot="reading"][data-figure="low"]'),
			).toHaveCount(0);
			// The table's row at 60, in whichever form shows at this width.
			const across = card.locator('[data-figure="60-across"]:visible');
			await expect(across).toHaveCount(1);
			await expect(across).toHaveText(C.beyond);
			await expect(card.locator('[data-figure="60-low"]')).toHaveCount(0);
			// Now, as typed: three figures.
			await expect(card.locator('[data-figure="30-low"]:visible')).toHaveCount(
				1,
			);
			expect(await sideways(page)).toBe(0);
			expect(await page.evaluate(chartTextProblems)).toEqual([]);
		});
