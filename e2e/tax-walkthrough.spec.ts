// "One year's tax, step by step" on /reliefs and /ms/reliefs (#371) in a real browser: every label
// fits the drawing at the tightest widths, in both languages (#373); a step's blocks move, and don't
// under less motion (#374); the size button moves the bars and the zoom line together (#375); and axe.
// The steps, what's read out, where focus goes and the times are in the unit tests
// (src/guides/TaxWalkthrough.test.tsx).

import type { Page } from "@playwright/test";
import { axeViolations } from "./axe";
import { expect, test } from "./fixtures";
import { setTextSize, sideways, THEME_KEY } from "./page";
import { settle } from "./settle";

/** The words the tests press and read, in each language. */
const PAGES = {
	en: {
		path: "/reliefs",
		section: "One year's tax, step by step",
		back: "Back",
		next: "Next",
		first: "Income for the year",
		last: "Compared with PCB",
		textVersion: "See every step as text",
		zoomed: "Zoomed in size",
		actual: "Actual size",
	},
	ms: {
		path: "/ms/reliefs",
		section: "Cukai setahun, langkah demi langkah",
		back: "Kembali",
		next: "Seterusnya",
		first: "Pendapatan agregat",
		last: "Dibandingkan dengan PCB",
		textVersion: "Lihat setiap langkah sebagai teks",
		zoomed: "Saiz dibesarkan",
		actual: "Saiz sebenar",
	},
} as const;
type Words = (typeof PAGES)[keyof typeof PAGES];
/** Movement is the same in either language, so it's checked once. */
const W = PAGES.en;

/** The walkthrough on the page: its drawing, and the buttons it's stepped with. */
function walk(page: Page, words: Words = W) {
	const section = page.getByRole("region", { name: words.section });
	return {
		section,
		stage: section.getByTestId("walk-stage"),
		next: section.getByRole("button", { name: words.next }),
		back: section.getByRole("button", { name: words.back }),
		size: section.getByRole("button", {
			name: new RegExp(`^(${words.zoomed}|${words.actual})\\.`),
		}),
	};
}
const MOVES = ["top", "left", "width"];
/** Running transitions in the drawing, as "block:property", for blocks whose id starts with `prefix`. */
const running = (page: Page, prefix = "") =>
	page.getByTestId("walk-stage").evaluate(
		(stage, prefix) =>
			stage
				.getAnimations({ subtree: true })
				.filter((a) => a.playState === "running")
				.map((a) => {
					const target = (a.effect as KeyframeEffect).target as HTMLElement;
					return `${target.dataset.block ?? ""}:${(a as CSSTransition).transitionProperty}`;
				})
				.filter((x) => x.startsWith(prefix)),
		prefix,
	);
const moving = (list: string[]) =>
	list.filter((x) => MOVES.includes(x.split(":")[1]));
/** The zoom line's lower end and the PCB bar's end, in percent of the stage's width. */
const ends = (page: Page) =>
	page.getByTestId("walk-stage").evaluate((stage) => {
		const box = stage.getBoundingClientRect();
		const at = (el: Element | null) =>
			(((el?.getBoundingClientRect().right ?? 0) - box.left) / box.width) * 100;
		return {
			line: at(stage.querySelector('[data-testid="walk-zoom-line"]')),
			pcb: at(stage.querySelector('[data-block="pcb-bonus"]')),
		};
	});
const frames = (page: Page, n = 2) =>
	page.evaluate(async (n) => {
		for (let k = 0; k < n; k++) await new Promise(requestAnimationFrame);
	}, n);
