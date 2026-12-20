// OwnOweBar (#420): what's owned against what's owed on one scale, one image named by its
// sentence, each bar named.

import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderInApp } from "../test/render";
import { OwnOweBar } from "./OwnOweBar";

const norm = (value: string | null | undefined) =>
	(value ?? "").replace(/\s+/g, " ").trim();

describe("OwnOweBar", () => {
	it("is one image named by its sentence, with both names on it, the longer bar full width", () => {
		const { container } = renderInApp(
			<OwnOweBar
				own={{ label: "What you own", amount: 30_250_051 }}
				owe={{ label: "What you owe", amount: 10_620_000 }}
				label="What you own RM 302,500.51, minus what you owe RM 106,200.00"
			/>,
		);
		const image = screen.getByRole("img", {
			name: "What you own RM 302,500.51, minus what you owe RM 106,200.00",
		});
		expect(norm(image.textContent)).toBe("What you ownWhat you owe");
		const bar = (side: string) =>
			container.querySelector<HTMLElement>(`[data-side="${side}"]`);
		expect(bar("own")?.style.width).toBe("100%");
		expect(Number.parseFloat(bar("owe")?.style.width ?? "")).toBeCloseTo(
			(10_620_000 / 30_250_051) * 100,
			6,
		);
		expect(bar("own")?.className).toContain("bg-content-tertiary");
	});

	it("more owed than owned: the owe bar is full width; RM 0.00 owed draws no bar, and its name stays", () => {
		const { container, rerender } = renderInApp(
			<OwnOweBar
				own={{ label: "Own", amount: 1_000 }}
				owe={{ label: "Owe", amount: 4_000, fill: "pcb" }}
				label="x"
			/>,
		);
		const bar = (side: string) =>
			container.querySelector<HTMLElement>(`[data-side="${side}"]`);
		expect(bar("owe")?.style.width).toBe("100%");
		expect(bar("own")?.style.width).toBe("25%");
		expect(bar("owe")?.className).toContain("bg-chart-pcb");
		rerender(
			<OwnOweBar
				own={{ label: "Own", amount: 0 }}
				owe={{ label: "Owe", amount: 0 }}
				label="y"
			/>,
		);
		expect(bar("own")).toBeNull();
		expect(bar("owe")).toBeNull();
		expect(screen.getByRole("img", { name: "y" }).textContent).toBe("OwnOwe");
	});
});
