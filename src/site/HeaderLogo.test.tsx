import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { getRouter } from "#/router";

// The root route loads the devtools in development, which tests are; they aren't under test.
vi.mock("#/devtools", () => ({ default: () => null }));

/** The whole app at an address, as a visit to it would load it. */
async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	return { router, ...view };
}

const logo = () => screen.getByRole("link", { name: "petawang" });

describe("the header logo", () => {
	it.each([
		"/salary",
		"/epf",
		"/socso",
		"/eis",
		"/pcb",
		"/about",
		"/no-such-page",
	])("links to the homepage on %s, inside the header", async (path) => {
		await visit(path);
		expect(logo().getAttribute("href")).toBe("/");
		expect(logo().closest("header")).not.toBeNull();
	});

	it("takes the person to the Salary page in the app, and focus to its heading", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/epf");
		// Every focus move, not only the last (#44): the logo, then the new page's h1.
		const focused: string[] = [];
		const record = (e: FocusEvent) => {
			const el = e.target as HTMLElement;
			focused.push(`${el.tagName} ${el.textContent}`);
		};
		document.addEventListener("focusin", record);
		// Every title set, so no wrong title shown for a moment can pass (QA11-1).
		const titles: string[] = [];
		const title = Object.getOwnPropertyDescriptor(Document.prototype, "title");
		Object.defineProperty(document, "title", {
			configurable: true,
			get: () => title?.get?.call(document),
			set: (v: string) => {
				titles.push(v);
				title?.set?.call(document, v);
			},
		});
		try {
			await user.click(logo());
			await waitFor(() =>
				expect(router.state.matches.at(-1)?.routeId).toBe("/salary"),
			);
			await waitFor(() =>
				expect(document.activeElement).toBe(
					screen.getByRole("heading", { level: 1, name: "Salary breakdown" }),
				),
			);
		} finally {
			document.removeEventListener("focusin", record);
			Reflect.deleteProperty(document, "title");
		}
		expect(titles).toEqual([
			"Salary take-home calculator for Malaysia · Petawang",
		]);
		expect(focused).toEqual(["A petawang", "H1 Salary breakdown"]);
		expect(router.state.location.pathname).toBe("/salary");
	});

	it("loads the homepage as a whole page from the not-found page, as its other link does", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/no-such-page");
		// happy-dom can't load a document: stop at the router's call.
		const navigate = vi.spyOn(router, "navigate").mockResolvedValue(undefined);
		await user.click(logo());
		expect(navigate).toHaveBeenCalledExactlyOnceWith({
			href: "/",
			reloadDocument: true,
		});
	});

	it("shows the design system's focus ring when reached by keyboard", async () => {
		const user = userEvent.setup();
		await visit("/epf");
		await user.tab();
		expect(document.activeElement).toBe(logo());
		expect(logo().hasAttribute("data-focus-visible")).toBe(true);
		expect(logo().className).toContain("data-focus-visible:outline-focus-ring");
	});

	it("on the Salary page, replaces its history entry instead of adding one Back would repeat", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/salary");
		const navigate = vi.spyOn(router, "navigate");
		await user.click(logo());
		expect(navigate).toHaveBeenCalledWith({ href: "/", replace: true });
		await waitFor(() =>
			expect(router.state.matches.at(-1)?.routeId).toBe("/salary"),
		);
		expect(router.history.length).toBe(1);
	});
});
