import { screen } from "@testing-library/react";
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

/** Every element's height, as a layout engine would give it (happy-dom has none). */
function stubHeights(height: number) {
	vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(
		height,
	);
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

	it("is one column below lg: every grid class waits for lg", () => {
		const places = twoColumnPage({ sticks: true });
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
	});

	it("has no axe violations", async () => {
		const { container } = renderInApp(page);
		expect(await axe(container)).toHaveNoViolations();
	});
});