/** The labels that leave the drawing or touch another, and the drawing's height, at the step shown. */
const measureStage = (st: HTMLElement) => {
	// CI draws text up to about 4px wider at 200% than this sandbox does
	// (project files issue-104/ci-repro/). So each label counts as 8px wider,
	// added on the side away from its anchor: the left for an end-anchored label,
	// the right for the rest.
	const MARGIN = 8;
	const box = st.getBoundingClientRect();
	const labels = [...st.querySelectorAll<HTMLElement>('[data-block$="-label"]')]
		.filter((e) => {
			const style = getComputedStyle(e);
			return (
				style.display !== "none" &&
				style.visibility !== "hidden" &&
				Number(e.style.opacity) > 0
			);
		})
		.map((e) => {
			const r = e.getBoundingClientRect();
			const end = e.className.includes("-translate-x-full");
			return {
				id: e.dataset.block,
				left: end ? r.left - MARGIN : r.left,
				right: end ? r.right : r.right + MARGIN,
				top: r.top,
				bottom: r.bottom,
			};
		});
	const problems = labels
		.filter((l) => l.left < box.left || l.right > box.right)
		.map((l) => `${l.id} overflows`);
	for (const [i, a] of labels.entries())
		for (const b of labels.slice(i + 1))
			if (
				a.left < b.right &&
				b.left < a.right &&
				a.top < b.bottom &&
				b.top < a.bottom
			)
				problems.push(`${a.id} overlaps ${b.id}`);
	const key = st.parentElement?.querySelector('[data-testid="walk-key"]');
	for (const item of key?.children ?? []) {
		const r = item.getBoundingClientRect();
		if (r.width > 1 && r.right > box.right + 0.5)
			problems.push(`key line overflows: ${item.textContent}`);
	}
	// Either the labels show on the drawing or the key shows under it, never both or neither.
	const keyShown = (key?.getBoundingClientRect().width ?? 0) > 1;
	if (keyShown === labels.length > 0)
		problems.push(
			keyShown ? "key and labels both show" : "neither key nor labels show",
		);
	// From the drawing's top, as pressing a button scrolls the page.
	const heading = st.closest("section")?.querySelector("h3") as HTMLElement;
	return {
		problems,
		height: Math.round(box.height),
		textBelow: heading.getBoundingClientRect().top - box.top,
	};
};

for (const lang of ["en", "ms"] as const)
	test(`${lang}: every label fits at the tightest widths, at both bar sizes, and nothing around the bars moves (#373, #375)`, async ({
		browser,
	}) => {
		// 6 screens × 12 steps × 2 bar sizes.
		test.setTimeout(120_000);
		const W = PAGES[lang];
		// Below 35rem the stage has the key under it, above it the labels on it. So for each text
		// size: the narrowest screen, then just below and just above where it crosses 35rem, where
		// the labels have the least room. Any wider only gives them more.
		for (const [text, widths] of [
			[100, [320, 600, 660]],
			[200, [320, 1280, 1400]],
		] as const)
			for (const width of widths) {
				// Each step's end is what's measured: under less motion it shows at once (#374).
				const context = await browser.newContext({
					viewport: { width, height: 900 },
					reducedMotion: "reduce",
				});
				const page = await context.newPage();
				await page.goto(W.path);
				await setTextSize(page, text);
				await page.evaluate(() => document.fonts.ready);
				const { stage, next, size } = walk(page, W);
				const heights = new Set<number>();
				for (let n = 1; n <= 12; n++) {
					const at = `${width}px, ${text}% text, step ${n}`;
					const first = await stage.evaluate(measureStage);
					expect(first.problems, at).toEqual([]);
					// The other bar size, which the next step then starts at.
					await size.click();
					await expect(stage).toHaveAttribute("data-settled", "true");
					const other = await stage.evaluate(measureStage);
					expect(other.problems, `${at}, the other size`).toEqual([]);
					expect(other.textBelow, `${at}: the text moved`).toBe(
						first.textBelow,
					);
					heights.add(first.height).add(other.height);
					if (n === 12) break;
					await next.click();
					await expect(stage).toHaveAttribute("data-settled", "true");
					await settle(page);
				}
				expect([...heights], `${width}px, ${text}% text`).toHaveLength(1);
				await context.close();
			}
	});

for (const lang of ["en", "ms"] as const)
	test(`${lang}: every step as text fits a 320px phone with 200% text`, async ({
		page,
	}) => {
		const W = PAGES[lang];
		await page.setViewportSize({ width: 320, height: 800 });
		await setTextSize(page, 200);
		await page.goto(W.path);
		const { section } = walk(page, W);
		await section.getByText(W.textVersion).click();
		await expect(
			section.locator("details").getByRole("heading", { level: 3 }),
		).toHaveCount(12);
		await page.evaluate(() => document.fonts.ready);
		expect(await sideways(page)).toBe(0);
	});

// The in-app choice wins over the device (#22): Full moves on a device set to reduce, and Less
// doesn't on one with no preference.
test("Next moves the blocks over --motion-step, with in-app Full on a device set to reduce motion", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto(W.path);
	await page.evaluate(() =>
		document.documentElement.setAttribute("data-motion", "full"),
	);
	const { stage, next } = walk(page);
	await next.click();
	await expect.poll(async () => moving(await running(page))).not.toEqual([]);
	const style = await page.locator('[data-block="donation"]').evaluate((e) => {
		const c = getComputedStyle(e);
		return {
			duration: c.transitionDuration.split(",")[0].trim(),
			properties: c.transitionProperty,
		};
	});
	expect(style.duration).toBe("0.5s");
	expect(style.properties).toContain("left");
	await expect(stage).toHaveAttribute("data-settled", "true");
	await settle(page);
	expect(await running(page)).toEqual([]);
});

