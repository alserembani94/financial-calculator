// SiteNav's NavMenu and the Drawer (#120) in a real browser, before the header uses them (#119's
// build): on the showcase, a development tool kept out of the build (#18), so these tests start
// Vite's dev server, as projection-chart.spec.ts does. They cover what happy-dom can't: focus
// landing in the open menu, Shift+Tab going round the drawer, and the drawer's slide itself.

import { type ChildProcess, spawn } from "node:child_process";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { settle, settleKeys } from "./settle";

// One server for the file, so its tests share a worker process.
test.describe.configure({ mode: "serial" });
// Clear of E2E_PORT, headers.spec.ts's wrangler (+100) and projection-chart.spec.ts (+200).
const port = Number(process.env.E2E_PORT ?? 4173) + 300;
const showcase = `http://localhost:${port}/showcase`;

/**
 * The showcase, once it has rendered and settled. On CI's busy runner vite dev's modules arrived
 * with gaps, so the page could still be starting after "networkidle": a debug run showed React
 * rendering 2s after the page loaded and the router navigating 60ms later, which re-rendered the
 * page and lost the focus a test had just put on a button. So: until the DOM has been still
 * for 300ms.
 */
async function openShowcase(page: Page) {
	await page.goto(showcase);
	await page.waitForLoadState("networkidle");
	await expect(
		page.getByRole("heading", { level: 1, name: "Design system" }),
	).toBeVisible();
	await page.evaluate(
		() =>
			new Promise<void>((settled) => {
				let timer = window.setTimeout(done, 300);
				const watch = new MutationObserver(() => {
					window.clearTimeout(timer);
					timer = window.setTimeout(done, 300);
				});
				function done() {
					watch.disconnect();
					settled();
				}
				watch.observe(document.body, { childList: true, subtree: true });
			}),
	);
}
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
// Every key waits for the page to settle first (settle.ts), as in the rest of the suite.
test.beforeEach(({ page }) => {
	settleKeys(page);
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
	await openShowcase(page);
	const nav = page.getByRole("navigation", { name: "Pages (epf current)" });
	const trigger = nav.getByRole("button", { name: "Deductions" });
	await trigger.focus();
	await recordFocus(page);
	await page.keyboard.press("Enter");
	const menu = page.getByRole("menu", { name: "Deductions" });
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
		expect(["Deductions", "(menu)", "(popover)"]).toContain(step);
	expect(log.slice(first)).toEqual([
		"/epf",
		"/socso",
		"/eis",
		"/socso",
		"/pcb",
		"Deductions",
	]);
	// The current subpage's name carries the caller's words.
	await trigger.press("Enter");
	await expect(
		menu.getByRole("menuitem", { name: "EPF (this page)" }),
	).toBeVisible();
});

test("NavMenu, wide with sections: Down and Up go through every column in reading order, and the list spans the row (#216)", async ({
	page,
}) => {
	await openShowcase(page);
	const nav = page.getByRole("navigation", {
		name: "Pages (wide list with sections)",
	});
	const trigger = nav.getByRole("button", { name: "More" });
	await trigger.focus();
	await recordFocus(page);
	await page.keyboard.press("ArrowDown");
	const menu = page.getByRole("menu", { name: "More" });
	await expect(menu.getByRole("menuitem").first()).toBeFocused();
	for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowDown");
	await page.keyboard.press("ArrowUp");
	await page.keyboard.press("ArrowUp");
	const log = await focusLog(page);
	expect(log.slice(log.indexOf("/epf"))).toEqual([
		"/epf",
		"/socso",
		"/eis",
		"/pcb",
		"/ccris",
		"/loan-interest",
		"/articles",
		"/about",
		"/epf",
		"/socso",
		"/epf",
		"/about",
	]);
	await expect(
		menu.getByRole("group", { name: "Guides: Loans and credit" }),
	).toBeVisible();
	// The list lines up with the row's content box, inside its 16px padding. Measured in one frame,
	// once the panel has finished opening and placing itself: on CI's slower runner a first
	// measure could catch it mid-placement (17px off).
	await expect
		.poll(() =>
			nav.locator("..").evaluate((row) => {
				const panel = document.querySelector("[data-trigger=MenuTrigger]");
				if (
					!panel ||
					document.getAnimations().some((a) => a.playState === "running")
				)
					return null;
				const r = row.getBoundingClientRect();
				const p = panel.getBoundingClientRect();
				return (
					Math.abs(p.x - (r.x + 16)) <= 1 &&
					Math.abs(p.width - (r.width - 32)) <= 1
				);
			}),
		)
		.toBe(true);
	await page.keyboard.press("Escape");
	await expect(trigger).toBeFocused();
});

