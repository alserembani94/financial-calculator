// KindBars (#420): amounts by kind, each named with its amount in words, a bar under it as long as
// its share of the largest, hidden from screen readers.

import { screen, within } from "@testing-library/react";
import { Car, House } from "lucide-react";
import { describe, expect, it } from "vitest";
import { renderInApp } from "../test/render";
import { KindBars } from "./KindBars";

const norm = (value: string | null | undefined) =>
	(value ?? "").replace(/\s+/g, " ").trim();

describe("KindBars", () => {
	it("is a list named by its label: each kind's name and amount as text, in the order given", () => {
		renderInApp(
			<KindBars
				label="What you owe by kind"
				kinds={[
					{ id: "house", label: "House loan", icon: House, amount: 38_000_000 },
					{
						id: "car",
						label: "Car or motorbike loan",
						icon: Car,
						amount: 2_850_000,
					},
					{ id: "card", label: "Credit card", amount: 0 },
				]}
			/>,
		);
		const list = screen.getByRole("list", { name: "What you owe by kind" });
		expect(
			within(list)
				.getAllByRole("listitem")
				.map((li) => norm(li.textContent)),
		).toEqual([
			"House loan RM 380,000.00",
			"Car or motorbike loan RM 28,500.00",
			"Credit card RM 0.00",
		]);
		// The icons are cues beside the names, not read out.
		for (const svg of list.querySelectorAll("svg"))
			expect(svg).toHaveAttribute("aria-hidden", "true");
	});

	it("draws each bar as its share of the largest, in the 3:1 ink or a chart colour; none for RM 0.00; bars hidden from screen readers", () => {
		const { container, rerender } = renderInApp(
			<KindBars
				label="By kind"
				kinds={[
					{ id: "a", label: "A", amount: 1_000 },
					{ id: "b", label: "B", amount: 4_000 },
					{ id: "c", label: "C", amount: 0 },
				]}
			/>,
		);
		const bar = (id: string) =>
			container.querySelector<HTMLElement>(`[data-bar="${id}"]`);
		expect(bar("a")?.style.width).toBe("25%");
		expect(bar("b")?.style.width).toBe("100%");
		expect(bar("c")).toBeNull();
		expect(bar("a")?.className).toContain("bg-content-tertiary");
		expect(bar("a")?.parentElement).toHaveAttribute("aria-hidden", "true");
		rerender(
			<KindBars
				label="By kind"
				fill="pcb"
				kinds={[{ id: "a", label: "A", amount: 0 }]}
			/>,
		);
		expect(bar("a")).toBeNull();
		expect(screen.getByText("RM 0.00")).toBeInTheDocument();
		rerender(
			<KindBars
				label="By kind"
				fill="pcb"
				kinds={[{ id: "a", label: "A", amount: 5 }]}
			/>,
		);
		expect(bar("a")?.className).toContain("bg-chart-pcb");
	});

	it("keeps an amount on one line: it never breaks inside, and wraps under the name when it doesn't fit", () => {
		renderInApp(
			<KindBars
				label="By kind"
				kinds={[{ id: "a", label: "A", amount: 100 }]}
			/>,
		);
		const amount = screen.getByText("RM 1.00");
		expect(amount.className).toContain("whitespace-nowrap");
		expect(amount.parentElement?.className).toContain("flex-wrap");
	});
});