for (const [name, device, choice] of [
	["in-app Less", "no-preference", "reduced"],
	["a device set to reduce it", "reduce", null],
] as const)
	test(`under less motion nothing moves, and each step's end shows at once: ${name}`, async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: device });
		await page.goto(W.path);
		if (choice)
			await page.evaluate(
				(choice) =>
					document.documentElement.setAttribute("data-motion", choice),
				choice,
			);
		const { stage, next, size } = walk(page);
		for (let n = 1; n < 3; n++) {
			await next.click();
			await expect(stage).toHaveAttribute("data-settled", "true");
		}
		// The bands step has two phases: its end shows at once.
		await next.click();
		await expect(stage).toHaveAttribute("data-phase", "1");
		const seen = new Set<string>();
		for (let k = 0; k < 10; k++)
			for (const x of await running(page)) seen.add(x);
		expect(moving([...seen])).toEqual([]);
		await expect(stage).toHaveAttribute("data-settled", "true");

		// The size button: the bars and the zoom line are at their new size on the next frame.
		const before = await ends(page);
		await size.press("Enter");
		await expect(size).toHaveAccessibleName(new RegExp(`^${W.actual}`));
		await frames(page, 1);
		expect(moving(await running(page))).toEqual([]);
		const after = await ends(page);
		expect(after.pcb).toBeLessThan(before.pcb / 5);
		expect(after.line).toBeCloseTo(after.pcb, 0);
		// Upright at actual size, and still drawn: an svg with no width paints nothing.
		expect(
			await page
				.getByTestId("walk-zoom-line")
				.evaluate((e) => e.getBoundingClientRect().width),
		).toBeGreaterThanOrEqual(1);
	});

test("a press mid-move finishes that step at once, and eleven quick presses by keyboard reach the last step (CSP on)", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto(W.path);
	const { section, stage, next, back } = walk(page, W);
	await next.click();
	await expect(stage).toHaveAttribute("data-settled", "true");
	// The reliefs lift off one after another; pressed again mid-move, they're at their end.
	await next.click();
	await expect
		.poll(async () => moving(await running(page, "relief-")))
		.not.toEqual([]);
	await next.click();
	expect(moving(await running(page, "relief-"))).toEqual([]);
	await expect(stage).toHaveAttribute("data-settled", "true");
	await back.click();
	await back.click();
	await back.click();
	await expect(section.getByRole("heading", { level: 3 })).toHaveText(W.first);
	await next.focus();
	// locator.press, not page.keyboard: the fixtures make page.keyboard wait until the page
	// is still, and these presses must land mid-move.
	for (let n = 1; n < 12; n++) await next.press("Enter");
	await expect(section.getByRole("heading", { level: 3 })).toHaveText(W.last);
	await expect(stage).toHaveAttribute("data-settled", "true");
	await settle(page);
	expect(await running(page)).toEqual([]);
	await expect(
		section.getByRole("button", { name: "Start again" }),
	).toBeFocused();
});

test("nothing moves on a resize after a step has played, and nothing under the stage moves during a step", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto(W.path);
	const { section, stage, next } = walk(page, W);
	await next.click();
	await expect(stage).toHaveAttribute("data-settled", "true");
	await settle(page);
	await page.setViewportSize({ width: 390, height: 900 });
	await page.evaluate(
		() =>
			new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
	);
	expect(moving(await running(page))).toEqual([]);
	// On a phone the key is under the drawing: it changes once, at the press, so the
	// heading below moves at most once during the bands step.
	await next.click();
	await expect(stage).toHaveAttribute("data-settled", "true");
	const heading = section.getByRole("heading", { level: 3 });
	// Sampling starts before the press and stops only once that step has played.
	const tops = heading.evaluate(async (h) => {
		const stage = document.querySelector(
			'[data-testid="walk-stage"]',
		) as HTMLElement;
		const seen: number[] = [];
		let started = false;
		await new Promise<void>((resolve) => {
			const frame = () => {
				seen.push(Math.round(h.getBoundingClientRect().top));
				if (stage.dataset.settled === "false") started = true;
				if (started && stage.dataset.settled === "true") resolve();
				else requestAnimationFrame(frame);
			};
			requestAnimationFrame(frame);
		});
		return [...new Set(seen)];
	});
	await next.click();
	expect(
		(await tops).length,
		"heading positions during the step",
	).toBeLessThanOrEqual(2);
});

