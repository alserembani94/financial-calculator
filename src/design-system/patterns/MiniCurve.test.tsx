// MiniCurve (#421): a projection's curve with no axes, on ProjectionChart's scale, one image named
// by its sentence, a benchmark dashed across.

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderInApp } from "../test/render";
import { MiniCurve } from "./MiniCurve";
import { ProjectionChart, type ProjectionPoint } from "./ProjectionChart";
import { projectionScale } from "./projection-scale";

const POINTS: ProjectionPoint[] = [
	{ age: 30, low: 5_000_000, median: 5_000_000, high: 5_000_000 },
	{ age: 31, low: 6_000_000, median: 6_200_000, high: 6_400_000 },
	{ age: 32, low: 7_000_000, median: 7_500_000, high: 8_000_000 },
];

const path = (container: HTMLElement, part: string) =>
	container.querySelector(`[data-curve="${part}"]`)?.getAttribute("d") ?? null;

describe("MiniCurve", () => {
	it("is one image named by its sentence; the drawing isn't read out", () => {
		const { container } = renderInApp(
			<MiniCurve points={POINTS} label="From RM 50,000 at 30 to RM 75,000" />,
		);
		const image = screen.getByRole("img", {
			name: "From RM 50,000 at 30 to RM 75,000",
		});
		expect(image.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
			"true",
		);
		// No axes, labels or reader: nothing but the drawing.
		expect(image.textContent).toBe("");
		expect(container.querySelector("input")).toBeNull();
	});

	it("draws the median as the line and low to high as the band, on the top of the highest high", () => {
		const { container } = renderInApp(<MiniCurve points={POINTS} label="x" />);
		// The last high sits at the very top; the first age at the left, the last at the right.
		expect(path(container, "line")).toBe("M0,37.5 L50,22.5 L100,6.25");
		expect(path(container, "band")).toBe(
			"M0,37.5 L50,20 L100,0 L100,12.5 L50,25 L0,37.5 Z",
		);
		expect(path(container, "mark")).toBeNull();
	});

	it("draws a benchmark dashed across in the 3:1 ink, and the scale always holds it", () => {
		const { container } = renderInApp(
			<MiniCurve points={POINTS} mark={16_000_000} label="x" />,
		);
		// RM 160,000 is the top now: the curve's last high is half way up.
		expect(path(container, "mark")).toBe("M0,0 L100,0");
		expect(path(container, "line")).toBe("M0,68.75 L50,61.25 L100,53.13");
		const mark = container.querySelector('[data-curve="mark"]');
		expect(mark?.getAttribute("class")).toContain("stroke-line-mark");
		expect(mark?.getAttribute("stroke-dasharray")).toBe("4 4");
		// Below the curve's top, the benchmark doesn't move it.
		const { container: low } = renderInApp(
			<MiniCurve points={POINTS} mark={4_000_000} label="y" />,
		);
		expect(path(low, "mark")).toBe("M0,50 L100,50");
		expect(path(low, "line")).toBe("M0,37.5 L50,22.5 L100,6.25");
	});

	it("draws nothing with no points", () => {
		const { container } = renderInApp(<MiniCurve points={[]} label="x" />);
		expect(container.querySelector('[role="img"]')).toBeNull();
	});

	it("uses ProjectionChart's scale: the chart's median line is the curve's, with the chart's headroom", () => {
		const { container } = renderInApp(
			<ProjectionChart
				points={POINTS}
				tiers={[]}
				label="chart"
				startLabel="Now"
				lineLabels={{ low: "Low", median: "Median", high: "High" }}
				tableCaption="Table"
				tableColumns={{
					age: "Age",
					low: "Low",
					median: "Median",
					high: "High",
				}}
				readerLabel="Age"
				ageLabel={(age) => `Age ${age}`}
				reading={({ age }) => `Age ${age}`}
			/>,
		);
		const drawn = [...container.querySelectorAll("path")].map((p) =>
			p.getAttribute("d"),
		);
		// The chart leaves headroom (1.15) over the highest amount for its labels; its scale is the
		// same function's with that headroom.
		expect(drawn).toContain(projectionScale(POINTS, [], 1.15).line("median"));
		expect(drawn).toContain(projectionScale(POINTS, [], 1.15).band());
	});
});

describe("projectionScale", () => {
	it("puts the first age at 0 and the last at 100; RM 0 at 100 and the top at 0", () => {
		const scale = projectionScale(POINTS);
		expect(scale.x(30)).toBe(0);
		expect(scale.x(32)).toBe(100);
		expect(scale.y(0)).toBe(100);
		expect(scale.y(8_000_000)).toBe(0);
		expect(scale.top).toBe(8_000_000);
	});

	it("is at least RM 0.01 tall and one year wide, so a flat RM 0 path still draws", () => {
		const scale = projectionScale([{ age: 40, low: 0, median: 0, high: 0 }]);
		expect(scale.top).toBe(1);
		expect(scale.line("median")).toBe("M0,100");
	});
});
