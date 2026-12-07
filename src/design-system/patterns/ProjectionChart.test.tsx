import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import {
	ProjectionChart,
	type ProjectionChartProps,
	type ProjectionPoint,
} from "./ProjectionChart";

const nbsp = "\u00a0";

/** A straight path from 30 to 60, so every figure below can be worked out by hand. */
const path = (from: number): ProjectionPoint[] =>
	Array.from({ length: 61 - from }, (_, i) => ({
		age: from + i,
		low: 4_500_000 + i * 1_000_000,
		median: 4_500_000 + i * 1_500_000,
		high: 4_500_000 + i * 2_000_000,
	}));

const props: ProjectionChartProps = {
	points: path(30),
	markAge: 55,
	tiers: [
		{ label: "Basic RM 270k", amount: 27_000_000 },
		{ label: "Adequate RM 650k", amount: 65_000_000 },
		{ label: "Enhanced RM 1.3m", amount: 130_000_000 },
	],
	label: "Your EPF retirement savings from age 30 to 60, in today's ringgit",
	startLabel: "Now, 30",
	lineLabels: {
		low: "Low dividend, 5.20%",
		median: "Median, 5.90%",
		high: "High, 6.90%",
	},
	tableCaption: "EPF retirement savings by age, in today's ringgit",
};