test("NavMenu as a row of cards (#324): one row spanning the row, arrows along it both ways, the next group at once with a mouse", async ({
	page,
}) => {
	await openShowcase(page);
	const nav = page.getByRole("navigation", { name: "Pages (a row of cards)" });
	const trigger = nav.getByRole("button", { name: "Tools" });
	await expect(trigger).toHaveAccessibleDescription(
		"This page is in this list",
	);
	await trigger.focus();
	await recordFocus(page);
	await page.keyboard.press("Enter");
	const menu = page.getByRole("menu", { name: "Tools" });
	const cards = menu.getByRole("menuitem");
	await expect(cards.first()).toBeFocused();
	for (const key of [
		"ArrowRight",
		"ArrowRight",
		"ArrowRight",
		"ArrowLeft",
		"ArrowDown",
		"ArrowUp",
		"ArrowUp",
	])
		await page.keyboard.press(key);
	const log = await focusLog(page);
	expect(log.slice(log.indexOf("/commitments"))).toEqual([
		"/commitments",
		"/taxes",
		"/savings",
		"/commitments",
		"/savings",
		"/commitments",
		"/savings",
		"/taxes",
	]);
	await expect(
		menu.getByRole("menuitem", { name: "Commitments (this page)" }),
	).toBeVisible();
	// Once settled: the cards side by side on one row, the panel the row's content box wide.
	await settle(page);
	const layout = await nav.locator("..").evaluate((row) => {
		const panel = document.querySelector("[data-trigger=MenuTrigger]");
		if (!panel) return null;
		const r = row.getBoundingClientRect();
		const p = panel.getBoundingClientRect();
		const boxes = [...panel.querySelectorAll("[role=menuitem]")].map((c) =>
			c.getBoundingClientRect(),
		);
		return {
			spans:
				Math.abs(p.x - (r.x + 16)) <= 1 &&
				Math.abs(p.width - (r.width - 32)) <= 1,
			tops: boxes.map((b) => Math.round(b.top)),
			inOrder: boxes.every((b, i) => i === 0 || b.left > boxes[i - 1].right),
		};
	});
	expect(layout?.spans).toBe(true);
	expect(new Set(layout?.tops).size).toBe(1);
	expect(layout?.inOrder).toBe(true);
	await page.keyboard.press("Escape");
	await expect(menu).toBeHidden();
	await expect(trigger).toBeFocused();
	// With a mouse: resting opens it; with it open, More opens at once and Tools closes.
	await page.mouse.move(0, 0);
	const t = await trigger.boundingBox();
	const m = await nav.getByRole("button", { name: "More" }).boundingBox();
	if (!t || !m) throw new Error("not shown");
	await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
	await expect(menu).toBeVisible();
	await page.mouse.move(m.x + m.width / 2, m.y + m.height / 2, { steps: 4 });
	await expect(page.getByRole("menu", { name: "More" })).toBeVisible();
	await expect(menu).toBeHidden();
	await page.mouse.move(0, 0);
	await expect(page.getByRole("menu", { name: "More" })).toBeHidden();
});

// Hover (#164): only for a mouse on a fine pointer that can hover, as Playwright's desktop Chromium
// is. Times are checked from below only (a list never opens or closes early), with a loose upper
// bound, so a slow runner can't fail them.

