// ProjectionChart (#91) in a real browser, before any page uses it: on the showcase, which is
// a development tool kept out of the build (#18), so these tests start Vite's dev server. The
// Simulator uses the chart; Your map's EPF tile draws MiniCurve on its scale (#421).

import { type ChildProcess, spawn } from "node:child_process";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { pick, setTextSize, sideways } from "./page";

// One server for the file, so its tests share a worker process.
test.describe.configure({ mode: "serial" });
// Clear of E2E_PORT and of headers.spec.ts's wrangler (E2E_PORT + 100).
const port = Number(
	process.env.E2E_DEV_PORT ?? Number(process.env.E2E_PORT ?? 4173) + 200,
);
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

/** Opens the showcase with only the ProjectionChart row showing, so nothing else widens the page. */
async function openChartRow(page: Page, width: number, textSize = 100) {
	await page.setViewportSize({ width, height: 640 });
	await setTextSize(page, textSize);
	await page.goto(showcase);
	const heading = page.getByRole("heading", {
		name: "Your map: ProjectionChart",
	});
	await heading.waitFor();
	await heading.evaluate((h) => {
		// The row is the heading's block; hide everything on the page that isn't on its way up.
		for (
			let kept = h.parentElement?.parentElement ?? null;
			kept?.parentElement && kept !== document.body;
			kept = kept.parentElement
		)
			for (const other of kept.parentElement.children)
				if (other !== kept) (other as HTMLElement).style.display = "none";
	});
	await expect(page.locator('[data-chart="projection"]')).toHaveCount(2);
}

for (const textSize of [100, 200]) {
	test(`at 320px with ${textSize}% text, the chart doesn't make the page scroll sideways`, async ({
		page,
	}) => {
		await openChartRow(page, 320, textSize);
		// Its hidden table is in the page, and as wide as its figures.
		await expect(
			page.getByRole("table", {
				name: "EPF retirement savings by age, in today's ringgit",
			}),
		).toHaveCount(2);
		expect(await sideways(page)).toBe(0);
	});
}

test("the end dots slide with the lines when the path keeps its points, and jump with them when it doesn't", async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: "no-preference" });
	await openChartRow(page, 1280);
	// Chromium animates a path's `d`; the dots' slide is gated on that.
	expect(await page.evaluate(() => CSS.supports("d", "path('M0 0')"))).toBe(
		true,
	);
	/** The median's end on screen, from its line and from its dot, and whether the dot moves. */
	const ends = () =>
		page.evaluate(() => {
			const line = document.querySelector(
				'[data-line="median"]',
			) as SVGPathElement;
			const box = (
				line.ownerSVGElement as SVGSVGElement
			).getBoundingClientRect();
			const y = Number(
				getComputedStyle(line)
					.d.match(/-?[\d.]+/g)
					?.at(-1),
			);
			const dot = document.querySelector(
				'[data-end-dot="median"]',
			) as HTMLElement;
			const rect = dot.getBoundingClientRect();
			return {
				line: box.top + (y / 100) * box.height,
				dot: rect.top + rect.height / 2,
				dotMoving: dot.getAnimations().length > 0,
			};
		});
	const settle = () =>
		page.waitForFunction(() =>
			document.getAnimations().every((a) => a.playState !== "running"),
		);
	await settle();

	// The same 31 points, more money: line and dot slide together.
	await pick(page, "Age 30, RM 9,000", "radio");
	await page.waitForTimeout(100);
	const sliding = await ends();
	expect(sliding.dotMoving).toBe(true);
	expect(Math.abs(sliding.line - sliding.dot)).toBeLessThan(1.5);
	await settle();

	// Age 52: 9 points, so the line can't slide. The dot jumps with it.
	await pick(page, "Age 52, RM 5,000", "radio");
	await page.waitForTimeout(100);
	const jumped = await ends();
	expect(jumped.dotMoving).toBe(false);
	expect(Math.abs(jumped.line - jumped.dot)).toBeLessThan(1.5);
});
