// Tile, TileFigure, BentoGrid and SplitBar (#419), and ContourLines' corner and BenchmarkScale's
// unlabelled band: what a person or screen reader gets. Container-query sizes are classes here
// (happy-dom applies no CSS); the e2e checks what shows at each width.

import { screen, within } from "@testing-library/react";
import { Briefcase, Wallet } from "lucide-react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { ContourLines } from "../brand/ContourLines";
import { renderInApp } from "../test/render";
import { BenchmarkScale } from "./BenchmarkScale";
import { BentoGrid, type BentoPlace } from "./BentoGrid";
import { SplitBar } from "./SplitBar";
import { Tile, TileFigure } from "./Tile";

const norm = (value: string | null | undefined) =>
	(value ?? "").replace(/\s+/g, " ").trim();
/** A node's text as it reads, each block and span apart from the next. */
const read = (node: Element | null) => {
	const copy = node?.cloneNode(true) as Element | undefined;
	for (const part of copy?.querySelectorAll("p, div, span, h2, a") ?? [])
		part.append(" ");
	return norm(copy?.textContent);
};

describe("Tile", () => {
	it("is a heading whose link opens the page, described by its See line, with the figure, unit and line", async () => {
		const { container } = renderInApp(
			<Tile
				title="Take-home"
				icon={Briefcase}
				href="/salary"
				see="See Salary"
				figure={<TileFigure unit="a month">RM{"\u00a0"}4,268.20</TileFigure>}
				line="From RM 5,000.00 gross"
			/>,
		);
		const heading = screen.getByRole("heading", {
			level: 2,
			name: "Take-home",
		});
		const link = within(heading).getByRole("link", { name: "Take-home" });
		expect(link).toHaveAttribute("href", "/salary");
		expect(link).toHaveAccessibleDescription("See Salary");
		// The icon is decoration; the See line is read as the link's description, not again.
		expect(
			heading.querySelector("svg")?.closest("[aria-hidden]"),
		).not.toBeNull();
		expect(screen.getByText("See Salary").closest("p")).toHaveAttribute(
			"aria-hidden",
			"true",
		);
		const figure = screen.getByText(/4,268\.20/).closest("p") as HTMLElement;
		// RM and the amount kept together; the unit after a space it may wrap at.
		expect(figure.textContent).toBe("RM\u00a04,268.20 a month");
		expect(figure.className).toContain("wrap-anywhere");
		expect(screen.getByText("From RM 5,000.00 gross")).toBeInTheDocument();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("draws the focus ring around the whole tile, and the link covers it", () => {
		const { container } = renderInApp(
			<Tile title="Take-home" icon={Briefcase} href="/salary" />,
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.className).toContain("has-[a:focus-visible]:outline-2");
		expect(screen.getByRole("link").className).toContain("after:inset-0");
		// The header isn't positioned, so the link's ::after reaches the tile, which is.
		expect(root.className).toMatch(/(^| )relative( |$)/);
		const header = root.firstElementChild as HTMLElement;
		expect(header.className).not.toMatch(/(^| )(relative|absolute)( |$)/);
	});

	it("plain: no contour lines, no dashed edge", () => {
		const { container } = renderInApp(
			<Tile title="Take-home" icon={Briefcase} href="/salary" />,
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.dataset.tileVariant).toBe("plain");
		expect(container.querySelector("svg[data-placement]")).toBeNull();
		expect(root.className).not.toContain("border-dashed");
	});

	it("hero: the accent surface, and contour lines in their own column, from tile-lg only, never in the text's", () => {
		const { container } = renderInApp(
			<Tile
				variant="hero"
				title="Left after commitments"
				icon={Wallet}
				href="/commitments"
				figure={<TileFigure size="hero">RM 2,113.37</TileFigure>}
				line="From RM 4,268.20 take-home"
			/>,
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.className).toContain("bg-surface-accent");
		const header = root.firstElementChild as HTMLElement;
		expect(header.className).toContain("@tile-lg/tile:grid-cols-");
		const lines = container.querySelector("[data-contour]") as HTMLElement;
		expect(lines.className).toContain("hidden");
		expect(lines.className).toContain("@tile-lg/tile:block");
		expect(lines.className).toContain("col-start-2");
		// Spanning the title, the figure and the line.
		expect(lines.style.gridRow).toBe("1 / span 3");
		expect(lines.querySelector("svg")).toHaveAttribute(
			"data-placement",
			"corner",
		);
		// Every piece of text sits in the first column.
		for (const text of [...header.children].filter((el) => el !== lines))
			expect(text.className).toContain("col-start-1");
		// The hero figure steps up as the tile widens.
		const figure = screen.getByText("RM 2,113.37").closest("p") as HTMLElement;
		expect(figure.className).toContain("text-title-md");
		expect(figure.className).toContain("@tile-sm/tile:text-title-lg");
		expect(figure.className).toContain("@tile-md/tile:text-amount-hero");
	});

	it("hero without a line: the lines span the title and the figure", () => {
		const { container } = renderInApp(
			<Tile
				variant="hero"
				title="Left after commitments"
				icon={Wallet}
				href="/commitments"
				figure={<TileFigure size="hero">RM 2,113.37</TileFigure>}
			/>,
		);
		expect(
			(container.querySelector("[data-contour]") as HTMLElement).style.gridRow,
		).toBe("1 / span 2");
	});

	it("prompt: a dashed edge in the 3:1 mark ink, its line and its link", async () => {
		const { container } = renderInApp(
			<Tile
				variant="prompt"
				title="Net worth"
				icon={Wallet}
				href="/what-you-own"
				see="See What you own"
				line="Add what you own to see this."
			/>,
		);
		const root = container.querySelector("[data-tile-variant]") as HTMLElement;
		expect(root.className).toContain("border-dashed");
		expect(root.className).toContain("border-line-mark");
		expect(container.querySelector("[data-contour]")).toBeNull();
		expect(screen.getByRole("link", { name: "Net worth" })).toHaveAttribute(
			"href",
			"/what-you-own",
		);
		expect(read(root)).toBe(
			"Net worth Add what you own to see this. See What you own →",
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("takes heading level 3", () => {
		renderInApp(
			<Tile
				title="Take-home"
				icon={Briefcase}
				href="/salary"
				headingLevel={3}
			/>,
		);
		expect(
			screen.getByRole("heading", { level: 3, name: "Take-home" }),
		).toBeInTheDocument();
	});
});

const at = (row: number, col: number, w: number, h: number): BentoPlace => ({
	row,
	col,
	w,
	h,
});

describe("BentoGrid", () => {
	it("is a list of its tiles in order, each placed at every column count with custom properties", async () => {
		const { container } = renderInApp(
			<BentoGrid
				aria-label="Overview"
				items={[
					{
						id: "a",
						at: {
							1: at(0, 0, 1, 2),
							2: at(0, 0, 2, 2),
							3: at(0, 0, 2, 2),
							4: at(0, 0, 2, 2),
						},
						children: <Tile title="A" icon={Wallet} href="/a" />,
					},
					{
						id: "b",
						at: {
							1: at(2, 0, 1, 1),
							2: at(2, 1, 1, 1),
							3: at(0, 2, 1, 1),
							4: at(0, 3, 1, 1),
						},
						children: <Tile title="B" icon={Wallet} href="/b" />,
					},
				]}
			/>,
		);
		const list = screen.getByRole("list", { name: "Overview" });
		const items = within(list).getAllByRole("listitem");
		expect(items.map((li) => li.dataset.tile)).toEqual(["a", "b"]);
		const vars = (li: HTMLElement) =>
			[1, 2, 3, 4].map(
				(n) =>
					`${li.style.getPropertyValue(`--bento-col-${n}`)} | ${li.style.getPropertyValue(`--bento-row-${n}`)}`,
			);
		expect(vars(items[0])).toEqual([
			"1 / span 1 | 1 / span 2",
			"1 / span 2 | 1 / span 2",
			"1 / span 2 | 1 / span 2",
			"1 / span 2 | 1 / span 2",
		]);
		expect(vars(items[1])).toEqual([
			"1 / span 1 | 3 / span 1",
			"2 / span 1 | 3 / span 1",
			"3 / span 1 | 1 / span 1",
			"4 / span 1 | 1 / span 1",
		]);
		// Each count's place is picked by the grid's own width.
		for (const n of [2, 3, 4])
			expect(items[0].className).toContain(
				`@bento-${n}/bento:[grid-column:var(--bento-col-${n})]`,
			);
		expect(items[0].className).toContain("[grid-column:var(--bento-col-1)]");
		expect(list.className).toContain("grid-cols-1");
		expect(list.className).toContain("@bento-2/bento:grid-cols-2");
		expect(list.className).toContain("@bento-3/bento:grid-cols-3");
		expect(list.className).toContain("@bento-4/bento:grid-cols-4");
		expect(list.parentElement?.className).toContain("@container/bento");
		expect(await axe(container)).toHaveNoViolations();
	});
});

describe("SplitBar", () => {
	it("is one image named by its sentence, with both names under it, and a segment per part above zero", () => {
		const { container, rerender } = renderInApp(
			<SplitBar
				label="Of RM 100.00: RM 40.00 commitments, RM 60.00 left."
				parts={[
					{ label: "Commitments", amount: 4000, series: "ink" },
					{ label: "Left", amount: 6000, series: "takehome" },
				]}
			/>,
		);
		const image = screen.getByRole("img", {
			name: "Of RM 100.00: RM 40.00 commitments, RM 60.00 left.",
		});
		expect(read(image)).toBe("Commitments Left");
		const segments = [
			...container.querySelectorAll<HTMLElement>("[data-part]"),
		];
		expect(segments.map((s) => [s.dataset.part, s.style.flexGrow])).toEqual([
			["Commitments", "4000"],
			["Left", "6000"],
		]);
		expect(segments[0].className).toContain("bg-content-tertiary");
		expect(segments[1].className).toContain("bg-chart-takehome");
		rerender(
			<SplitBar
				label="Over"
				parts={[
					{ label: "Commitments", amount: 12000, series: "ink" },
					{ label: "Left", amount: -2000, series: "takehome" },
				]}
			/>,
		);
		expect(
			[...container.querySelectorAll<HTMLElement>("[data-part]")].map(
				(s) => s.dataset.part,
			),
		).toEqual(["Commitments"]);
		// The name stays.
		expect(screen.getByText("Left")).toBeInTheDocument();
	});
});

describe("ContourLines in a corner", () => {
	it("centres on the top-end corner and fades towards the start and bottom", () => {
		const { container } = renderInApp(<ContourLines placement="corner" />);
		const svg = container.querySelector("svg") as SVGSVGElement;
		expect(svg).toHaveAttribute("data-placement", "corner");
		expect(svg.getAttribute("aria-hidden")).toBe("true");
		expect(svg.style.maskImage).toContain("radial-gradient(circle at 100% 0");
		// 6 rings, each centred at (400, 0): the innermost starts right of the centre.
		const paths = svg.querySelectorAll("path");
		expect(paths).toHaveLength(6);
		expect(paths[0].getAttribute("d")).toMatch(/^M4\d\d\.\d 0\.0 /);
	});

	it("cover stays as it was: no data-placement, the fade to the start", () => {
		const { container } = renderInApp(<ContourLines />);
		const svg = container.querySelector("svg") as SVGSVGElement;
		expect(svg).not.toHaveAttribute("data-placement");
		expect(svg.style.maskImage).toContain("linear-gradient(to right");
		expect(svg.querySelectorAll("path")).toHaveLength(7);
	});
});

describe("BenchmarkScale with an unlabelled band", () => {
	it("shades the band with no key; the text alternative is the caller's", () => {
		const { container } = renderInApp(
			<BenchmarkScale
				min={0}
				max={100}
				value={27}
				benchmark={60}
				concernSide="above"
				valueLabel="27%"
				benchmarkLabel="BNM 60%"
				band={{ from: 30, to: 40 }}
			/>,
		);
		const band = container.querySelector("[data-band]") as HTMLElement;
		expect([band.style.left, band.style.right]).toEqual(["30%", "60%"]);
		expect(
			screen.getByRole("img", { name: "27%. BNM 60%." }),
		).toBeInTheDocument();
		expect(read(container.firstElementChild)).toBe("27% BNM 60%");
		// No key under the scale, not even an empty one.
		expect(container.querySelector("p")).toBeNull();
	});
});
