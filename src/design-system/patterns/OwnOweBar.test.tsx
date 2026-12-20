// OwnOweBar (#420): what's owned against what's owed on one scale, as KindBars with two rows: each
// side's name and amount on screen (CR420-1), the list named by its sentence.

import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderInApp } from "../test/render";
import { OwnOweBar } from "./OwnOweBar";

const norm = (value: string | null | undefined) =>
	(value ?? "").replace(/\s+/g, " ").trim();

describe("OwnOweBar", () => {
	it("is a list named by its sentence, each side's name and amount as text, the longer bar full width", () => {
		const { container } = renderInApp(
			<OwnOweBar
				own={{ label: "What you own", amount: 30_250_051 }}
				owe={{ label: "What you owe", amount: 10_620_000 }}
				label="What you own RM 302,500.51, minus what you owe RM 106,200.00"
			/>,
		);
		const list = screen.getByRole("list", {
			name: "What you own RM 302,500.51, minus what you owe RM 106,200.00",
		});
		expect(
			within(list)
				.getAllByRole("listitem")
				.map((li) => norm(li.textContent)),
		).toEqual(["What you own RM 302,500.51", "What you owe RM 106,200.00"]);
		// No image: the figures are text.
		expect(container.querySelector('[role="img"]')).toBeNull();
		const bar = (side: string) =>
			container.querySelector<HTMLElement>(`[data-bar="${side}"]`);
		expect(bar("own")?.style.width).toBe("100%");
		expect(Number.parseFloat(bar("owe")?.style.width ?? "")).toBeCloseTo(
			(10_620_000 / 30_250_051) * 100,
			6,
		);
		expect(bar("own")?.className).toContain("bg-content-tertiary");
	});

	it("more owed than owned: the owe bar is full width; RM 0.00 draws no bar, and its name and amount stay", () => {
		const { container, rerender } = renderInApp(
			<OwnOweBar
				own={{ label: "Own", amount: 1_000 }}
				owe={{ label: "Owe", amount: 4_000 }}
				label="x"
			/>,
		);
		const bar = (side: string) =>
			container.querySelector<HTMLElement>(`[data-bar="${side}"]`);
		expect(bar("owe")?.style.width).toBe("100%");
		expect(bar("own")?.style.width).toBe("25%");
		rerender(
			<OwnOweBar
				own={{ label: "Own", amount: 0 }}
				owe={{ label: "Owe", amount: 0 }}
				label="y"
			/>,
		);
		expect(bar("own")).toBeNull();
		expect(bar("owe")).toBeNull();
		expect(
			within(screen.getByRole("list", { name: "y" }))
				.getAllByRole("listitem")
				.map((li) => norm(li.textContent)),
		).toEqual(["Own RM 0.00", "Owe RM 0.00"]);
	});
});