describe("ProjectionChart", () => {
	it("is one image named by the caller", () => {
		renderInApp(<ProjectionChart {...props} />);
		expect(screen.getAllByRole("img")).toHaveLength(1);
		expect(screen.getByRole("img")).toHaveAccessibleName(
			"Your EPF retirement savings from age 30 to 60, in today's ringgit",
		);
	});

	it("has a table by age: the start, every 5 years, 55 and 60", () => {
		renderInApp(<ProjectionChart {...props} points={path(32)} />);
		const table = screen.getByRole("table", {
			name: "EPF retirement savings by age, in today's ringgit",
		});
		const rows = within(table)
			.getAllByRole("row")
			.map((row) =>
				[...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
			);
		expect(rows).toEqual([
			["Age", "Low", "Median", "High"],
			["32", `RM${nbsp}45,000`, `RM${nbsp}45,000`, `RM${nbsp}45,000`],
			["35", `RM${nbsp}75,000`, `RM${nbsp}90,000`, `RM${nbsp}105,000`],
			["40", `RM${nbsp}125,000`, `RM${nbsp}165,000`, `RM${nbsp}205,000`],
			["45", `RM${nbsp}175,000`, `RM${nbsp}240,000`, `RM${nbsp}305,000`],
			["50", `RM${nbsp}225,000`, `RM${nbsp}315,000`, `RM${nbsp}405,000`],
			["55", `RM${nbsp}275,000`, `RM${nbsp}390,000`, `RM${nbsp}505,000`],
			["60", `RM${nbsp}325,000`, `RM${nbsp}465,000`, `RM${nbsp}605,000`],
		]);
		expect(within(table).getAllByRole("columnheader")).toHaveLength(4);
		expect(within(table).getAllByRole("rowheader")).toHaveLength(7);
	});

	it("reads the three figures at any age from the keyboard, starting at the last age", async () => {
		const user = userEvent.setup();
		renderInApp(<ProjectionChart {...props} />);
		const reader = screen.getByRole("slider", { name: "Age" });
		const readout = () =>
			[...document.querySelectorAll('[data-slot="reading"]')].map(
				(figure) => figure.textContent,
			);
		expect(reader).toHaveAttribute(
			"aria-valuetext",
			`Age 60: low RM${nbsp}345,000, median RM${nbsp}495,000, high RM${nbsp}645,000`,
		);
		expect(screen.getByText("Age 60")).toBeInTheDocument();
		expect(readout()).toEqual([
			`RM${nbsp}345,000`,
			`RM${nbsp}495,000`,
			`RM${nbsp}645,000`,
		]);

		await user.tab();
		expect(reader).toHaveFocus();
		await user.keyboard("{ArrowLeft}");
		expect(reader).toHaveValue("59");
		expect(reader).toHaveAttribute(
			"aria-valuetext",
			`Age 59: low RM${nbsp}335,000, median RM${nbsp}480,000, high RM${nbsp}625,000`,
		);
		expect(screen.getByText("Age 59")).toBeInTheDocument();
		expect(readout()).toEqual([
			`RM${nbsp}335,000`,
			`RM${nbsp}480,000`,
			`RM${nbsp}625,000`,
		]);

		await user.keyboard("{Home}");
		expect(reader).toHaveAttribute(
			"aria-valuetext",
			`Age 30: low RM${nbsp}45,000, median RM${nbsp}45,000, high RM${nbsp}45,000`,
		);
		await user.keyboard("{End}");
		expect(reader).toHaveValue("60");
		expect(reader).toHaveAttribute("min", "30");
		expect(reader).toHaveAttribute("max", "60");
	});

	it("names each figure under the chart with its line's label", () => {
		renderInApp(<ProjectionChart {...props} />);
		const terms = screen.getAllByRole("term").map((term) => term.textContent);
		expect(terms).toEqual([
			"Low dividend, 5.20%",
			"Median, 5.90%",
			"High, 6.90%",
		]);
	});

	it("announces in the caller's words", async () => {
		const user = userEvent.setup();
		renderInApp(
			<ProjectionChart
				{...props}
				readerLabel="Umur"
				reading={({ age, low, median, high }) =>
					`Umur ${age}: rendah ${low}, median ${median}, tinggi ${high}`
				}
			/>,
		);
		const reader = screen.getByRole("slider", { name: "Umur" });
		await user.tab();
		await user.keyboard("{ArrowLeft}");
		expect(reader).toHaveAttribute(
			"aria-valuetext",
			`Umur 59: rendah RM${nbsp}335,000, median RM${nbsp}480,000, tinggi RM${nbsp}625,000`,
		);
	});

	it("follows a mouse across the plot without a press", () => {
		renderInApp(<ProjectionChart {...props} />);
		const track = document.querySelector('[data-slot="track"]');
		vi.spyOn(track as HTMLElement, "getBoundingClientRect").mockReturnValue(
			DOMRect.fromRect({ x: 100, y: 0, width: 300, height: 200 }),
		);
		fireEvent.pointerMove(track as HTMLElement, {
			pointerType: "mouse",
			buttons: 0,
			clientX: 250,
		});
		expect(screen.getByRole("slider")).toHaveValue("45");
		expect(screen.getByText("Age 45")).toBeInTheDocument();
		// A touch moving across the plot doesn't read: it may be scrolling the page.
		fireEvent.pointerMove(track as HTMLElement, {
			pointerType: "touch",
			buttons: 0,
			clientX: 100,
		});
		expect(screen.getByRole("slider")).toHaveValue("45");
	});

	it("keeps the age read when the data changes, inside the new range", async () => {
		const user = userEvent.setup();
		const { rerender } = renderInApp(<ProjectionChart {...props} />);
		await user.tab();
		await user.keyboard("{Home}{ArrowRight}{ArrowRight}");
		expect(screen.getByRole("slider")).toHaveValue("32");
		rerender(<ProjectionChart {...props} points={path(31)} />);
		expect(screen.getByRole("slider")).toHaveValue("32");
		rerender(<ProjectionChart {...props} points={path(40)} />);
		expect(screen.getByRole("slider")).toHaveValue("40");
		expect(screen.getByRole("slider")).toHaveAttribute("min", "40");
	});

	it("draws the median at 2px, low and high at 1px, and tiers as labelled 1px dashes", () => {
		const { container } = renderInApp(<ProjectionChart {...props} />);
		const width = (line: string) =>
			container
				.querySelector(`[data-line="${line}"]`)
				?.getAttribute("stroke-width");
		expect([width("low"), width("median"), width("high")]).toEqual([
			"1",
			"2",
			"1",
		]);
		const tiers = container.querySelectorAll("[stroke-dasharray]");
		expect(tiers).toHaveLength(3);
		for (const tier of tiers) {
			expect(tier.getAttribute("stroke-dasharray")).toBe("4 4");
			expect(tier.getAttribute("stroke-width")).toBe("1");
			expect(tier.getAttribute("class")).toContain("stroke-content-tertiary");
		}
		for (const name of [
			"Basic RM 270k",
			"Adequate RM 650k",
			"Enhanced RM 1.3m",
		]) {
			expect(screen.getByText(name).className).toContain(
				"text-content-secondary",
			);
		}
		const drawn = (text: string) =>
			screen.getAllByText(text).filter((label) => !label.closest("table"));
		expect(drawn("Now, 30")).toHaveLength(1);
		expect(drawn("55")).toHaveLength(1);
		expect(drawn("60")).toHaveLength(1);
		expect(container.querySelectorAll("[data-end-dot]")).toHaveLength(3);
	});

	it("marks 55 only when it falls inside the path", () => {
		const { container, rerender } = renderInApp(<ProjectionChart {...props} />);
		expect(container.querySelectorAll("[data-mark]")).toHaveLength(1);
		rerender(
			<ProjectionChart {...props} points={path(56)} startLabel="Now, 56" />,
		);
		expect(container.querySelectorAll("[data-mark]")).toHaveLength(0);
		expect(
			screen.queryAllByText("55").filter((label) => !label.closest("table")),
		).toEqual([]);
	});

	it("stacks tier labels that would overlap, keeping each line where it is", () => {
		const huge = path(30).map((point) => ({
			...point,
			high: point.high * 40,
		}));
		renderInApp(<ProjectionChart {...props} points={huge} />);
		const top = (name: string) =>
			Number.parseFloat((screen.getByText(name) as HTMLElement).style.top);
		const basic = top("Basic RM 270k");
		const adequate = top("Adequate RM 650k");
		const enhanced = top("Enhanced RM 1.3m");
		// A label is 1rem of the 13rem plot: about 7.7% apart at least.
		expect(basic - adequate).toBeGreaterThanOrEqual(100 / 13 - 0.01);
		expect(adequate - enhanced).toBeGreaterThanOrEqual(100 / 13 - 0.01);
	});

	it("draws in and slides only with motion allowed", () => {
		const { container } = renderInApp(<ProjectionChart {...props} />);
		const classes = (selector: string) =>
			[...container.querySelectorAll(selector)].flatMap((element) =>
				(element.getAttribute("class") ?? "").split(" "),
			);
		expect(classes("[data-lines]")).toContain("motion-safe:animate-chart-draw");
		// The drawing's own motion (draw-in, fades, sliding paths) is all motion-safe.
		const svgMotion = classes("svg, svg *").filter((c) =>
			/animate|transition|duration|ease/.test(c),
		);
		expect(svgMotion.length).toBeGreaterThan(0);
		expect(svgMotion.filter((c) => !c.startsWith("motion-safe:"))).toEqual([]);
		// Dots and labels slide with a transition that less motion turns off.
		for (const c of [classes("[data-end-dot]"), classes("[data-tier-label]")]) {
			expect(c).toContain("transition-[top]");
			expect(c).toContain("motion-reduce:transition-none");
		}
	});

	it("never changes the caller's data", () => {
		const frozen = Object.freeze(
			path(30).map((point) => Object.freeze({ ...point })),
		);
		const tiers = Object.freeze([...props.tiers].reverse());
		expect(() =>
			renderInApp(
				<ProjectionChart
					{...props}
					points={frozen as ProjectionPoint[]}
					tiers={tiers as ProjectionChartProps["tiers"]}
				/>,
			),
		).not.toThrow();
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(<ProjectionChart {...props} />);
		expect(await axe(container)).toHaveNoViolations();
	});
});
