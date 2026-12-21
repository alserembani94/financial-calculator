// The showcase's arranging entry (#425, PM425-2): TileArrange's drag states and BentoGrid's drop
// spot, with nothing axe finds. happy-dom applies no container queries: 4 columns are given
// through the grid's tracks and a stand-in ResizeObserver.

import { act, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "#/design-system/test/render";
import { ArrangePatterns } from "./TilePatterns";

describe("ArrangePatterns (showcase)", () => {
	afterEach(() => vi.unstubAllGlobals());

	it("shows a tile at rest, picked up and being dragged, each with its corner handle, and a grid with its drop spot; axe finds nothing", async () => {
		const observers: (() => void)[] = [];
		vi.stubGlobal(
			"ResizeObserver",
			class {
				constructor(private callback: () => void) {}
				observe() {
					observers.push(this.callback);
				}
				disconnect() {}
				unobserve() {}
			},
		);
		const { container } = renderInApp(<ArrangePatterns />);
		const list = screen.getByRole("list", { name: "Arranging sample" });
		list.style.gridTemplateColumns = "100px 100px 100px 100px";
		act(() => {
			for (const callback of observers) callback();
		});
		const pressed = screen
			.getAllByRole("button")
			.filter((b) => b.getAttribute("aria-pressed") === "true")
			.map((b) => b.getAttribute("aria-label"));
		expect(pressed).toEqual([
			"Safety buffer, picked up",
			"Net worth, being dragged",
			"Net worth, row 1 column 3, size small",
		]);
		const spot = list.querySelector<HTMLElement>("li[data-drop-spot]");
		expect(spot).toHaveAttribute("aria-hidden", "true");
		expect(spot).toHaveTextContent("Drops here");
		expect(spot?.style.getPropertyValue("--bento-col-4")).toBe("4 / span 1");
		// The tiles keep the order given.
		expect(
			within(list)
				.getAllByRole("listitem")
				.map((li) => li.dataset.tile),
		).toEqual(["takehome", "owe", "networth"]);
		expect(await axe(container)).toHaveNoViolations();
	});
});
