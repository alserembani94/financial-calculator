// MonthCells (#420): a row of up to 12 month cells, partly filled, one image named by its sentence,
// every cell with a 3:1 edge.

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderInApp } from "../test/render";
import { cellFill, MonthCells } from "./MonthCells";

const cells = (container: HTMLElement) => [
	...container.querySelectorAll<HTMLElement>("[data-cell]"),
];
/** Each cell's fill, as the filled part's width ("" for none). */
const widths = (container: HTMLElement) =>
	cells(container).map(
		(cell) => (cell.firstElementChild as HTMLElement | null)?.style.width ?? "",
	);

describe("MonthCells", () => {
	it("fills whole cells, then part of the next, then none: 2.5 months", () => {
		const { container } = renderInApp(
			<MonthCells tenths={25} label="2.5 of 12 month cells filled" />,
		);
		const image = screen.getByRole("img", {
			name: "2.5 of 12 month cells filled",
		});
		expect(cells(container)).toHaveLength(12);
		expect(image.style.gridTemplateColumns).toBe("repeat(12, minmax(0, 1fr))");
		expect(widths(container)).toEqual([
			"100%",
			"100%",
			"50%",
			...Array(9).fill(""),
		]);
		expect(cells(container).map((c) => c.dataset.fill)).toEqual([
			"1",
			"1",
			"0.5",
			...Array(9).fill("0"),
		]);
	});

	it("every cell has the 3:1 edge (line-mark), so an empty one still shows; the fill is the 3:1 ink or a chart colour", () => {
		const { container, rerender } = renderInApp(
			<MonthCells tenths={0} label="0.0 of 12" />,
		);
		for (const cell of cells(container)) {
			expect(cell.className).toContain("border");
			expect(cell.className).toContain("border-line-mark");
			expect(cell.firstElementChild).toBeNull();
		}
		rerender(<MonthCells tenths={11} label="1.1" />);
		expect(
			(cells(container)[0].firstElementChild as HTMLElement).className,
		).toContain("bg-content-tertiary");
		rerender(<MonthCells tenths={11} label="1.1" fill="epf" />);
		expect(
			(cells(container)[1].firstElementChild as HTMLElement).className,
		).toContain("bg-chart-epf");
		expect(
			(cells(container)[1].firstElementChild as HTMLElement).style.width,
		).toBe("10%");
	});

	it("past the last cell every cell is full; up to 12 cells, at least 1", () => {
		const { container, rerender } = renderInApp(
			<MonthCells tenths={153} label="15.3 months" />,
		);
		expect(widths(container)).toEqual(Array(12).fill("100%"));
		rerender(<MonthCells tenths={153} cells={20} label="15.3 months" />);
		expect(cells(container)).toHaveLength(12);
		rerender(<MonthCells tenths={25} cells={3} label="2.5 of 3" />);
		expect(widths(container)).toEqual(["100%", "100%", "50%"]);
		rerender(<MonthCells tenths={25} cells={0} label="2.5" />);
		expect(cells(container)).toHaveLength(1);
	});

	it("shows its end note to the eye only: the sentence is the image's name", () => {
		const { container } = renderInApp(
			<MonthCells tenths={25} label="2.5 of 12" endLabel="12 months" />,
		);
		const note = screen.getByText("12 months");
		expect(note).toHaveAttribute("aria-hidden", "true");
		expect(container.querySelector('[role="img"]')?.contains(note)).toBe(false);
	});

	it("cellFill works in whole tenths: no float drift at a cell's edge", () => {
		expect([0, 9, 10, 11, 25, 120, 121].map((t) => cellFill(t, 0))).toEqual([
			0, 0.9, 1, 1, 1, 1, 1,
		]);
		expect([0, 9, 10, 11, 25].map((t) => cellFill(t, 1))).toEqual([
			0, 0, 0, 0.1, 1,
		]);
		expect(cellFill(25, 2)).toBe(0.5);
		expect(cellFill(120, 11)).toBe(1);
		expect(cellFill(119, 11)).toBe(0.9);
	});
});
