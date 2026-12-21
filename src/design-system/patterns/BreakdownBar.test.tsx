import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { CONTROLS } from "#/site/wording";
import { renderInApp } from "../test/render";
import { BreakdownBar, type BreakdownSegment } from "./BreakdownBar";

const nbsp = " ";
const segments: BreakdownSegment[] = [
	{ series: "takehome", label: "Take-home", amount: 426820 },
	{ series: "epf", label: "EPF", amount: 55000 },
	{ series: "socso", label: "SOCSO", amount: 6190 },
	{ series: "eis", label: "EIS", amount: 990 },
	{ series: "pcb", label: "PCB", amount: 11000 },
];

describe("BreakdownBar", () => {
	it("names every part in the bar's accessible name and in the legend", () => {
		renderInApp(
			<BreakdownBar
				underShare={CONTROLS.underShare}
				caption="Where your RM 5,000.00 goes"
				segments={segments}
			/>,
		);
		expect(screen.getByRole("img")).toHaveAccessibleName(
			`Take-home RM${nbsp}4,268.20, EPF RM${nbsp}550.00, SOCSO RM${nbsp}61.90, EIS RM${nbsp}9.90, PCB RM${nbsp}110.00`,
		);
		const values = document.querySelectorAll('[data-slot="legend-value"]');
		expect(values[1]).toHaveTextContent(/^RM\s550\.00\s·\s11\s?%$/);
	});

	it("wraps a legend value only at the ·, with the amount and the share each kept whole", () => {
		renderInApp(
			<BreakdownBar underShare={CONTROLS.underShare} segments={segments} />,
		);
		const value = document.querySelectorAll('[data-slot="legend-value"]')[1];
		const pieces = [...value.children].map((piece) => [
			piece.className,
			piece.textContent,
		]);
		expect(pieces).toEqual([
			["whitespace-nowrap", `RM${nbsp}550.00`],
			["whitespace-nowrap", "· 11%"],
		]);
	});

	it("draws no segment for a part of RM 0.00, but keeps it in the legend", () => {
		const { container } = renderInApp(
			<BreakdownBar
				underShare={CONTROLS.underShare}
				segments={[
					{ series: "takehome", label: "Take-home", amount: 500000 },
					{ series: "eis", label: "EIS", amount: 0 },
				]}
			/>,
		);
		expect(container.querySelectorAll('[role="img"] > div')).toHaveLength(1);
		expect(screen.getByText("EIS")).toBeInTheDocument();
	});

	it("says 'under 0.1%' for a share that isn't zero but would round to 0%", () => {
		renderInApp(
			<BreakdownBar
				underShare={CONTROLS.underShare}
				segments={[
					{ series: "takehome", label: "Take-home", amount: 10_000_000 },
					{ series: "eis", label: "EIS", amount: 1000 },
					{ series: "pcb", label: "PCB", amount: 0 },
				]}
			/>,
		);
		const values = [
			...document.querySelectorAll('[data-slot="legend-value"]'),
		].map((value) => value.textContent);
		expect(values[1]).toMatch(/· under 0\.1%$/);
		expect(values[2]).toMatch(/· 0%$/);
	});

	it("keeps each series' colour whatever the order", () => {
		const { container } = renderInApp(
			<BreakdownBar
				underShare={CONTROLS.underShare}
				segments={[...segments].reverse()}
			/>,
		);
		const first = container.querySelector('[role="img"] > div') as HTMLElement;
		expect(first.className).toContain("bg-chart-pcb");
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<BreakdownBar
				underShare={CONTROLS.underShare}
				caption="Where your RM 5,000.00 goes"
				segments={segments}
			/>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});

describe("BreakdownBar's strip", () => {
	it("is the bar alone, one image named by its label, a segment per part above zero in its series' fill", () => {
		const { container } = renderInApp(
			<BreakdownBar
				variant="strip"
				label="Of RM 5,000.00 gross: Take-home RM 4,268.20, …"
				segments={[...segments, { series: "pcb", label: "Zakat", amount: 0 }]}
			/>,
		);
		const image = screen.getByRole("img", {
			name: "Of RM 5,000.00 gross: Take-home RM 4,268.20, …",
		});
		// No legend, no caption: the label carries every figure.
		expect(container.querySelector("ul, figure, figcaption")).toBeNull();
		expect(image.textContent).toBe("");
		const parts = [...image.querySelectorAll<HTMLElement>("[data-series]")];
		expect(parts.map((p) => [p.dataset.series, p.style.flexGrow])).toEqual([
			["takehome", "426820"],
			["epf", "55000"],
			["socso", "6190"],
			["eis", "990"],
			["pcb", "11000"],
		]);
		// The same fills as the full bar's.
		expect(parts[1].className).toContain("bg-chart-epf");
		expect(image.className).toContain("h-2.5");
	});
});