test("switches the bars between zoomed in and actual size, the zoom line moving with them", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto(W.path);
	const { stage, size } = walk(page, W);
	const before = await ends(page);
	expect(before.line).toBeCloseTo(before.pcb, 0);
	// Sample both ends on every frame of the move: the line stays on the bar's end.
	const sampled = page.getByTestId("walk-stage").evaluate(
		(stage) =>
			new Promise<{ line: number; pcb: number }[]>((resolve) => {
				const box = stage.getBoundingClientRect();
				const at = (sel: string) =>
					(((stage.querySelector(sel)?.getBoundingClientRect().right ?? 0) -
						box.left) /
						box.width) *
					100;
				const seen: { line: number; pcb: number }[] = [];
				const frame = () => {
					seen.push({
						line: at('[data-testid="walk-zoom-line"]'),
						pcb: at('[data-block="pcb-bonus"]'),
					});
					if (seen.length < 45) requestAnimationFrame(frame);
					else resolve(seen);
				};
				requestAnimationFrame(frame);
			}),
	);
	await size.press("Enter");
	const seen = await sampled;
	const after = await ends(page);
	expect(after.pcb).toBeLessThan(before.pcb / 5);
	// It moved through the places between, not in one jump, and the line kept to the bar.
	expect(
		seen.some((x) => x.pcb < before.pcb - 1 && x.pcb > after.pcb + 1),
	).toBe(true);
	for (const x of seen) expect(Math.abs(x.line - x.pcb)).toBeLessThan(0.5);
	await expect(stage).toHaveAttribute("data-settled", "true");
	expect(after.line).toBeCloseTo(after.pcb, 0);
});

test("a second size press turns the bars back mid-move, and Back stops them and the line together", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await page.goto(W.path);
	const { stage, next, back, size } = walk(page);
	// Both presses in the page: the second lands with the bars more than halfway there.
	const sinceSecond = await size.evaluate(async (button) => {
		const stage = document.querySelector(
			'[data-testid="walk-stage"]',
		) as HTMLElement;
		const until = async (true_: () => boolean) => {
			while (!true_()) await new Promise(requestAnimationFrame);
		};
		const bar = () =>
			stage
				.querySelector('[data-block="pcb-salary"]')
				?.getAnimations()
				.find((a) => (a as CSSTransition).transitionProperty === "width");
		(button as HTMLElement).click();
		await until(() => Number(bar()?.currentTime ?? 0) > 300);
		(button as HTMLElement).click();
		const pressed = performance.now();
		await until(() => stage.dataset.settled === "true");
		return performance.now() - pressed;
	});
	// Its own --motion-step (500ms), not what was left of the first press's.
	expect(sinceSecond).toBeGreaterThan(450);
	await expect(size).toHaveAccessibleName(new RegExp(`^${W.zoomed}`));

	await next.press("Enter");
	await expect(stage).toHaveAttribute("data-settled", "true");
	await size.press("Enter");
	await frames(page);
	expect(moving(await running(page))).toContain("pcb-salary:width");
	await back.press("Enter");
	await frames(page);
	expect(moving(await running(page))).toEqual([]);
	const done = await ends(page);
	expect(done.line).toBeCloseTo(done.pcb, 0);
});

for (const theme of ["light", "dark"] as const)
	test(`axe finds nothing on the first and last steps, nor at 320px with 200% text and every step open as text, ${theme}`, async ({
		browser,
	}) => {
		const context = await browser.newContext({ bypassCSP: true });
		const page = await context.newPage();
		await page.addInitScript(
			([key, value]) => localStorage.setItem(key, value),
			[THEME_KEY, theme],
		);
		await page.goto(W.path);
		const { section, stage, next } = walk(page);
		await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
		expect(await axeViolations(page), "step 1").toEqual([]);
		for (let n = 1; n < 12; n++) await next.click();
		await expect(section.getByRole("heading", { level: 3 })).toHaveText(W.last);
		await expect(stage).toHaveAttribute("data-settled", "true");
		expect(await axeViolations(page), "step 12").toEqual([]);

		await page.setViewportSize({ width: 320, height: 800 });
		await setTextSize(page, 200);
		await section.getByText(W.textVersion).click();
		await expect(
			section.locator("details").getByRole("heading", { level: 3 }),
		).toHaveCount(12);
		expect(await axeViolations(page), "as text").toEqual([]);
		await context.close();
	});
