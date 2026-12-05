import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { ResultFigure } from "./ResultFigure";

afterEach(() => {
	vi.useRealTimers();
	document.documentElement.removeAttribute("data-motion");
});

describe("ResultFigure", () => {
	it("is a region named by its label, with the amount readable as one piece", () => {
		renderInApp(
			<ResultFigure
				label="Your take-home pay"
				amount={426820}
				context="a month"
			/>,
		);
		const region = screen.getByRole("region", { name: "Your take-home pay" });
		expect(region).toHaveTextContent(/RM\s4,268\.20/);
		expect(
			screen.getByText(/^RM\s4,268\.20$/, { selector: ".sr-only" }),
		).toBeInTheDocument();
	});

	it("doesn't announce the first value, then announces the settled new one once", () => {
		vi.useFakeTimers();
		const { rerender } = renderInApp(
			<ResultFigure label="Your take-home pay" amount={426820} />,
		);
		const status = screen.getByRole("status");
		expect(status).toBeEmptyDOMElement();

		rerender(<ResultFigure label="Your take-home pay" amount={430000} />);
		rerender(<ResultFigure label="Your take-home pay" amount={721953} />);
		act(() => vi.advanceTimersByTime(599));
		expect(status).toBeEmptyDOMElement();
		act(() => vi.advanceTimersByTime(1));
		expect(status).toHaveTextContent(/Your take-home pay: RM\s7,219\.53/);
	});

	it("nudges only the characters that changed, compared from the right", () => {
		document.documentElement.setAttribute("data-motion", "full");
		const { container, rerender } = renderInApp(
			<ResultFigure label="Take-home" amount={426820} />,
		);
		rerender(<ResultFigure label="Take-home" amount={426890} />);
		const nudged = [...container.querySelectorAll(".animate-digit-nudge")].map(
			(el) => el.textContent,
		);
		expect(nudged).toEqual(["9"]);
	});

	it("doesn't nudge anything with less motion", () => {
		document.documentElement.setAttribute("data-motion", "reduced");
		const { container, rerender } = renderInApp(
			<ResultFigure label="Take-home" amount={426820} />,
		);
		rerender(<ResultFigure label="Take-home" amount={721953} />);
		expect(container.querySelectorAll(".animate-digit-nudge")).toHaveLength(0);
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<ResultFigure
				label="Your take-home pay"
				amount={426820}
				context="a month"
			/>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
