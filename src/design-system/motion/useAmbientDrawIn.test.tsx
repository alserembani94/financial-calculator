import { waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContourLines } from "../brand/ContourLines";
import { MapSketch } from "../brand/MapSketch";
import { renderInApp } from "../test/render";

const drawIn = vi.fn();
vi.mock("./ambient", () => ({
	drawIn: (...args: unknown[]) => drawIn(...args),
}));

function stubReducedMotion(reduce: boolean) {
	vi.stubGlobal(
		"matchMedia",
		vi.fn((query: string) => ({
			matches: reduce && query.includes("reduce"),
			media: query,
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
		})),
	);
}

/** An IntersectionObserver that reports the element as visible straight away. */
class VisibleObserver {
	constructor(private callback: IntersectionObserverCallback) {}
	observe() {
		this.callback(
			[{ isIntersecting: true } as IntersectionObserverEntry],
			this as unknown as IntersectionObserver,
		);
	}
	disconnect() {}
}

beforeEach(() => {
	vi.stubGlobal("IntersectionObserver", VisibleObserver);
	drawIn.mockReset();
});

afterEach(() => {
	vi.unstubAllGlobals();
	document.documentElement.removeAttribute("data-motion");
});

describe("ambient draw-in", () => {
	it("is static by default, with no animation loaded", () => {
		stubReducedMotion(false);
		const { container } = renderInApp(<ContourLines />);
		expect(container.querySelector("svg")?.getAttribute("class")).not.toContain(
			"invisible",
		);
		expect(drawIn).not.toHaveBeenCalled();
	});

	it("hides the drawing, plays once when on screen, then settles", async () => {
		stubReducedMotion(false);
		let finish: () => void = () => {};
		drawIn.mockReturnValue({
			done: new Promise<void>((r) => (finish = r)),
			revert: vi.fn(),
		});

		const { container } = renderInApp(<ContourLines drawIn />);
		const svg = container.querySelector("svg") as SVGSVGElement;
		expect(svg.getAttribute("class")).toContain("invisible");

		await waitFor(() => expect(drawIn).toHaveBeenCalledTimes(1));
		expect(drawIn.mock.calls[0][0]).toBe(svg);

		finish();
		await waitFor(() =>
			expect(svg.getAttribute("class")).not.toContain("invisible"),
		);
	});

	it("waits while off screen, past the 3 s load timeout", () => {
		vi.useFakeTimers();
		try {
			stubReducedMotion(false);
			vi.stubGlobal(
				"IntersectionObserver",
				class {
					observe() {}
					disconnect() {}
				},
			);
			const { container } = renderInApp(<ContourLines drawIn />);
			vi.advanceTimersByTime(5000);
			expect(container.querySelector("svg")?.getAttribute("class")).toContain(
				"invisible",
			);
			expect(drawIn).not.toHaveBeenCalled();
		} finally {
			vi.useRealTimers();
		}
	});

	it("never animates under reduced motion", () => {
		stubReducedMotion(true);
		const { container } = renderInApp(<MapSketch />);
		expect(container.querySelector("svg")?.getAttribute("class")).not.toContain(
			"invisible",
		);
		expect(drawIn).not.toHaveBeenCalled();
	});

	it("shows the drawing anyway if the animation fails", async () => {
		stubReducedMotion(false);
		drawIn.mockImplementation(() => {
			throw new Error("GSAP failed to load");
		});
		const { container } = renderInApp(<MapSketch />);
		await waitFor(() =>
			expect(
				container.querySelector("svg")?.getAttribute("class"),
			).not.toContain("invisible"),
		);
	});

	it("keeps the sketch hidden from screen readers", () => {
		stubReducedMotion(true);
		const { container } = renderInApp(<MapSketch />);
		expect(container.querySelector("svg")).toHaveAttribute(
			"aria-hidden",
			"true",
		);
	});

	it("follows the in-app choice of less motion over the device", () => {
		stubReducedMotion(false);
		document.documentElement.setAttribute("data-motion", "reduced");
		const { container } = renderInApp(<ContourLines drawIn />);
		expect(container.querySelector("svg")?.getAttribute("class")).not.toContain(
			"invisible",
		);
		expect(drawIn).not.toHaveBeenCalled();
	});

	it("plays with full motion chosen in the app, even if the device asks for less", async () => {
		stubReducedMotion(true);
		document.documentElement.setAttribute("data-motion", "full");
		drawIn.mockReturnValue({ done: Promise.resolve(), revert: vi.fn() });
		renderInApp(<ContourLines drawIn />);
		await waitFor(() => expect(drawIn).toHaveBeenCalledTimes(1));
	});
});
