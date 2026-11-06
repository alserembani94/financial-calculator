import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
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
				caption="Where your RM 5,000.00 goes"
				segments={segments}
			/>,
		);
		expect(screen.getByRole("img")).toHaveAccessibleName(
			`Take-home RM${nbsp}4,268.20, EPF RM${nbsp}550.00, SOCSO RM${nbsp}61.90, EIS RM${nbsp}9.90, PCB RM${nbsp}110.00`,
		);
		expect(screen.getByText(/RM\s550\.00\s·\s11\s?%/)).toBeInTheDocument();
	});

	it("keeps each series' colour whatever the order", () => {
		const { container } = renderInApp(
			<BreakdownBar segments={[...segments].reverse()} />,
		);
		const first = container.querySelector('[role="img"] > div') as HTMLElement;
		expect(first.className).toContain("bg-chart-pcb");
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<BreakdownBar
				caption="Where your RM 5,000.00 goes"
				segments={segments}
			/>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
