// ReliefMarks (#422): a count as dots, the filled ones first, one image named by its sentence,
// every dot with a 3:1 edge.

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { ReliefMarks } from "./ReliefMarks";

const marks = (container: HTMLElement) =>
	[...container.querySelectorAll<HTMLElement>("[data-mark]")].map(
		(mark) => mark.dataset.mark,
	);

describe("ReliefMarks", () => {
	it("draws one dot for each, the filled ones first, as one image named by its sentence", async () => {
		const { container } = renderInApp(
			<ReliefMarks
				total={4}
				filled={1}
				label="3 of the 4 relief types you've added still have room."
			/>,
		);
		const image = screen.getByRole("img", {
			name: "3 of the 4 relief types you've added still have room.",
		});
		expect(marks(container)).toEqual(["filled", "hollow", "hollow", "hollow"]);
		// The dots are inside the image, so a screen reader reads the sentence only.
		expect(image.querySelectorAll("[data-mark]")).toHaveLength(4);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("filled and hollow differ in shape, not only colour: every dot has the 3:1 ring, a filled one the 3:1 ink", () => {
		const { container } = renderInApp(
			<ReliefMarks total={2} filled={1} label="1 of 2" />,
		);
		const [filled, hollow] =
			container.querySelectorAll<HTMLElement>("[data-mark]");
		for (const dot of [filled, hollow]) {
			expect(dot.className).toContain("border-line-mark");
			expect(dot.className).toContain("rounded-full");
		}
		expect(filled.className).toContain("bg-content-tertiary");
		expect(hollow.className).not.toContain("bg-");
	});

	it("keeps the filled count within 0 and the total, and draws none for 0", () => {
		const { container, rerender } = renderInApp(
			<ReliefMarks total={3} filled={5} label="All 3" />,
		);
		expect(marks(container)).toEqual(["filled", "filled", "filled"]);
		rerender(<ReliefMarks total={2} filled={-1} label="None" />);
		expect(marks(container)).toEqual(["hollow", "hollow"]);
		rerender(<ReliefMarks total={0} filled={0} label="None added" />);
		expect(marks(container)).toEqual([]);
		expect(screen.getByRole("img", { name: "None added" })).toBeInTheDocument();
	});

	it("wraps onto more lines in a narrow tile, never running out of it", () => {
		renderInApp(<ReliefMarks total={20} filled={4} label="20" />);
		expect(screen.getByRole("img", { name: "20" }).className).toContain(
			"flex-wrap",
		);
	});
});
