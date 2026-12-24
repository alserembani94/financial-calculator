import { readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { CONTROLS } from "#/site/wording";
import { renderInApp } from "../test/render";
import { BenchmarkScale } from "./BenchmarkScale";
import { MeasureCard } from "./MeasureCard";
import { Signal } from "./Signal";

/** A node's text as it reads, each block and span apart from the next. */
const readText = (node: Element | null) => {
	const copy = node?.cloneNode(true) as Element | undefined;
	for (const part of copy?.querySelectorAll("p, div, span") ?? [])
		part.append(" ");
	return (copy?.textContent ?? "").replace(/\s+/g, " ").trim();
};

import { SourceNote } from "./SourceNote";

/** A source line's words, as every page passes them. */
const sourceWords = {
	sourceLabel: CONTROLS.source,
	checkedLabel: CONTROLS.checked,
	newTabLabel: CONTROLS.newTab,
};

describe("Signal", () => {
	it("uses the signal colours, never the status colours", () => {
		const { container } = renderInApp(
			<>
				<Signal tone="concern">Below EPF's Basic Savings for age 30</Signal>
				<Signal tone="clear">Below BNM's 60% high-DSR line</Signal>
				<Signal tone="none">No published benchmark to compare with</Signal>
			</>,
		);
		const classes = [...container.children].map((el) => el.className).join(" ");
		expect(classes).toContain("text-signal-concern");
		expect(classes).toContain("text-signal-clear");
		expect(classes).not.toMatch(/text-negative|text-positive/);
	});
});

describe("BenchmarkScale", () => {
	it("is one image named by both labels", () => {
		renderInApp(
			<BenchmarkScale
				min={0}
				max={100}
				value={26.9}
				benchmark={60}
				concernSide="above"
				valueLabel="You: 26.9%"
				benchmarkLabel="BNM marker: 60%"
			/>,
		);
		expect(
			screen.getByRole("img", { name: "You: 26.9%. BNM marker: 60%." }),
		).toBeInTheDocument();
	});

	it("hatches the concern side of the benchmark", () => {
		const { container } = renderInApp(
			<BenchmarkScale
				min={0}
				max={40000}
				value={24500}
				benchmark={26300}
				concernSide="below"
				valueLabel="You"
				benchmarkLabel="Basic Savings"
			/>,
		);
		const hatch = container.querySelector(".bg-hatch-concern") as HTMLElement;
		expect(hatch.style.left).toBe("0px");
		expect(hatch.style.right).toBe("34.25%");
	});

	it("shades a band with no concern side, names it in a key, and takes a whole text alternative", () => {
		const { container } = renderInApp(
			<BenchmarkScale
				min={0}
				max={10000}
				value={2706}
				benchmark={6000}
				concernSide="above"
				valueLabel="27.06%"
				benchmarkLabel="BNM 60%"
				band={{ from: 3000, to: 4000, label: "PIDM 30% to 40%" }}
				label="27.06% of take-home. BNM 60%. PIDM 30% to 40%."
			/>,
		);
		const scale = screen.getByRole("img", {
			name: "27.06% of take-home. BNM 60%. PIDM 30% to 40%.",
		});
		const band = container.querySelector("[data-band]") as HTMLElement;
		expect(band.style.left).toBe("30%");
		expect(band.style.right).toBe("60%");
		expect(band.className).not.toContain("hatch");
		expect(scale.textContent).toContain("PIDM 30% to 40%");
		// Without `label`, the band's label joins the other two.
		renderInApp(
			<BenchmarkScale
				min={0}
				max={100}
				value={20}
				benchmark={60}
				concernSide="above"
				valueLabel="20%"
				benchmarkLabel="BNM 60%"
				band={{ from: 30, to: 40, label: "PIDM 30% to 40%" }}
			/>,
		);
		expect(
			screen.getByRole("img", { name: "20%. BNM 60%. PIDM 30% to 40%." }),
		).toBeInTheDocument();
	});

	it("keeps its labels inside its ends: each moves back by its own width as far as it sits along", () => {
		const { container } = renderInApp(
			<BenchmarkScale
				min={0}
				max={100}
				value={150}
				benchmark={60}
				concernSide="above"
				valueLabel="150%"
				benchmarkLabel="BNM 60%"
			/>,
		);
		const [value, benchmark] =
			container.querySelectorAll<HTMLElement>("[role=img] span");
		expect([value.style.left, value.style.translate]).toEqual([
			"100%",
			"-100% 0",
		]);
		expect([benchmark.style.left, benchmark.style.translate]).toEqual([
			"60%",
			"-60% 0",
		]);
	});
});

describe("MeasureCard", () => {
	it("shows the measure's name, value, signal and source, with no score", () => {
		renderInApp(
			<MeasureCard
				title="EPF savings"
				value="RM 24,500.00"
				context="At age 30"
				signal={{
					tone: "concern",
					label: "Below EPF's Basic Savings for age 30",
				}}
				source={
					<SourceNote
						{...sourceWords}
						publisher="EPF"
						title="Basic Savings by age, 2026"
					/>
				}
			/>,
		);
		expect(
			screen.getByRole("heading", { name: "EPF savings" }),
		).toBeInTheDocument();
		expect(
			screen.getByText("Below EPF's Basic Savings for age 30"),
		).toBeInTheDocument();
		expect(screen.getByText(/Source: EPF/)).toBeInTheDocument();
	});

	it("takes the heading level the page outline needs, h3 by default", () => {
		renderInApp(
			<>
				<MeasureCard
					title="At level 3"
					value="1"
					signal={{ tone: "none", label: "No published benchmark" }}
				/>
				<MeasureCard
					title="At level 2"
					value="2"
					headingLevel={2}
					signal={{ tone: "none", label: "No published benchmark" }}
				/>
			</>,
		);
		expect(
			screen.getByRole("heading", { name: "At level 3", level: 3 }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("heading", { name: "At level 2", level: 2 }),
		).toBeInTheDocument();
	});

	it("shrinks its figure to fit a narrow card: the card is a container, and the size is capped by its width", () => {
		renderInApp(
			<MeasureCard
				title="EPF retirement savings at 60"
				value="About RM 39,214,000 to RM 68,591,000"
				signal={{ tone: "clear", label: "Above EPF's Basic Savings" }}
			/>,
		);
		const figure = screen.getByText("About RM 39,214,000 to RM 68,591,000");
		expect(figure.className).toContain("text-measure-fit");
		expect(figure.parentElement?.className).toContain("@container");
		// The cap that keeps the largest range inside 320px at 200% text (#88, e2e map-layout.spec).
		const css = readFileSync(
			join(import.meta.dirname, "../../styles.css"),
			"utf8",
		);
		expect(css).toContain(
			"--text-measure-fit: min(var(--text-title-md), 12cqi);",
		);
	});

	it("shows what else the measure needs under its signal and scale, before the source", () => {
		renderInApp(
			<MeasureCard
				title="EPF retirement savings at 60"
				value="About RM 691,000 to RM 952,000"
				context="If your salary keeps today's buying power"
				signal={{ tone: "clear", label: "Above EPF's Basic Savings" }}
				source={<SourceNote {...sourceWords} publisher="EPF" />}
			>
				<p>The benchmark's line</p>
			</MeasureCard>,
		);
		const signal = screen.getByText("Above EPF's Basic Savings");
		const line = screen.getByText("The benchmark's line");
		const source = screen.getByText(/Source: EPF/);
		expect(
			signal.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		expect(
			line.compareDocumentPosition(source) & Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<main>
				<MeasureCard
					title="Debt service ratio"
					value="26.9%"
					signal={{
						tone: "clear",
						label: "Below BNM's 60% high-DSR line",
					}}
					scale={
						<BenchmarkScale
							min={0}
							max={100}
							value={26.9}
							benchmark={60}
							concernSide="above"
							valueLabel="You: 26.9%"
							benchmarkLabel="BNM marker: 60%"
						/>
					}
					source={
						<SourceNote
							{...sourceWords}
							publisher="Bank Negara Malaysia"
							title="Financial Stability Review"
						/>
					}
				/>
			</main>,
		);
		expect(await axe(container)).toHaveNoViolations();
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
		expect(readText(container.firstElementChild)).toBe("27% BNM 60%");
		// No key under the scale, not even an empty one.
		expect(container.querySelector("p")).toBeNull();
	});
});
