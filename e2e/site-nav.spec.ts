// SiteNav's NavMenu and the Drawer (#120) in a real browser, before the header uses them (#119's
// build): on the showcase, a development tool kept out of the build (#18), so these tests start
// Vite's dev server, as projection-chart.spec.ts does. They cover what happy-dom can't: focus
// landing in the open menu, Shift+Tab going round the drawer, and the drawer's slide itself.

import { type ChildProcess, spawn } from "node:child_process";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// One server for the file, so its tests share a worker process.
test.describe.configure({ mode: "serial" });
// Clear of E2E_PORT, headers.spec.ts's wrangler (+100) and projection-chart.spec.ts (+200).
const port = Number(process.env.E2E_PORT ?? 4173) + 300;
const showcase = `http://localhost:${port}/showcase`;
let server: ChildProcess | undefined;

test.beforeAll(async () => {
	test.setTimeout(90_000);
	server = spawn(
		join(import.meta.dirname, "../node_modules/.bin/vite"),
		["dev", "--port", String(port), "--strictPort"],
		{ cwd: join(import.meta.dirname, ".."), stdio: ["ignore", "pipe", "pipe"] },
	);
	// Ready means this server said so on this port, not just that something answers there.
	let output = "";
	await new Promise<void>((ready, fail) => {
		const timer = setTimeout(
			() => fail(new Error(`vite dev did not start:\n${output.slice(-2000)}`)),
			80_000,
		);
		const read = (chunk: Buffer) => {
			// biome-ignore lint/suspicious/noControlCharactersInRegex: Vite's colours.
			output += String(chunk).replace(/\x1b\[[\d;]*m/g, "");
			if (output.includes(`localhost:${port}/`)) {
				clearTimeout(timer);
				ready();
			}
		};
		server?.stdout?.on("data", read);
		server?.stderr?.on("data", read);
		server?.on("exit", (code) => {
			clearTimeout(timer);
			fail(new Error(`vite dev exited (${code}):\n${output.slice(-2000)}`));
		});
	});
});
test.afterAll(() => {
	server?.kill();
});

/** Records every element focus lands on, by its name, from now on. */
async function recordFocus(page: Page) {
	await page.evaluate(() => {
		const w = window as unknown as { focusLog: string[] };
		w.focusLog = [];
		document.addEventListener("focusin", (e) => {
			const el = e.target as HTMLElement;
			const role = el.getAttribute("role");
			w.focusLog.push(
				role === "dialog" && el.hasAttribute("data-trigger")
					? "(popover)"
					: role === "menu"
						? "(menu)"
						: (el.getAttribute("aria-label") ??
							el.getAttribute("href") ??
							(el.textContent?.trim() ||
								`<${el.tagName.toLowerCase()} role=${role}>`)),
			);
		});
	});
}
const focusLog = (page: Page) =>
	page.evaluate(() => (window as unknown as { focusLog: string[] }).focusLog);

test("NavMenu: focus goes into the list, arrows and typing move it, Escape returns it", async ({
	page,
}) => {
	await page.goto(showcase);
	const nav = page.getByRole("navigation", { name: "Pages (epf current)" });
	const trigger = nav.getByRole("button", { name: "How deductions work" });
	await trigger.focus();
	await recordFocus(page);
	await page.keyboard.press("Enter");
	const menu = page.getByRole("menu", { name: "How deductions work" });
	await expect(menu).toBeVisible();
	await expect(menu.getByRole("menuitem").first()).toBeFocused();
	await page.keyboard.press("ArrowDown");
	await page.keyboard.press("ArrowDown");
	await page.keyboard.press("ArrowUp");
	await page.keyboard.type("pc");
	await expect(menu.getByRole("menuitem", { name: "PCB" })).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(menu).toBeHidden();
	await expect(trigger).toBeFocused();
	// Before the first subpage, React Aria may focus the trigger again as it's pressed, the menu
	// before its items render, or the popover for a frame: nothing else.
	const log = await focusLog(page);
	const first = log.indexOf("/epf");
	expect(first).toBeGreaterThanOrEqual(0);
	for (const step of log.slice(0, first))
		expect(["How deductions work", "(menu)", "(popover)"]).toContain(step);
	expect(log.slice(first)).toEqual([
		"/epf",
		"/socso",
		"/eis",
		"/socso",
		"/pcb",
		"How deductions work",
	]);
	// The current subpage's name carries the caller's words.
	await trigger.press("Enter");
	await expect(
		menu.getByRole("menuitem", { name: "EPF (this page)" }),
	).toBeVisible();
});

/** Opens the drawer from its showcase button; returns the button and the dialog. */
async function openDrawer(page: Page) {
	const trigger = page.getByRole("button", { name: "Open the drawer" });
	await trigger.click();
	const drawer = page.getByRole("dialog", { name: "Menu" });
	await expect(drawer).toBeVisible();
	return { trigger, drawer };
}

test("Drawer: focus goes round both ways inside, Escape and the dimmed page close it", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await page.goto(showcase);
	const { trigger, drawer } = await openDrawer(page);
	await expect(drawer).toBeFocused();
	await recordFocus(page);
	await page.keyboard.press("Tab");
	await page.keyboard.press("Shift+Tab");
	await page.keyboard.press("Tab");
	// Close first; Shift+Tab from it wraps to the last control, Done, and Tab wraps back.
	expect(await focusLog(page)).toEqual(["Close", "Done", "Close"]);
	await page.keyboard.press("Escape");
	await expect(drawer).toBeHidden();
	await expect(trigger).toBeFocused();

	await openDrawer(page);
	// The strip of dimmed page left of the sheet.
	await page.mouse.click(8, 400);
	await expect(page.getByRole("dialog")).toBeHidden();
	await expect(trigger).toBeFocused();
});

