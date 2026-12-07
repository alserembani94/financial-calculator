import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { NOT_FOUND } from "./NotFoundScreen";

// The root route loads the devtools in development, which tests are; they aren't under test.
vi.mock("#/devtools", () => ({ default: () => null }));

/** The whole app at an address, as a visit to it would load it. */
async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	return { router, ...view };
}

const heading = () =>
	screen.queryByRole("heading", { name: NOT_FOUND.heading, level: 1 });

describe("the not-found page (#25)", () => {
	it.each([
		"/no-such-page",
		"/salary/more",
		// Addresses are case-sensitive, like the host's files (#31).
		"/Salary",
		"/SALARY",
	])("is what %s shows", async (path) => {
		const { container } = await visit(path);
		expect(heading()).not.toBeNull();
		expect(screen.getByText(NOT_FOUND.message)).toBeDefined();
		expect(
			screen.getByRole("link", { name: NOT_FOUND.link }).getAttribute("href"),
		).toBe("/salary");
		expect(container.querySelector("main")).not.toBeNull();
		expect(await axe(container)).toHaveNoViolations();
	});

	it("links to the Salary screen with a whole page load, so its own title comes with it", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/no-such-page");
		// happy-dom can't load a document: stop at the router's call.
		const navigate = vi.spyOn(router, "navigate").mockResolvedValue(undefined);
		await user.click(screen.getByRole("link", { name: NOT_FOUND.link }));
		expect(navigate).toHaveBeenCalledExactlyOnceWith({
			href: "/salary",
			reloadDocument: true,
		});
	});

	it("isn't shown at the Salary screen's own address", async () => {
		const { router } = await visit("/salary");
		expect(router.state.matches.at(-1)?.routeId).toBe("/salary");
		expect(heading()).toBeNull();
	});
});
