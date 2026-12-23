import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "#/design-system/test/render";
import { stubResizableWidth } from "#/design-system/test/width";
import { getRouter } from "#/router";
import { DisplaySettings } from "./DisplaySettings";
import { DISPLAY } from "./wording";

vi.mock("#/devtools", () => ({ default: () => null }));

// Laptop and wider, the only width the header shows the button at (#122); a phone has the same
// choices in the Menu drawer.
beforeEach(() => {
	stubResizableWidth(true);
});

afterEach(() => {
	vi.unstubAllGlobals();
	localStorage.clear();
	document.documentElement.removeAttribute("data-theme");
	document.documentElement.removeAttribute("data-motion");
});

const opener = () => screen.getByRole("button", { name: DISPLAY.button });

describe("DisplaySettings", () => {
	it("shows only its button until opened", () => {
		renderInApp(<DisplaySettings />);
		expect(opener()).toBeInTheDocument();
		expect(screen.queryByRole("radiogroup")).toBeNull();
	});

	it("opens a panel named Display, with Appearance and Motion labelled", async () => {
		const user = userEvent.setup();
		renderInApp(<DisplaySettings />);
		await user.click(opener());
		const panel = screen.getByRole("dialog", { name: DISPLAY.title });
		expect(
			within(panel).getByRole("radiogroup", { name: DISPLAY.appearance }),
		).toBeInTheDocument();
		expect(
			within(panel).getByRole("radiogroup", { name: DISPLAY.motion }),
		).toBeInTheDocument();
		// The labels are visible words, not only accessible names (spec #13 §8).
		expect(within(panel).getByText(DISPLAY.appearance)).toBeVisible();
		expect(within(panel).getByText(DISPLAY.motion)).toBeVisible();
	});

	it("applies and keeps each choice at once", async () => {
		const user = userEvent.setup();
		renderInApp(<DisplaySettings />);
		await user.click(opener());
		await user.click(screen.getByText("Dark"));
		await user.click(screen.getByText("Less"));
		expect(document.documentElement).toHaveAttribute("data-theme", "dark");
		expect(document.documentElement).toHaveAttribute("data-motion", "reduced");
		expect(localStorage.getItem("petawang-theme")).toBe("dark");
		expect(localStorage.getItem("petawang-motion")).toBe("reduced");
	});

	it("holds the compact choices, one short word each", async () => {
		const user = userEvent.setup();
		renderInApp(<DisplaySettings />);
		await user.click(opener());
		expect(
			screen.getAllByRole("radio").map((r) => r.closest("label")?.textContent),
		).toEqual(["Device", "Light", "Dark", "Device", "Less", "Full"]);
	});

	it("closes when the window narrows below lg, where its button is hidden, and stays closed (QA122-2)", async () => {
		const width = stubResizableWidth(true);
		const user = userEvent.setup();
		renderInApp(<DisplaySettings />);
		await user.click(opener());
		expect(screen.getByRole("dialog")).toBeInTheDocument();
		width.resize(false);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		width.resize(true);
		expect(screen.queryByRole("dialog")).toBeNull();
		await user.click(opener());
		expect(screen.getByRole("dialog")).toBeInTheDocument();
	});

	it("closes on Escape and gives focus back to its button", async () => {
		const user = userEvent.setup();
		renderInApp(<DisplaySettings />);
		await user.click(opener());
		await user.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(opener()).toHaveFocus();
	});

	const blocked = () => {
		throw new Error("blocked");
	};
	for (const [what, storage] of [
		["blocked", { getItem: blocked, setItem: blocked, removeItem: blocked }],
		[
			"read-only (full)",
			{ getItem: () => null, setItem: blocked, removeItem: blocked },
		],
	] as const)
		it(`with storage ${what}, keeps this visit's choices when opened again`, async () => {
			vi.stubGlobal("localStorage", storage);
			try {
				const user = userEvent.setup();
				renderInApp(<DisplaySettings />);
				await user.click(opener());
				await user.click(screen.getByText("Dark"));
				await user.click(screen.getByText("Less"));
				await user.keyboard("{Escape}");
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await user.click(opener());
				expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();
				expect(screen.getByRole("radio", { name: "Less" })).toBeChecked();
				expect(document.documentElement).toHaveAttribute("data-theme", "dark");
				expect(document.documentElement).toHaveAttribute(
					"data-motion",
					"reduced",
				);
			} finally {
				vi.unstubAllGlobals();
			}
		});

	it("has no accessibility violations, closed or open", async () => {
		const user = userEvent.setup();
		const { container } = renderInApp(<DisplaySettings />);
		expect(await axe(container)).toHaveNoViolations();
		await user.click(opener());
		expect(await axe(document.body)).toHaveNoViolations();
	});
});

describe("on every page (#22)", () => {
	for (const path of [
		"/salary",
		"/epf",
		"/socso",
		"/eis",
		"/pcb",
		"/about",
		"/no-such-page",
	])
		it(`${path}: the header has Change display, and the footer has no choices`, async () => {
			const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
			await act(() => router.load());
			render(<RouterProvider router={router} />);
			await screen.findByRole("heading", { level: 1 });
			const choices = () =>
				screen.queryAllByRole("radiogroup", { name: /Appearance|Motion/ });
			// The choices exist only inside the panel: none on the page until it opens, then its two.
			expect(choices()).toEqual([]);
			await userEvent.setup().click(
				within(screen.getByRole("banner")).getByRole("button", {
					name: DISPLAY.button,
				}),
			);
			expect(choices()).toHaveLength(2);
		});
});