/**
 * The sheet's horizontal offset on every frame from the press that opens it until 40 frames
 * later: sampling starts before the press, so the first frames of the slide can't be missed.
 */
async function slideOffsets(page: Page): Promise<number[]> {
	const sampled = page.evaluate(async () => {
		const offsets: number[] = [];
		for (let i = 0; i < 400 && offsets.length < 40; i++) {
			const sheet = document.querySelector('[role="dialog"]')?.parentElement;
			if (sheet)
				// Tailwind's translate-* set the `translate` property, not `transform`.
				offsets.push(Number.parseFloat(getComputedStyle(sheet).translate) || 0);
			await new Promise(requestAnimationFrame);
		}
		return offsets;
	});
	await page.getByRole("button", { name: "Open the drawer" }).click();
	return sampled;
}

test("Drawer: slides in from the right, and only fades with less motion", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await page.goto(showcase);
	await page.evaluate(() =>
		document.documentElement.setAttribute("data-motion", "full"),
	);
	const full = await slideOffsets(page);
	expect(full).toHaveLength(40);
	// Positive control: with full motion it starts off to the right and comes to rest.
	expect(Math.max(...full)).toBeGreaterThan(50);
	expect(full.at(-1)).toBe(0);
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toBeHidden();

	await page.evaluate(() =>
		document.documentElement.setAttribute("data-motion", "reduced"),
	);
	const reduced = await slideOffsets(page);
	expect(reduced).toHaveLength(40);
	expect(reduced.every((x) => x === 0)).toBe(true);

	// The device's setting, with no choice in the app, does the same.
	await page.keyboard.press("Escape");
	await expect(page.getByRole("dialog")).toBeHidden();
	await page.evaluate(() =>
		document.documentElement.removeAttribute("data-motion"),
	);
	await page.emulateMedia({ reducedMotion: "reduce" });
	const device = await slideOffsets(page);
	expect(device).toHaveLength(40);
	expect(device.every((x) => x === 0)).toBe(true);
});

test("Drawer: a popover inside it closes first, then the drawer", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await page.goto(showcase);
	const { trigger, drawer } = await openDrawer(page);
	const select = drawer.getByRole("button", { name: /Marital status/ });
	await select.click();
	const list = page.getByRole("listbox");
	await expect(list).toBeVisible();
	// Escape closes only the inner list; focus goes back to its button, still in the drawer.
	await page.keyboard.press("Escape");
	await expect(list).toBeHidden();
	await expect(drawer).toBeVisible();
	await expect(select).toBeFocused();
	// A click elsewhere in the drawer closes only the list too. (By position: the list's own
	// underlay takes the click, as it would a finger's.)
	const title = await drawer
		.getByRole("heading", { name: "Menu" })
		.boundingBox();
	await select.click();
	await expect(list).toBeVisible();
	await page.mouse.click(
		(title?.x ?? 0) + 4,
		(title?.y ?? 0) + (title?.height ?? 0) / 2,
	);
	await expect(list).toBeHidden();
	await expect(drawer).toBeVisible();
	// A choice made in the list stays, and the drawer stays open.
	await select.click();
	await page.getByRole("option", { name: "Single" }).click();
	await expect(select).toContainText("Single");
	await expect(list).toBeHidden();
	await expect(drawer).toBeVisible();
	await expect(select).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(drawer).toBeHidden();
	await expect(trigger).toBeFocused();
});

for (const width of [320, 390]) {
	test(`Drawer: nothing runs past its side at 200% text, ${width}px wide`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto(showcase);
		await page.evaluate(() => {
			document.documentElement.style.fontSize = "200%";
			// No slide, so positions are read with the sheet at rest.
			document.documentElement.setAttribute("data-motion", "reduced");
		});
		const { drawer } = await openDrawer(page);
		// The content area: the dialog's last child, the one that scrolls.
		const body = drawer.locator(":scope > div").last();
		const { scrollWidth, clientWidth } = await body.evaluate((el) => ({
			scrollWidth: el.scrollWidth,
			clientWidth: el.clientWidth,
		}));
		expect(clientWidth).toBeGreaterThan(0);
		expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
		// The last choice of each switch is on screen, not cut off.
		for (const name of ["Dark", "Full"]) {
			const box = await drawer.getByText(name, { exact: true }).boundingBox();
			expect(box && box.x + box.width).toBeLessThanOrEqual(width);
		}
	});
}
