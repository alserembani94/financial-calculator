// A build without the Malay pages (launch-switch.ts, as production was until #114, and would be
// again with the switch off): no page shows
// the language switch, and nothing on a page links to /ms (#109).

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { getRouter } from "#/router";

// What `malayDefine(false)` gives a production build with the launch switch off. The unit run defines it on
// the global object, so it can be set here, before any module reads it.
vi.hoisted(() => vi.stubGlobal("__MALAY_PAGES__", false));
vi.mock("#/devtools", () => ({ default: () => null }));

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await act(async () => {});
	return { router, ...view };
}

describe("with the Malay pages switched off", () => {
	it.each([
		"/salary",
		"/commitments",
		"/map",
		"/epf",
		"/socso",
		"/eis",
		"/pcb",
		"/about",
		"/no-such-page",
	])("%s has no language switch and no link to /ms", async (path) => {
		const { container } = await visit(path);
		// The page did render: its header and Change display.
		const display = screen.getByRole("button", { name: "Change display" });
		// Where it was before the switch: a child of the header's row, or of Salary's actions, with
		// no wrapper added for the switch (QA109-3).
		expect(display.parentElement?.className).not.toBe(
			"flex items-center gap-1",
		);
		expect(container.querySelectorAll("a[hreflang]")).toHaveLength(0);
		expect(screen.queryByRole("link", { name: "Bahasa Melayu" })).toBeNull();
		const hrefs = [...container.querySelectorAll("a[href]")].map((a) =>
			a.getAttribute("href"),
		);
		expect(hrefs.length).toBeGreaterThan(0);
		expect(hrefs.filter((h) => /^\/ms(?:[/?#]|$)/.test(h ?? ""))).toEqual([]);
	});

	it.each(["/salary", "/epf", "/no-such-page"])(
		"%s: the Menu drawer has no language entry, not even its heading (#122)",
		async (path) => {
			await visit(path);
			await userEvent
				.setup()
				.click(screen.getByRole("button", { name: "Menu" }));
			const drawer = await screen.findByRole("dialog", { name: "Menu" });
			// The drawer did render: its pages and choices.
			// 18 since #321: How to check a firm or scheme, and Your EPF accounts under two groups; 19
			// with the Simulator (#317).
			expect(within(drawer).getAllByRole("link")).toHaveLength(19);
			expect(within(drawer).getAllByRole("radiogroup")).toHaveLength(2);
			expect(
				within(drawer).queryByRole("heading", { name: "Language" }),
			).toBeNull();
			expect(drawer.querySelectorAll("a[hreflang]")).toHaveLength(0);
			const hrefs = [...document.querySelectorAll("a[href]")].map((a) =>
				a.getAttribute("href"),
			);
			expect(hrefs.filter((h) => /^\/ms(?:[/?#]|$)/.test(h ?? ""))).toEqual([]);
		},
	);
});
