// ContourLines (#419): the corner placement, its rings cut to the drawing it shows (QA419-1), and
// the cover placement unchanged.

import { describe, expect, it } from "vitest";
import { renderInApp } from "../test/render";
import { ContourLines } from "./ContourLines";

describe("ContourLines in a corner", () => {
	it("centres on the top-end corner and fades towards the start and bottom", () => {
		const { container } = renderInApp(<ContourLines placement="corner" />);
		const svg = container.querySelector("svg") as SVGSVGElement;
		expect(svg).toHaveAttribute("data-placement", "corner");
		expect(svg.getAttribute("aria-hidden")).toBe("true");
		expect(svg.style.maskImage).toContain("radial-gradient(circle at 100% 0");
		// 6 rings, each centred at (400, 0), the corner of the 200 by 200 drawing it shows whole.
		const paths = svg.querySelectorAll("path");
		expect(paths).toHaveLength(6);
		expect(svg.getAttribute("viewBox")).toBe("200 0 200 200");
		expect(svg.getAttribute("preserveAspectRatio")).toBe("xMaxYMin meet");
	});

	it("cuts every ring to the drawing it shows, so no line, and no line's box, reaches past the box (QA419-1)", () => {
		const { container } = renderInApp(<ContourLines placement="corner" />);
		const paths = [...container.querySelectorAll("path")];
		const points = paths.flatMap((path) =>
			[
				...(path.getAttribute("d") ?? "").matchAll(
					/[ML](-?[\d.]+) (-?[\d.]+)/g,
				),
			].map((m) => [Number(m[1]), Number(m[2])]),
		);
		expect(points.length).toBeGreaterThan(6 * 10);
		for (const [x, y] of points) {
			expect(x).toBeGreaterThanOrEqual(200);
			expect(x).toBeLessThanOrEqual(400);
			expect(y).toBeGreaterThanOrEqual(0);
			expect(y).toBeLessThanOrEqual(200);
		}
		// Each ring still reaches from the top edge to the end edge: a quarter ring, not a stub.
		for (const path of paths) {
			const d = path.getAttribute("d") ?? "";
			expect(d).toMatch(/ 0\.0( |$)/);
			expect(d).toMatch(/M400\.0 |L400\.0 /);
		}
	});

	it("cover stays as it was: no data-placement, the fade to the start", () => {
		const { container } = renderInApp(<ContourLines />);
		const svg = container.querySelector("svg") as SVGSVGElement;
		expect(svg).not.toHaveAttribute("data-placement");
		expect(svg.style.maskImage).toContain("linear-gradient(to right");
		expect(svg.querySelectorAll("path")).toHaveLength(7);
	});
});
