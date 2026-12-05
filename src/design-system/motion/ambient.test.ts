import { describe, expect, it } from "vitest";
import { ambientBudgetSeconds, drawIn } from "./ambient";

function drawing() {
	const ns = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(ns, "svg");
	for (let i = 0; i < 3; i++) {
		const path = document.createElementNS(ns, "path");
		path.setAttribute("d", `M0 ${i} L100 ${i}`);
		path.setAttribute("data-draw", "");
		svg.append(path);
	}
	document.body.append(svg);
	return svg;
}

describe("drawIn (real GSAP)", () => {
	it("finishes, then reverts every style it set", async () => {
		const svg = drawing();
		const run = drawIn(svg, { draw: 0.02, stagger: 0.01, drift: 0.02 });
		await run.done;
		run.revert();
		expect(svg.getAttribute("style") ?? "").not.toContain("visibility");
		for (const path of svg.querySelectorAll("path")) {
			expect(path.getAttribute("style") ?? "").toBe("");
		}
	});

	it("keeps the whole sequence inside the 5-second budget", () => {
		expect(ambientBudgetSeconds).toBeLessThan(5);
	});
});
