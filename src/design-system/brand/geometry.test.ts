import { createHash } from "node:crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContourLines } from "./ContourLines";
import { MARK, rings } from "./geometry";
import { Mark } from "./Mark";

describe("brand geometry", () => {
	it("draws the requested number of closed rings, each 73 points around the centre", () => {
		const paths = rings(7, 330, 70);
		expect(paths).toHaveLength(7);
		for (const d of paths) {
			expect(d).toMatch(
				/^M[\d.]+ [\d.]+ (L-?[\d.]+ -?[\d.]+ ){71}L[\d.]+ [\d.]+Z$/,
			);
			expect(d.split(" L")).toHaveLength(73);
		}
		expect(rings(0, 0, 0)).toEqual([]);
	});

	it("keeps the rings' shape: the values ContourLines drew before the move (#33)", () => {
		const [inner, second] = rings(2, 330, 70);
		expect(inner.startsWith("M379.3 70.0 L381.2 73.6 L382.4 77.4 ")).toBe(true);
		expect(second.endsWith("L403.9 59.6 L407.0 64.6 L409.8 70.0Z")).toBe(true);
	});

	it("moves the rings with their centre and nothing else", () => {
		const at = (d: string) => d.match(/-?[\d.]+/g)?.map(Number) as number[];
		const a = at(rings(3, 0, 0)[2]);
		const b = at(rings(3, 100, 50)[2]);
		for (const [i, v] of b.entries())
			expect(v - a[i]).toBeCloseTo(i % 2 === 0 ? 100 : 50, 0);
	});

	it("keeps the mark inside its 32 by 32 box", () => {
		expect(MARK.size).toBe(32);
		const { cx, cy, r } = MARK.dot;
		expect(cx - r).toBeGreaterThan(0);
		expect(cy + r).toBeLessThan(MARK.size);
		expect(MARK.rings.map((ring) => ring.opacity)).toEqual([0.55, 0.8]);
		for (const { d } of MARK.rings) expect(d).toMatch(/^M5\.5|^M10\.2/);
	});

	// Pinned in full, so any change to a shape fails here, not only in the eye (CR6-2).
	it("holds the mark's drawing exactly", () => {
		expect(MARK).toEqual({
			size: 32,
			radius: 9,
			rings: [
				{
					d: "M5.5 17.2c0-6.4 4.8-11 11-11 5.7 0 10 3.9 10 9.4 0 6.3-4.7 10.9-10.8 10.9-5.9 0-10.2-3.5-10.2-9.3z",
					opacity: 0.55,
				},
				{
					d: "M10.2 16.8c0-3.7 2.8-6.3 6.3-6.3 3.2 0 5.6 2.2 5.6 5.3 0 3.6-2.7 6.2-6.1 6.2-3.4 0-5.8-1.9-5.8-5.2z",
					opacity: 0.8,
				},
			],
			ringWidth: 1.6,
			dot: { cx: 16.3, cy: 16.2, r: 2.4 },
		});
	});

	it("draws the rings exactly: one in full, and the nine a card draws by their hash", () => {
		expect(rings(1, 0, 0)).toMatchInlineSnapshot(`
			[
			  "M49.3 0.0 L51.2 3.6 L52.4 7.4 L52.7 11.3 L51.8 15.1 L49.7 18.5 L46.6 21.5 L42.7 23.9 L38.4 25.8 L33.8 27.1 L29.4 28.0 L25.2 28.8 L21.3 29.6 L17.8 30.5 L14.3 31.5 L11.0 32.8 L7.5 34.0 L3.9 35.2 L0.0 36.1 L-4.0 36.7 L-8.1 36.9 L-12.2 36.5 L-16.3 35.8 L-20.3 34.8 L-24.2 33.5 L-28.1 32.1 L-31.9 30.4 L-35.6 28.5 L-39.3 26.4 L-42.7 23.9 L-45.6 21.0 L-47.8 17.8 L-49.2 14.3 L-49.6 10.6 L-49.1 6.9 L-47.7 3.3 L-45.7 0.0 L-43.4 -3.0 L-41.1 -5.8 L-39.1 -8.4 L-37.5 -10.9 L-36.4 -13.6 L-35.7 -16.5 L-35.1 -19.6 L-34.4 -23.1 L-33.3 -26.7 L-31.7 -30.2 L-29.3 -33.5 L-26.2 -36.2 L-22.4 -38.4 L-18.1 -39.9 L-13.6 -40.6 L-9.0 -40.8 L-4.4 -40.5 L-0.0 -39.9 L4.3 -39.0 L8.4 -38.0 L12.3 -36.9 L16.2 -35.6 L19.9 -34.1 L23.3 -32.3 L26.4 -30.2 L29.2 -27.8 L31.5 -25.2 L33.5 -22.5 L35.2 -19.7 L36.7 -17.0 L38.3 -14.3 L40.1 -11.7 L42.2 -9.0 L44.5 -6.3 L47.0 -3.3 L49.3 -0.0Z",
			]
		`);
		expect(
			createHash("sha256")
				.update(rings(9, 330, 70).join("\n"))
				.digest("hex"),
		).toMatchInlineSnapshot(
			`"87cebf0d8a07c4561f3868d40624cf75c1f7ab1d05cb6bae28f625bc2a6263f2"`,
		);
	});

	it("renders Mark and ContourLines from it exactly as before the move", () => {
		expect(renderToStaticMarkup(createElement(Mark))).toMatchInlineSnapshot(
			`"<svg viewBox="0 0 32 32" aria-hidden="true" class="shrink-0 size-8"><rect width="32" height="32" rx="9" class="fill-interactive-primary"></rect><path d="M5.5 17.2c0-6.4 4.8-11 11-11 5.7 0 10 3.9 10 9.4 0 6.3-4.7 10.9-10.8 10.9-5.9 0-10.2-3.5-10.2-9.3z" fill="none" stroke-width="1.6" class="stroke-on-interactive" opacity="0.55"></path><path d="M10.2 16.8c0-3.7 2.8-6.3 6.3-6.3 3.2 0 5.6 2.2 5.6 5.3 0 3.6-2.7 6.2-6.1 6.2-3.4 0-5.8-1.9-5.8-5.2z" fill="none" stroke-width="1.6" class="stroke-on-interactive" opacity="0.8"></path><circle cx="16.3" cy="16.2" r="2.4" class="fill-on-interactive"></circle></svg>"`,
		);
		expect(
			renderToStaticMarkup(createElement(ContourLines, { rings: 1 })),
		).toMatchInlineSnapshot(
			`"<svg viewBox="0 0 400 200" preserveAspectRatio="xMaxYMin slice" aria-hidden="true" class="pointer-events-none select-none" style="mask-image:linear-gradient(to right, transparent 25%, black 75%);-webkit-mask-image:linear-gradient(to right, transparent 25%, black 75%)"><path d="M379.3 70.0 L381.2 73.6 L382.4 77.4 L382.7 81.3 L381.8 85.1 L379.7 88.5 L376.6 91.5 L372.7 93.9 L368.4 95.8 L363.8 97.1 L359.4 98.0 L355.2 98.8 L351.3 99.6 L347.8 100.5 L344.3 101.5 L341.0 102.8 L337.5 104.0 L333.9 105.2 L330.0 106.1 L326.0 106.7 L321.9 106.9 L317.8 106.5 L313.7 105.8 L309.7 104.8 L305.8 103.5 L301.9 102.1 L298.1 100.4 L294.4 98.5 L290.7 96.4 L287.3 93.9 L284.4 91.0 L282.2 87.8 L280.8 84.3 L280.4 80.6 L280.9 76.9 L282.3 73.3 L284.3 70.0 L286.6 67.0 L288.9 64.2 L290.9 61.6 L292.5 59.1 L293.6 56.4 L294.3 53.5 L294.9 50.4 L295.6 46.9 L296.7 43.3 L298.3 39.8 L300.7 36.5 L303.8 33.8 L307.6 31.6 L311.9 30.1 L316.4 29.4 L321.0 29.2 L325.6 29.5 L330.0 30.1 L334.3 31.0 L338.4 32.0 L342.3 33.1 L346.2 34.4 L349.9 35.9 L353.3 37.7 L356.4 39.8 L359.2 42.2 L361.5 44.8 L363.5 47.5 L365.2 50.3 L366.7 53.0 L368.3 55.7 L370.1 58.3 L372.2 61.0 L374.5 63.7 L377.0 66.7 L379.3 70.0Z" data-draw="true" fill="none" stroke-width="1.25" class="stroke-brand-contour"></path></svg>"`,
		);
	});
});
