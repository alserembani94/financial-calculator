import { act, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { Button } from "../components/Button";
import { renderInApp } from "../test/render";
import { stubResizableWidth } from "../test/width";
import { PageRow, PageRows, PageSide } from "./PageRows";

/** The blocks kept in view now, by their text. */
const kept = () =>
	[...document.querySelectorAll("[data-sticks]")].map((el) => el.textContent);
const spans = () =>
	[...document.querySelectorAll<HTMLElement>("[data-span]")].map(
		(el) => el.dataset.span,
	);

/** Every element's height, as a layout engine would give it (happy-dom has none). */
function stubHeights(height: number) {
	let now = height;
	vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
		() => now,
	);
	return (to: number) => {
		now = to;
		act(() => {
			window.dispatchEvent(new Event("resize"));
		});
	};
}

const stickyRow = (
	<PageRows>
		<PageRow
			split="5/7"
			sticky="start"
			start={<Button>Details</Button>}
			end={<Button>Breakdown</Button>}
		/>
	</PageRows>
);

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe("PageRows (#522)", () => {
	it("splits each row as asked, and reads left then right, row by row", async () => {
		const user = userEvent.setup();
		const { container } = renderInApp(
			<PageRows as="main">
				<h1>Page</h1>
				<PageRow
					split="5/7"
					start={<Button>One</Button>}
					end={<Button>Two</Button>}
				/>
				<PageRow
					split="4/8"
					heading="Second row"
					start={<Button>Three</Button>}
					end={<Button>Four</Button>}
				/>
			</PageRows>,
		);
		expect(spans()).toEqual(["5", "7", "4", "8"]);
		for (const name of ["One", "Two", "Three", "Four"]) {
			await user.tab();
			expect(screen.getByRole("button", { name })).toHaveFocus();
		}
		expect(
			screen.getByRole("heading", { level: 2, name: "Second row" }),
		).toBeVisible();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("gives the full row to a side that's alone", () => {
		renderInApp(
			<PageRows>
				<PageRow split="5/7" start={null} end={<p>Right only</p>} />
				<PageRow split="6/6" start={<p>Left only</p>} end={null} />
			</PageRows>,
		);
		expect(spans()).toEqual(["12", "12"]);
	});

	it("shows nothing for a row with neither side, its heading included", () => {
		renderInApp(
			<PageRows>
				<PageRow split="6/6" heading="Gone" start={null} end={null} />
				<p>Rest</p>
			</PageRows>,
		);
		expect(screen.getByText("Rest")).toBeVisible();
		expect(screen.queryByText("Gone")).toBeNull();
	});

	it("keeps only the side asked for in view, while it fits with 2rem above and below", () => {
		stubResizableWidth(true);
		vi.stubGlobal("innerHeight", 900);
		// 900 − 4rem (64px) = 836: the most that fits.
		const resize = stubHeights(836);
		renderInApp(stickyRow);
		expect(kept()).toEqual(["Details"]);
		resize(837);
		expect(kept()).toEqual([]);
	});

	it("leaves what comes after a side kept in view out of what sticks", () => {
		stubResizableWidth(true);
		stubHeights(200);
		renderInApp(
			<PageRows>
				<PageSide span={12} sticky after={<p>After</p>}>
					<p>Kept</p>
				</PageSide>
			</PageRows>,
		);
		expect(kept()).toEqual(["Kept"]);
		expect(spans()).toEqual(["12"]);
		expect(screen.getByText("After")).toBeVisible();
	});

	it("never keeps a side in view below lg", () => {
		const width = stubResizableWidth(true);
		stubHeights(200);
		renderInApp(stickyRow);
		expect(kept()).toEqual(["Details"]);
		width.resize(false);
		expect(kept()).toEqual([]);
	});

	it("keeps the focused control and its element when the window crosses lg", () => {
		const width = stubResizableWidth(true);
		renderInApp(stickyRow);
		const button = screen.getByRole("button", { name: "Breakdown" });
		button.focus();
		width.resize(false);
		expect(button).toHaveFocus();
		width.resize(true);
		expect(button).toHaveFocus();
	});
});
