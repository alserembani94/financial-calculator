import { act, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { renderInApp } from "../test/render";
import { stubResizableWidth } from "../test/width";
import { TwoColumnPage, twoColumnPage } from "./TwoColumnPage";

const page = (
	<TwoColumnPage
		inputs={
			<Card>
				<label>
					Monthly salary <input name="salary" />
				</label>
			</Card>
		}
		result={
			<Card>
				<h2>Take-home a month</h2>
				<Button variant="tertiary">2026 rules</Button>
			</Card>
		}
		more={
			<Card>
				<h2>Sources</h2>
			</Card>
		}
	/>
);

/** The column wrappers, in document order. */
const columns = () =>
	[...document.querySelectorAll<HTMLElement>("[data-column]")].map(
		(c) => c.dataset.column,
	);
const result = () =>
	document.querySelector<HTMLElement>("[data-column='result']") as HTMLElement;

/**
 * Every element's height, as a layout engine would give it (happy-dom has none). `grow` changes
 * it and tells the page, as a window resize would.
 */
function stubHeights(height: number) {
	let now = height;
	vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
		() => now,
	);
	return {
		grow(to: number) {
			now = to;
			act(() => {
				window.dispatchEvent(new Event("resize"));
			});
		},
	};
}

/** Records which elements are scrolled into view, and how. */
function spyScrollIntoView() {
	const seen: { el: Element; options: unknown }[] = [];
	vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(function (
		this: Element,
		options?: unknown,
	) {
		seen.push({ el: this, options });
	});
	return seen;
}

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe("TwoColumnPage", () => {
	it("keeps the inputs, then the result, then the rest, in reading and keyboard order", async () => {
		const user = userEvent.setup();
		stubResizableWidth(true);
		renderInApp(page);
		expect(columns()).toEqual(["inputs", "result", "more"]);
		await user.tab();
		expect(
			screen.getByRole("textbox", { name: "Monthly salary" }),
		).toHaveFocus();
		await user.tab();
		expect(screen.getByRole("button", { name: "2026 rules" })).toHaveFocus();
	});

	it("leaves the rest out when there's none", () => {
		renderInApp(
			<TwoColumnPage inputs={<p>Fields</p>} result={<p>Result</p>} />,
		);
		expect(columns()).toEqual(["inputs", "result"]);
	});

	it("sticks the result from lg while it fits the window with 2rem above and below", () => {
		stubResizableWidth(true);
		vi.stubGlobal("innerHeight", 900);
		// 900 − 4rem (64px) = 836: the most that fits.
		stubHeights(836);
		renderInApp(page);
		expect(result()).toHaveAttribute("data-sticks");
		expect(result().className).toMatch(/(^| )lg:sticky( |$)/);
		expect(result().className).toMatch(/(^| )lg:top-8( |$)/);
	});

	it("lets a result taller than the window scroll with the page", () => {
		stubResizableWidth(true);
		vi.stubGlobal("innerHeight", 900);
		stubHeights(837);
		renderInApp(page);
		expect(result()).not.toHaveAttribute("data-sticks");
		expect(result().className).not.toMatch(/sticky/);
	});

	it("never sticks below lg, and stops sticking when the window narrows", () => {
		const width = stubResizableWidth(true);
		stubHeights(200);
		renderInApp(page);
		expect(result()).toHaveAttribute("data-sticks");
		width.resize(false);
		expect(result()).not.toHaveAttribute("data-sticks");
		expect(result().className).not.toMatch(/sticky/);
	});

	it("doesn't stick a result taller than the window when the window widens past lg", () => {
		const width = stubResizableWidth(false);
		vi.stubGlobal("innerHeight", 900);
		stubHeights(837);
		renderInApp(page);
		expect(result()).not.toHaveAttribute("data-sticks");
		width.resize(true);
		expect(result()).not.toHaveAttribute("data-sticks");
	});

	it("brings the focused control back into view when the result outgrows the window and stops sticking", () => {
		stubResizableWidth(true);
		vi.stubGlobal("innerHeight", 900);
		const heights = stubHeights(400);
		const scrolled = spyScrollIntoView();
		renderInApp(page);
		const button = screen.getByRole("button", { name: "2026 rules" });
		button.focus();
		expect(result()).toHaveAttribute("data-sticks");
		// Opening something inside it makes the column too tall to stick: back to its place in the
		// page, maybe far above the window, so the focused button comes back into view.
		heights.grow(837);
		expect(result()).not.toHaveAttribute("data-sticks");
		expect(scrolled).toEqual([{ el: button, options: { block: "nearest" } }]);
	});

	it("leaves the scroll alone when the result stops sticking with the focus elsewhere", () => {
		stubResizableWidth(true);
		vi.stubGlobal("innerHeight", 900);
		const heights = stubHeights(400);
		const scrolled = spyScrollIntoView();
		renderInApp(page);
		screen.getByRole("textbox", { name: "Monthly salary" }).focus();
		heights.grow(837);
		expect(result()).not.toHaveAttribute("data-sticks");
		// And with the focus inside, while it goes on sticking.
		heights.grow(400);
		screen.getByRole("button", { name: "2026 rules" }).focus();
		heights.grow(500);
		expect(result()).toHaveAttribute("data-sticks");
		expect(scrolled).toEqual([]);
	});

	it("leaves the scroll alone on a page that opens with the focus in a result that doesn't stick", () => {
		stubResizableWidth(false);
		const scrolled = spyScrollIntoView();
		renderInApp(
			<TwoColumnPage
				inputs={<p>Fields</p>}
				result={
					// biome-ignore lint/a11y/noAutofocus: the case under test is a focus already inside.
					<button type="button" autoFocus>
						2026 rules
					</button>
				}
			/>,
		);
		expect(screen.getByRole("button", { name: "2026 rules" })).toHaveFocus();
		expect(scrolled).toEqual([]);
	});

	it("sticks the inputs instead, and never the result, when the page asks for its inputs to stay in view", () => {
		stubResizableWidth(true);
		vi.stubGlobal("innerHeight", 900);
		// A result that would stick if it were the sticky column.
		stubHeights(200);
		renderInApp(
			<TwoColumnPage
				sticky="inputs"
				inputs={<p>Settings</p>}
				result={<p>Result</p>}
			/>,
		);
		expect(columns()).toEqual(["inputs", "result"]);
		const inputs = document.querySelector(
			"[data-column='inputs']",
		) as HTMLElement;
		expect(inputs.className).toMatch(/(^| )lg:sticky( |$)/);
		expect(inputs.className).toMatch(/(^| )lg:top-8( |$)/);
		expect(result()).not.toHaveAttribute("data-sticks");
		expect(result().className).not.toMatch(/sticky/);
		// The result keeps its place: on the right, beside the inputs and what's under them.
		expect(result().className).toBe(twoColumnPage().result());
	});

	it("never sticks the inputs by default", () => {
		stubResizableWidth(true);
		renderInApp(page);
		const inputs = document.querySelector(
			"[data-column='inputs']",
		) as HTMLElement;
		expect(inputs.className).not.toMatch(/sticky/);
	});

	it("is one column below lg: every grid class waits for lg", () => {
		const places = twoColumnPage({ sticks: true, inputsStick: true });
		for (const slot of ["inputs", "result", "more"] as const)
			for (const name of places[slot]().split(" "))
				expect(
					["flex", "flex-col", "gap-6"].includes(name) ||
						name.startsWith("lg:"),
				).toBe(true);
		expect(
			places
				.root()
				.split(" ")
				.filter((c) => !c.startsWith("lg:")),
		).toEqual(["flex", "flex-col", "gap-6"]);
	});

	it("renders the root as the page's main, with the page's own classes", () => {
		renderInApp(
			<TwoColumnPage
				as="main"
				className="mx-auto page-width"
				inputs={<p>Fields</p>}
				result={<p>Result</p>}
			/>,
		);
		const main = screen.getByRole("main");
		expect(main.className).toContain("page-width");
		expect(main.className).toContain("lg:grid-cols-2");
		// The second row takes the rest, so a tall result opens no gap under the inputs (CR417-1).
		expect(main.className).toContain("lg:grid-rows-[auto_1fr]");
	});

	it("has no axe violations", async () => {
		const { container } = renderInApp(page);
		expect(await axe(container)).toHaveNoViolations();
	});
});