const twoGroups = (page: Page) =>
	page.getByRole("navigation", { name: "Pages (two groups)" });

/** The middle of what `locator` shows, for the mouse. */
async function middle(locator: Locator) {
	const box = await locator.boundingBox();
	if (!box) throw new Error("not shown");
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** What has focus, by tag and name: the mouse must never move it. */
const focusNow = (page: Page) =>
	page.evaluate(() => {
		const el = document.activeElement;
		return el === document.body ? "(body)" : (el?.outerHTML.slice(0, 80) ?? "");
	});

/** Moves the mouse to `point` and returns how long until `trigger`'s list is open. */
async function msUntilOpen(page: Page, trigger: Locator, point: Point) {
	const start = Date.now();
	await page.mouse.move(point.x, point.y);
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	return Date.now() - start;
}
type Point = { x: number; y: number };

test("NavMenu with a mouse: opens after a rest, stays open on the way to a page, closes 300ms after leaving", async ({
	page,
}) => {
	await openShowcase(page);
	// One group, with a link (About) after it: the diagonal path crosses the link.
	const nav = page.getByRole("navigation", { name: "Pages (none current)" });
	const trigger = nav.getByRole("button", { name: "Deductions" });
	await trigger.scrollIntoViewIfNeeded();
	const before = await focusNow(page);
	// Resting on the button opens the list, after 100ms.
	const ms = await msUntilOpen(page, trigger, await middle(trigger));
	expect(ms).toBeGreaterThanOrEqual(100);
	expect(ms).toBeLessThan(1500);
	const menu = page.getByRole("menu", { name: "Deductions" });
	await expect(menu).toBeVisible();
	// The list is in the navigation landmark, after its button.
	await expect(nav.getByRole("menu", { name: "Deductions" })).toBeVisible();
	const panel = await menu.boundingBox();
	if (!panel) throw new Error("no menu");
	// Diagonally down and right, over About, through the gap and past the panel's right edge (inside
	// its 16px hoverable area), then onto the last page: the list stays open all the way.
	const from = await middle(trigger);
	await page.mouse.move(panel.x + panel.width + 10, from.y + 30, { steps: 8 });
	await page.waitForTimeout(450);
	await expect(menu).toBeVisible();
	const pcb = menu.getByRole("menuitem", { name: "PCB" });
	await page.mouse.move((await middle(pcb)).x, (await middle(pcb)).y, {
		steps: 8,
	});
	await page.waitForTimeout(450);
	await expect(menu).toBeVisible();
	await expect(pcb).toHaveAttribute("data-hovered", "true");
	// Hover never moves focus: not on opening, not resting on a page in the list.
	expect(await focusNow(page)).toBe(before);
	// 16px below the panel is still its area; 40px below isn't, and the list closes after 300ms.
	const bottom = panel.y + panel.height;
	await page.mouse.move(panel.x + 20, bottom + 10);
	await page.waitForTimeout(450);
	await expect(menu).toBeVisible();
	const start = Date.now();
	await page.mouse.move(panel.x + 20, bottom + 40);
	await expect(trigger).toHaveAttribute("aria-expanded", "false");
	const closed = Date.now() - start;
	expect(closed).toBeGreaterThanOrEqual(300);
	expect(closed).toBeLessThan(2000);
	await expect(menu).toBeHidden();
	expect(await focusNow(page)).toBe(before);
	// Passing over the button without resting opens nothing.
	await page.mouse.move(from.x, from.y);
	await page.mouse.move(from.x + 600, from.y);
	await page.waitForTimeout(300);
	await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("NavMenu with a mouse: with one group open, the next opens at once and the first closes", async ({
	page,
}) => {
	await openShowcase(page);
	const nav = twoGroups(page);
	const deductions = nav.getByRole("button", { name: "Deductions" });
	const more = nav.getByRole("button", { name: "More" });
	await deductions.scrollIntoViewIfNeeded();
	await msUntilOpen(page, deductions, await middle(deductions));
	await expect(deductions).toHaveAttribute("aria-expanded", "true");
	// "At once", without the 100ms rest: the page's 100ms timers never fire from here on, so a list
	// opened through the rest's timer would stay closed. A clock bound would be flaky under load
	// (QA164-3: 63ms against a 60ms bound in a --repeat-each run).
	await page.evaluate(() => {
		const later = window.setTimeout;
		window.setTimeout = ((
			run: TimerHandler,
			ms?: number,
			...rest: unknown[]
		) =>
			ms === 100 ? 0 : later(run, ms, ...rest)) as typeof window.setTimeout;
	});
	const to = await middle(more);
	await page.mouse.move(to.x, to.y, { steps: 4 });
	await expect(more).toHaveAttribute("aria-expanded", "true");
	await expect(page.getByRole("menu", { name: "More" })).toBeVisible();
	await expect(deductions).toHaveAttribute("aria-expanded", "false");
	await expect(page.getByRole("menu", { name: "Deductions" })).toBeHidden();
	// And back.
	const back = await middle(deductions);
	await page.mouse.move(back.x, back.y, { steps: 4 });
	await expect(deductions).toHaveAttribute("aria-expanded", "true");
	await expect(more).toHaveAttribute("aria-expanded", "false");
});

test("NavMenu with a mouse: a click keeps a hovered list open; a second click or one outside closes it", async ({
	page,
}) => {
	await openShowcase(page);
	const nav = twoGroups(page);
	const trigger = nav.getByRole("button", { name: "Deductions" });
	await trigger.scrollIntoViewIfNeeded();
	const at = await middle(trigger);
	// Blank space right of the row: clear of every other group's button and list.
	const away = { x: at.x + 600, y: at.y };
	await msUntilOpen(page, trigger, at);
	await page.mouse.down();
	await page.mouse.up();
	// Kept: the mouse leaves and it stays.
	await page.mouse.move(away.x, away.y);
	await page.waitForTimeout(600);
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	// The page stays usable: the list is non-modal.
	expect(
		await page
			.getByRole("button", { name: "Open the drawer" })
			.evaluate((el) => el.closest("[inert]") === null),
	).toBe(true);
	// A second click closes it.
	await page.mouse.click(at.x, at.y);
	await expect(trigger).toHaveAttribute("aria-expanded", "false");
	// Opened by a click alone, a click outside closes it.
	await page.mouse.move(away.x, away.y);
	await page.mouse.click(at.x, at.y);
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	await page.mouse.move(away.x, away.y);
	await page.waitForTimeout(600);
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	await page.mouse.click(away.x, away.y);
	await expect(trigger).toHaveAttribute("aria-expanded", "false");
	await expect(page.getByRole("menu")).toBeHidden();
});

test("NavMenu with a mouse: Escape closes a hovered list and leaves focus where it was", async ({
	page,
}) => {
	await openShowcase(page);
	const nav = twoGroups(page);
	const trigger = nav.getByRole("button", { name: "Deductions" });
	await trigger.scrollIntoViewIfNeeded();
	const before = await focusNow(page);
	await msUntilOpen(page, trigger, await middle(trigger));
	const menu = page.getByRole("menu", { name: "Deductions" });
	// Resting on a page in the list, the mouse still there.
	const eis = await middle(menu.getByRole("menuitem", { name: "EIS" }));
	await page.mouse.move(eis.x, eis.y, { steps: 4 });
	await page.keyboard.press("Escape");
	await expect(menu).toBeHidden();
	await expect(trigger).toHaveAttribute("aria-expanded", "false");
	expect(await focusNow(page)).toBe(before);

	// With focus on the button (from the keyboard) and the list opened by the mouse, the keyboard
	// takes over as if it were closed: Down goes to the first page, Escape returns to the button.
	await trigger.focus();
	await page.mouse.move(0, 0);
	await msUntilOpen(page, trigger, await middle(trigger));
	await expect(trigger).toBeFocused();
	await page.keyboard.press("ArrowDown");
	await expect(
		menu.getByRole("menuitem", { name: "EPF", exact: true }),
	).toBeFocused();
	await page.keyboard.press("Escape");
	await expect(menu).toBeHidden();
	await expect(trigger).toBeFocused();
	// Tab on the button closes a list the mouse opened and moves on.
	await page.mouse.move(0, 0);
	await msUntilOpen(page, trigger, await middle(trigger));
	await page.keyboard.press("Tab");
	await expect(menu).toBeHidden();
	await expect(nav.getByRole("button", { name: "More" })).toBeFocused();
});

test("NavMenu on a touch screen: a tap opens and closes it, and hover does nothing", async ({
	browser,
}) => {
	const context = await browser.newContext({ hasTouch: true });
	const page = await context.newPage();
	await openShowcase(page);
	const trigger = twoGroups(page).getByRole("button", { name: "Deductions" });
	await trigger.scrollIntoViewIfNeeded();
	await trigger.tap();
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	await page.waitForTimeout(600);
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	await trigger.tap();
	await expect(trigger).toHaveAttribute("aria-expanded", "false");
	await trigger.tap();
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	const at = await middle(trigger);
	await page.touchscreen.tap(at.x + 600, at.y);
	await expect(trigger).toHaveAttribute("aria-expanded", "false");
	// A screen that can't hover finely opens nothing on hover, even for a pointer that says it's a
	// mouse (QA164-1: a finger or pen on a screen that can hover is a component test).
	await trigger.dispatchEvent("pointerover", { pointerType: "mouse" });
	await page.waitForTimeout(300);
	await expect(trigger).toHaveAttribute("aria-expanded", "false");
	await context.close();
});

/**
 * The open list's vertical offset and opacity on each frame from the press that opens it, for 30
 * frames. Sampling starts before the press, so the first frames can't be missed.
 */
async function dropdownFrames(page: Page, trigger: Locator) {
	const sampled = page.evaluate(async () => {
		const frames: { y: number; opacity: number }[] = [];
		for (let i = 0; i < 400 && frames.length < 30; i++) {
			const panel = document.querySelector<HTMLElement>(
				'[data-trigger="MenuTrigger"]',
			);
			if (panel) {
				const style = getComputedStyle(panel);
				// Tailwind's translate-* set the `translate` property: "0px -8px".
				const y = Number.parseFloat(style.translate.split(" ")[1] ?? "0");
				frames.push({
					y: Number.isNaN(y) ? 0 : y,
					opacity: Number(style.opacity),
				});
			}
			await new Promise(requestAnimationFrame);
		}
		return frames;
	});
	await trigger.focus();
	await page.keyboard.press("Enter");
	return sampled;
}

test("NavMenu: slides down 8px and fades in; with less motion it only fades", async ({
	page,
}) => {
	await openShowcase(page);
	const trigger = twoGroups(page).getByRole("button", { name: "Deductions" });
	await trigger.scrollIntoViewIfNeeded();
	const setMotion = (value: string | null) =>
		page.evaluate((value) => {
			if (value) document.documentElement.setAttribute("data-motion", value);
			else document.documentElement.removeAttribute("data-motion");
		}, value);
	/**
	 * Closes the open list with Escape, sampling the panel's offset and opacity on each frame
	 * while it exits (QA164-2), with the transition's duration and easing.
	 */
	const closeIt = async () => {
		const sampled = page.evaluate(async () => {
			const frames: { y: number; opacity: number; timing: string }[] = [];
			for (let i = 0; i < 120; i++) {
				const panel = document.querySelector<HTMLElement>(
					'[data-trigger="MenuTrigger"]',
				);
				if (!panel) break;
				if (panel.hasAttribute("data-exiting")) {
					const style = getComputedStyle(panel);
					const y = Number.parseFloat(style.translate.split(" ")[1] ?? "0");
					frames.push({
						y: Number.isNaN(y) ? 0 : y,
						opacity: Number(style.opacity),
						timing: `${style.transitionDuration} ${style.transitionTimingFunction}`,
					});
				}
				await new Promise(requestAnimationFrame);
			}
			return frames;
		});
		await page.keyboard.press("Escape");
		await expect(page.getByRole("menu")).toBeHidden();
		const frames = await sampled;
		expect(frames.length).toBeGreaterThan(2);
		// --motion-dropdown-exit with --ease-exit.
		expect(frames[0]?.timing).toBe("0.22s cubic-bezier(0.3, 0, 1, 1)");
		expect(frames.some((f) => f.opacity > 0 && f.opacity < 1)).toBe(true);
		return frames;
	};

	await setMotion("full");
	const full = await dropdownFrames(page, trigger);
	expect(full).toHaveLength(30);
	// Positive control: it starts up to 8px above and comes to rest, fading in.
	expect(Math.min(...full.map((f) => f.y))).toBeLessThan(-2);
	expect(Math.min(...full.map((f) => f.y))).toBeGreaterThanOrEqual(-8);
	expect(full.at(-1)).toEqual({ y: 0, opacity: 1 });
	expect(full.some((f) => f.opacity > 0 && f.opacity < 1)).toBe(true);
	// It lifts away as it fades out.
	const fullExit = await closeIt();
	expect(Math.min(...fullExit.map((f) => f.y))).toBeLessThan(-2);
	expect(Math.min(...fullExit.map((f) => f.y))).toBeGreaterThanOrEqual(-8);

	for (const [name, motion, device] of [
		["in-app Less motion", "reduced", "no-preference"],
		["the device's setting", null, "reduce"],
	] as const) {
		await setMotion(motion);
		await page.emulateMedia({ reducedMotion: device });
		const frames = await dropdownFrames(page, trigger);
		expect(frames, name).toHaveLength(30);
		expect(
			frames.every((f) => f.y === 0),
			name,
		).toBe(true);
		// The fade stays.
		expect(
			frames.some((f) => f.opacity > 0 && f.opacity < 1),
			name,
		).toBe(true);
		expect(frames.at(-1)?.opacity, name).toBe(1);
		// Out, it only fades.
		const exit = await closeIt();
		expect(
			exit.every((f) => f.y === 0),
			name,
		).toBe(true);
	}
});

/** Opens the drawer from its showcase button; returns the button and the dialog. */
async function openDrawer(page: Page) {
	const trigger = page.getByRole("button", { name: "Open the drawer" });
	await trigger.click();
	const drawer = page.getByRole("dialog", { name: "Menu" });
	await expect(drawer).toBeVisible();
	// Open as a person sees it: slid in, with focus where React Aria puts it at the end, so a
	// test that records focus from here starts after that move, not under it.
	await settle(page);
	return { trigger, drawer };
}

test("Drawer: focus goes round both ways inside, Escape and the dimmed page close it", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 800 });
	await openShowcase(page);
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
	await openShowcase(page);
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
	await openShowcase(page);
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
		await openShowcase(page);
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

// The layout tokens on the showcase (#416): the xl step, the page width and the reading measure,
// with a paragraph set at the measure: 68ch of its own text, however wide the screen.
test("the showcase shows xl, page-width and the reading measure", async ({
	page,
}) => {
	await page.setViewportSize({ width: 1920, height: 900 });
	await openShowcase(page);
	const layout = page.locator("#shape");
	for (const token of [
		"xl 85rem (1360)",
		"80rem from xl (--container-page-xl)",
		"max-w-reading · --container-reading · 68ch",
		"reading-paragraphs",
	])
		await expect(layout).toContainText(token);
	const { width, ch } = await page
		.getByTestId("reading-measure-sample")
		.evaluate((p) => {
			const probe = document.createElement("span");
			probe.textContent = "0".repeat(100);
			probe.style.position = "absolute";
			p.append(probe);
			const ch = probe.getBoundingClientRect().width / 100;
			probe.remove();
			return { width: p.getBoundingClientRect().width, ch };
		});
	expect(width / ch).toBeCloseTo(68, 0);
});
