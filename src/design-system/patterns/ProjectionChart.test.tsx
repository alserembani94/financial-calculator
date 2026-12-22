import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { CHART } from "#/map/wording";
import * as mapMs from "#/map/wording.ms";
import { renderInApp, renderInLang } from "../test/render";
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
	// Your map's words, without its "about": the chart reads out whatever the caller gives.
	tableColumns: CHART.table.columns,
	readerLabel: CHART.reader,
	ageLabel: CHART.age,
	reading: (reading) => CHART.reading(reading, false),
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

	it("puts the mark age and the last age in the table even off the 5s, and no age outside the path", () => {
		const ages = () =>
			screen.getAllByRole("rowheader").map((cell) => cell.textContent);
		const { rerender } = renderInApp(
			<ProjectionChart
				{...props}
				points={path(32).slice(0, -2)}
				markAge={57}
			/>,
		);
		expect(ages()).toEqual(["32", "35", "40", "45", "50", "55", "57", "58"]);
		rerender(<ProjectionChart {...props} points={path(56)} />);
		expect(ages()).toEqual(["56", "60"]);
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
		// A mouse moving with a button down is React Aria's drag, not a hover.
		fireEvent.pointerMove(track as HTMLElement, {
			pointerType: "mouse",
			buttons: 1,
			clientX: 400,
		});
		expect(screen.getByRole("slider")).toHaveValue("45");
		// A touch moving across the plot doesn't read: it may be scrolling the page.
		fireEvent.pointerMove(track as HTMLElement, {
			pointerType: "touch",
			buttons: 0,
			clientX: 100,
		});
		expect(screen.getByRole("slider")).toHaveValue("45");
	});

	it("lets a vertical swipe scroll the page, and puts the reader back when the browser takes it", () => {
		renderInApp(<ProjectionChart {...props} />);
		const track = document.querySelector('[data-slot="track"]') as HTMLElement;
		expect(track.style.touchAction).toBe("pan-y");
		vi.spyOn(track, "getBoundingClientRect").mockReturnValue(
			DOMRect.fromRect({ x: 100, y: 0, width: 300, height: 200 }),
		);
		const touch = { pointerType: "touch", pointerId: 7, clientX: 250 };
		// A tap reads where it lands.
		fireEvent.pointerDown(track, touch);
		fireEvent.pointerUp(track, touch);
		expect(screen.getByRole("slider")).toHaveValue("45");
		// A swipe the browser turns into a scroll cancels the pointer: back to 45, not 36.
		fireEvent.pointerDown(track, { ...touch, pointerId: 8, clientX: 160 });
		expect(screen.getByRole("slider")).toHaveValue("36");
		fireEvent.pointerCancel(track, { ...touch, pointerId: 8 });
		expect(screen.getByRole("slider")).toHaveValue("45");
		// And the track still reads the next tap.
		fireEvent.pointerDown(track, { ...touch, pointerId: 9, clientX: 400 });
		fireEvent.pointerUp(track, { ...touch, pointerId: 9 });
		expect(screen.getByRole("slider")).toHaveValue("60");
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
		await user.keyboard("{End}");
		rerender(<ProjectionChart {...props} points={path(40).slice(0, -2)} />);
		expect(screen.getByRole("slider")).toHaveValue("58");
	});

	it("draws each line through its points, the band from high down to low, and the tiers at their amounts", () => {
		// Plot top: the Enhanced tier, RM 1.3m, with 15% headroom: RM 1,495,000 is y 0.
		const { container } = renderInApp(<ProjectionChart {...props} />);
		const d = (selector: string) =>
			container.querySelector(selector)?.getAttribute("d") ?? "";
		const median = d('[data-line="median"]');
		expect(median.startsWith("M0,96.99 L3.33,")).toBe(true);
		expect(median).toContain(" L50,81.94 ");
		expect(median.endsWith(" L100,66.89")).toBe(true);
		expect(d('[data-line="low"]').endsWith(" L100,76.92")).toBe(true);
		const high = d('[data-line="high"]');
		expect(high.endsWith(" L100,56.86")).toBe(true);
		const band = d(".fill-chart-projection-band");
		expect(band.startsWith(`${high} L100,76.92 L96.67,77.59 `)).toBe(true);
		expect(band.endsWith(" L0,96.99 Z")).toBe(true);
		const tiers = [...container.querySelectorAll("[stroke-dasharray]")];
		expect(tiers.map((tier) => tier.getAttribute("d"))).toEqual([
			"M0,81.94 L100,81.94",
			"M0,56.52 L100,56.52",
			"M0,13.04 L100,13.04",
		]);
		// Labels that don't overlap sit on their lines.
		const labelTop = (name: string) => screen.getByText(name).style.top;
		expect(labelTop("Basic RM 270k")).toBe("81.94%");
		expect(labelTop("Adequate RM 650k")).toBe("56.52%");
		expect(labelTop("Enhanced RM 1.3m")).toBe("13.04%");
		// The end dots sit at the last age's figures.
		const dot = (key: string) =>
			(container.querySelector(`[data-end-dot="${key}"]`) as HTMLElement).style;
		expect([dot("low").top, dot("median").top, dot("high").top]).toEqual([
			"76.92%",
			"66.89%",
			"56.86%",
		]);
		expect(dot("median").left).toBe("100%");
		expect(d("[data-mark]")).toBe("M83.33,0 L83.33,100");
	});

	it("draws in the chart's tokens: lines and band in the projection colour, rules in line-neutral, 8px ringed dots", () => {
		const { container } = renderInApp(<ProjectionChart {...props} />);
		const classes = (element: Element | null) =>
			(element?.getAttribute("class") ?? "").split(" ");
		for (const key of ["low", "median", "high"]) {
			expect(
				classes(container.querySelector(`[data-line="${key}"]`)),
			).toContain("stroke-chart-projection");
			expect(
				classes(container.querySelector(`[data-end-dot="${key}"]`)),
			).toEqual(
				expect.arrayContaining([
					"size-0",
					"border-4",
					"border-chart-projection",
					"ring-2",
					"ring-surface-elevated",
				]),
			);
		}
		expect(
			container.querySelectorAll(".fill-chart-projection-band"),
		).toHaveLength(1);
		// The 55 rule and the baseline.
		expect(container.querySelectorAll(".stroke-line-neutral")).toHaveLength(2);
		expect(classes(container.querySelector("[data-mark]"))).toContain(
			"stroke-line-neutral",
		);
		// Forced colours map these roles inside the chart only (styles.css).
		expect(container.firstElementChild).toHaveAttribute(
			"data-chart",
			"projection",
		);
	});

	it("defines the projection tokens and maps them to system colours under forced colours, inside the chart only", () => {
		const css = readFileSync(
			join(import.meta.dirname, "../../styles.css"),
			"utf8",
		).replace(/\s+/g, " ");
		expect(css).toContain(
			"--app-chart-projection: var(--app-chart-epf); --app-chart-projection-band: color-mix(in srgb, var(--app-chart-projection) 18%, transparent);",
		);
		expect(css).toContain(
			"--color-chart-projection: var(--app-chart-projection); --color-chart-projection-band: var(--app-chart-projection-band);",
		);
		expect(css).toContain(
			'@media (forced-colors: active) { [data-chart="projection"] { --app-chart-projection: CanvasText; --app-chart-projection-band: color-mix(in srgb, CanvasText 18%, transparent); --app-content-tertiary: GrayText; --app-line-neutral: GrayText; } }',
		);
		// Nothing else under forced colours remaps a role app-wide.
		expect(css).not.toMatch(/forced-colors: active\) \{ :root/);
		// The draw-in and the fade play once.
		expect(css).toMatch(/--animate-chart-draw: chart-draw [^;]* 1 backwards;/);
		expect(css).toMatch(/--animate-chart-dot: chart-dot [^;]* 1 backwards;/);
	});

	it("keeps the axis labels out of the accessibility tree, and takes the caller's end label", () => {
		renderInApp(<ProjectionChart {...props} endLabel="60 tahun" />);
		for (const text of ["Now, 30", "60 tahun"])
			expect(screen.getByText(text).closest('[aria-hidden="true"]')).not.toBe(
				null,
			);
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
		for (const from of [55, 56]) {
			rerender(
				<ProjectionChart
					{...props}
					points={path(from)}
					startLabel={`Now, ${from}`}
				/>,
			);
			expect(container.querySelectorAll("[data-mark]")).toHaveLength(0);
			expect(
				screen.queryAllByText("55").filter((label) => !label.closest("table")),
			).toEqual([]);
		}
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
		// A label is 1.125rem of the 13rem plot: about 8.7% apart at least.
		expect(basic - adequate).toBeGreaterThanOrEqual(112.5 / 13 - 0.01);
		expect(adequate - enhanced).toBeGreaterThanOrEqual(112.5 / 13 - 0.01);
	});

	it("makes room for a label that wraps its amount under its name (QA112-1)", () => {
		// The browser lays out a 16px caption line with 2px below it; here the Enhanced label
		// wraps onto two lines and the others stay on one.
		const real = window.getComputedStyle;
		const style = vi
			.spyOn(window, "getComputedStyle")
			.mockImplementation((element, pseudo) =>
				element instanceof HTMLElement &&
				element.hasAttribute("data-tier-label")
					? ({
							lineHeight: "16px",
							paddingBottom: "2px",
						} as CSSStyleDeclaration)
					: real(element, pseudo),
			);
		const box = vi
			.spyOn(HTMLElement.prototype, "getBoundingClientRect")
			.mockImplementation(function (this: HTMLElement) {
				const lines = this.textContent?.startsWith("Enhanced") ? 2 : 1;
				return { height: lines * 16 + 2 } as DOMRect;
			});
		try {
			const { container } = renderInApp(<ProjectionChart {...props} />);
			const top = (name: string) => screen.getByText(name).style.top;
			// More headroom, so the two lines stay inside the plot: 2.125rem of 13rem is 16.35%.
			expect(top("Enhanced RM 1.3m")).toBe("16.35%");
			expect(
				container.querySelectorAll("[stroke-dasharray]")[2]?.getAttribute("d"),
			).toBe("M0,16.35 L100,16.35");
			// The labels below it, on one line, sit on their lines.
			expect(top("Basic RM 270k")).toBe("82.63%");
			expect(top("Adequate RM 650k")).toBe("58.17%");
		} finally {
			style.mockRestore();
			box.mockRestore();
		}
	});

	it("stacks a label above one that wraps by both its lines", () => {
		const real = window.getComputedStyle;
		const style = vi
			.spyOn(window, "getComputedStyle")
			.mockImplementation((element, pseudo) =>
				element instanceof HTMLElement &&
				element.hasAttribute("data-tier-label")
					? ({
							lineHeight: "16px",
							paddingBottom: "2px",
						} as CSSStyleDeclaration)
					: real(element, pseudo),
			);
		const box = vi
			.spyOn(HTMLElement.prototype, "getBoundingClientRect")
			.mockImplementation(function (this: HTMLElement) {
				const lines = this.textContent?.startsWith("Basic") ? 2 : 1;
				return { height: lines * 16 + 2 } as DOMRect;
			});
		try {
			// Tiers close together, so each label above is pushed up by the one below.
			renderInApp(
				<ProjectionChart
					{...props}
					tiers={[
						{ label: "Basic RM 270k", amount: 27_000_000 },
						{ label: "Adequate RM 280k", amount: 28_000_000 },
					]}
				/>,
			);
			const top = (name: string) =>
				Number.parseFloat(screen.getByText(name).style.top);
			expect(top("Basic RM 270k") - top("Adequate RM 280k")).toBeCloseTo(
				212.5 / 13,
				1,
			);
		} finally {
			style.mockRestore();
			box.mockRestore();
		}
	});

	it("watches its labels' sizes once, and again only when the labels change", () => {
		const watching: { observed: Element[]; disconnected: boolean }[] = [];
		vi.stubGlobal(
			"ResizeObserver",
			class {
				state = { observed: [] as Element[], disconnected: false };
				constructor() {
					watching.push(this.state);
				}
				observe(target: Element) {
					this.state.observed.push(target);
				}
				unobserve() {}
				disconnect() {
					this.state.disconnected = true;
				}
			},
		);
		const live = () => watching.filter((each) => !each.disconnected);
		try {
			const { rerender } = renderInApp(<ProjectionChart {...props} />);
			// The plot and its three labels. Strict Mode mounts twice, and lets the first one go (#500).
			expect(live()).toHaveLength(1);
			expect(live()[0]?.observed).toHaveLength(4);
			const [first] = live();
			const made = watching.length;
			// Reading another age re-renders, and the observer stays.
			fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowLeft" });
			rerender(<ProjectionChart {...props} />);
			expect(watching).toHaveLength(made);
			// New labels: a new observer for them, and the old one let go.
			rerender(<ProjectionChart {...props} tiers={props.tiers.slice(0, 2)} />);
			expect(first?.disconnected).toBe(true);
			expect(live()).toHaveLength(1);
			expect(live()[0]?.observed).toHaveLength(3);
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it("draws in and slides only with motion allowed", () => {
		const { container } = renderInApp(<ProjectionChart {...props} />);
		const classes = (selector: string) =>
			[...container.querySelectorAll(selector)].flatMap((element) =>
				(element.getAttribute("class") ?? "").split(" "),
			);
		expect(classes("[data-lines]")).toContain("motion-safe:animate-chart-draw");
		expect(classes("[data-end-dots]")).toContain(
			"motion-safe:animate-chart-dot",
		);
		// The drawing's own motion (draw-in, fades, sliding paths, dots and labels) is all motion-safe.
		const motion = classes("[role=img], [role=img] *").filter((c) =>
			/animate|transition|duration|ease/.test(c),
		);
		expect(motion.length).toBeGreaterThan(0);
		expect(motion.filter((c) => !c.startsWith("motion-safe:"))).toEqual([]);
		// Dots and labels slide only where the paths can (CSS `d`), so they never glide while
		// the paths jump.
		for (const c of [classes("[data-end-dot]"), classes("[data-tier-label]")])
			expect(c).toContain(
				"motion-safe:supports-[d:path('M0_0')]:transition-[top]",
			);
	});

	it("makes new end dots when the path gains or loses points, so they jump with the lines", () => {
		const { container, rerender } = renderInApp(<ProjectionChart {...props} />);
		const dot = () => container.querySelector('[data-end-dot="median"]');
		const before = dot();
		const richer = path(30).map((point) => ({
			...point,
			median: point.median * 2,
		}));
		rerender(<ProjectionChart {...props} points={richer} />);
		// Same number of points: the same dot, free to slide.
		expect(dot()).toBe(before);
		rerender(<ProjectionChart {...props} points={path(52)} />);
		expect(dot()).not.toBe(before);
	});

	it("never changes the caller's data", () => {
		const frozen = Object.freeze(
			path(30).map((point) => Object.freeze({ ...point })),
		);
		const tiers = Object.freeze(
			[...props.tiers].reverse().map((tier) => Object.freeze({ ...tier })),
		);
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

describe("ProjectionChart in Malay (#112)", () => {
	// Your map's Malay chart words on a Malay page: the chart has no words of its own.
	const { CHART: MS } = mapMs;
	const lines = MS.lines({ low: 520, median: 590, high: 690 });
	const malay: ProjectionChartProps = {
		...props,
		tiers: [
			{ label: MS.tiers.basic(27_000_000), amount: 27_000_000 },
			{ label: MS.tiers.adequate(65_000_000), amount: 65_000_000 },
			{ label: MS.tiers.enhanced(130_000_000), amount: 130_000_000 },
		],
		label: MS.label(30),
		startLabel: MS.start(30),
		lineLabels: lines,
		tableCaption: MS.table.caption,
		tableColumns: MS.table.columns,
		readerLabel: MS.reader,
		ageLabel: MS.age,
		reading: (reading) => MS.reading(reading, reading.age > 30),
	};

	it("reads its name, age reader, figures and table in Malay", async () => {
		const user = userEvent.setup();
		const { container } = renderInLang("ms", <ProjectionChart {...malay} />);
		expect(screen.getByRole("img")).toHaveAccessibleName(
			"Simpanan persaraan KWSP anda dari umur 30 hingga 60, dalam nilai wang hari ini",
		);
		expect(screen.getByText("Umur sekarang, 30")).toBeInTheDocument();
		expect(
			[...container.querySelectorAll("[data-tier-label]")].map(
				(label) => label.textContent,
			),
		).toEqual([
			`Asas RM${nbsp}270${nbsp}ribu`,
			`Mencukupi RM${nbsp}650${nbsp}ribu`,
			`Dipertingkat RM${nbsp}1.3${nbsp}juta`,
		]);
		expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(
			["Dividen rendah, 5.20%", "Median, 5.90%", "Tinggi, 6.90%"],
		);
		const reader = screen.getByRole("slider", { name: "Umur" });
		expect(reader).toHaveAttribute(
			"aria-valuetext",
			`Umur 60: rendah lebih kurang RM${nbsp}345,000, median lebih kurang RM${nbsp}495,000, tinggi lebih kurang RM${nbsp}645,000`,
		);
		expect(screen.getByText("Umur 60")).toBeInTheDocument();
		await user.tab();
		await user.keyboard("{Home}");
		expect(reader).toHaveAttribute(
			"aria-valuetext",
			`Umur 30: rendah RM${nbsp}45,000, median RM${nbsp}45,000, tinggi RM${nbsp}45,000`,
		);
		const table = screen.getByRole("table", {
			name: "Simpanan persaraan KWSP mengikut umur, dalam nilai wang hari ini",
		});
		expect(
			within(table)
				.getAllByRole("columnheader")
				.map((cell) => cell.textContent),
		).toEqual(["Umur", "Rendah", "Median", "Tinggi"]);
		expect(await axe(container)).toHaveNoViolations();
	});
});

describe("drawn unrounded, shown rounded; the amount to compare with; no mark (#318)", () => {
	it("draws the lines from `points` and reads out `shownPoints` (QA318-3)", () => {
		const drawn = path(30).map((p, i) =>
			i === 0 ? p : { ...p, median: p.median + 123_456 },
		);
		const { container } = renderInApp(
			<ProjectionChart
				{...props}
				points={drawn}
				shownPoints={path(30)}
				hiddenTable
			/>,
		);
		const median = container.querySelector('[data-line="median"]');
		const plain = renderInApp(<ProjectionChart {...props} />).container;
		expect(median?.getAttribute("d")).not.toBe(
			plain.querySelector('[data-line="median"]')?.getAttribute("d"),
		);
		// The reader and the table show the shown figures.
		expect(
			container
				.querySelector('[data-figure="median"]')
				?.getAttribute("data-sen"),
		).toBe(String(path(30)[30].median));
		const rows = (
			container.querySelector("table") as HTMLElement
		).querySelectorAll("tbody tr");
		expect(rows[rows.length - 1].textContent).toBe(
			`60RM${nbsp}345,000RM${nbsp}495,000RM${nbsp}645,000`,
		);
	});

	it("an amount above the scale: no line, its label at the top, and the scale as without it (CR318-9)", () => {
		const { container } = renderInApp(
			<ProjectionChart
				{...props}
				tierPlacement="end"
				compare={{
					label: "Your amount, above the chart",
					amount: 10_000_000_000,
					above: true,
				}}
			/>,
		);
		const plain = renderInApp(
			<ProjectionChart {...props} tierPlacement="end" />,
		).container;
		expect(container.querySelector("[data-compare-line]")).toBeNull();
		const label = container.querySelector(
			"[data-compare-label]",
		) as HTMLElement;
		expect(label.textContent).toBe("Your amount, above the chart");
		expect(label.style.top).toBe("0%");
		expect(
			container.querySelector('[data-line="median"]')?.getAttribute("d"),
		).toBe(plain.querySelector('[data-line="median"]')?.getAttribute("d"));
	});

	it("with no mark age, no rule and no mark label", () => {
		const { container } = renderInApp(
			<ProjectionChart {...props} markAge={undefined} />,
		);
		expect(container.querySelector("[data-mark]")).toBeNull();
		expect(screen.queryAllByText("55")).toHaveLength(1);
	});
});
