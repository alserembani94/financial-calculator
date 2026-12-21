// SplitBar (#419): one image named by its sentence, a segment per part above zero.

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderInApp } from "../test/render";
import { SplitBar } from "./SplitBar";

const norm = (value: string | null | undefined) =>
	(value ?? "").replace(/\s+/g, " ").trim();
/** A node's text as it reads, each block and span apart from the next. */
const read = (node: Element | null) => {
	const copy = node?.cloneNode(true) as Element | undefined;
	for (const part of copy?.querySelectorAll("p, div, span, h2, a") ?? [])
		part.append(" ");
	return norm(copy?.textContent);
};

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
