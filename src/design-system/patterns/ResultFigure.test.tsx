import { act, configure, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { ResultFigure } from "./ResultFigure";

afterEach(() => {
	vi.useRealTimers();
	configure({ reactStrictMode: false });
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

	it("reads and announces a prefix with the amount", () => {
		vi.useFakeTimers();
		const { rerender } = renderInApp(
			<ResultFigure label="Possible refund" amount={3850} prefix="About" />,
		);
		expect(
			screen.getByText(/^About RM\s38\.50$/, { selector: ".sr-only" }),
		).toBeInTheDocument();
		rerender(
			<ResultFigure label="Possible refund" amount={6650} prefix="About" />,
		);
		act(() => vi.advanceTimersByTime(600));
		expect(screen.getByRole("status")).toHaveTextContent(
			/Possible refund: About RM\s66\.50/,
		);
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

	it("announces the first value when told to, for a figure that appears after load", () => {
		vi.useFakeTimers();
		renderInApp(
			<ResultFigure label="Take-home a month" amount={426820} announceFirst />,
		);
		const status = screen.getByRole("status");
		act(() => vi.advanceTimersByTime(600));
		expect(status).toHaveTextContent(/^Take-home a month: RM\s4,268\.20$/);
	});

	it("announces the first value under Strict Mode, which runs effects twice", () => {
		vi.useFakeTimers();
		// Around the whole tree, as in src/main.tsx: only then are effects run again on mount.
		configure({ reactStrictMode: true });
		renderInApp(
			<ResultFigure label="Take-home a month" amount={426820} announceFirst />,
		);
		act(() => vi.advanceTimersByTime(600));
		expect(screen.getByRole("status")).toHaveTextContent(
			/^Take-home a month: RM\s4,268\.20$/,
		);
	});

	it("still announces a new value when its label changes before it's heard", () => {
		vi.useFakeTimers();
		const { rerender } = renderInApp(
			<ResultFigure label="Take-home" amount={426820} />,
		);
		rerender(<ResultFigure label="Take-home" amount={500000} />);
		act(() => vi.advanceTimersByTime(300));
		rerender(<ResultFigure label="Take-home a month" amount={500000} />);
		act(() => vi.advanceTimersByTime(600));
		expect(screen.getByRole("status")).toHaveTextContent(
			/^Take-home a month: RM\s5,000\.00$/,
		);
	});

	it("doesn't nudge the first value, even when announcing it", () => {
		document.documentElement.setAttribute("data-motion", "full");
		const { container } = renderInApp(
			<ResultFigure label="Take-home" amount={426820} announceFirst />,
		);
		expect(container.querySelectorAll(".animate-digit-nudge")).toHaveLength(0);
	});

	it("makes its label a heading when given a level", () => {
		renderInApp(
			<ResultFigure
				label="Take-home a month"
				amount={426820}
				headingLevel={2}
			/>,
		);
		expect(
			screen.getByRole("heading", { level: 2, name: "Take-home a month" }),
		).toBeInTheDocument();
	});

	it("names its amount for assistants only when given a figure name (#206)", () => {
		const { rerender, container } = renderInApp(
			<ResultFigure label="Left a month" amount={-30000} />,
		);
		const amount = () =>
			container.querySelector('[data-slot="result-amount"]') as HTMLElement;
		expect(amount()).not.toHaveAttribute("data-figure");
		expect(amount()).not.toHaveAttribute("data-sen");
		rerender(
			<ResultFigure label="Left a month" amount={-30000} figure="left-after" />,
		);
		expect(amount()).toHaveAttribute("data-figure", "left-after");
		expect(amount()).toHaveAttribute("data-sen", "-30000");
		expect(amount().querySelector(".sr-only")).toHaveTextContent(
			/^-RM\s300\.00$/,
		);
	});

	it("cuts the fit by length only for an amount over 12 characters", () => {
		const { rerender, container } = renderInApp(
			<ResultFigure label="Left a month" amount={-211337} />,
		);
		const amount = () =>
			container.querySelector('[data-slot="result-amount"]') as HTMLElement;
		// "-RM 2,113.37": the usual 14% of the card, from its class.
		expect(amount()).not.toHaveAttribute("style");
		// "-RM 19,995,731.60", 17 characters: 14% × 12 ÷ 17. Both fit sizes (40px, and 48px from
		// 840px) take the smaller of their size and this; e2e/commitments.spec.ts measures it.
		rerender(<ResultFigure label="Left a month" amount={-1999573160} />);
		expect(amount().style.getPropertyValue("--amount-fit")).toBe(
			`${168 / 17}cqi`,
		);
	});

	it("takes content as its context, and shows a quiet RM", () => {
		renderInApp(
			<ResultFigure
				label="Take-home"
				amount={426820}
				context={
					<>
						85.4% of RM 5,000.00 · <button type="button">2026 rules</button>
					</>
				}
			/>,
		);
		expect(
			screen.getByRole("button", { name: "2026 rules" }),
		).toBeInTheDocument();
		const characters = [
			...document.querySelectorAll('[data-slot="result-amount"] [data-pos]'),
		];
		expect(
			characters
				.slice(0, 3)
				.map((c) => c.className.includes("text-content-tertiary")),
		).toEqual([true, true, false]);
	});

	it("shrinks to fit a narrow card: its card is a container for the fitting size", () => {
		const { container } = renderInApp(
			<ResultFigure label="Take-home" amount={426820} />,
		);
		const root = container.querySelector('[data-slot="result-figure"]');
		expect(root?.className).toContain("@container");
		expect(
			container.querySelector('[data-slot="result-amount"]')?.className,
		).toContain("text-amount-hero-fit");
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
