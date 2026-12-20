// Tests only (#321, CR321-16): a guide or education page as a reader meets it, for the tests that
// render one (CheckFirmPage, EpfAccounts): its text as it reads, and a visit to its address.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen } from "@testing-library/react";
import { getRouter } from "#/router";

/** Text as it reads: a no-break space as a space, no word joiner (U+2060), spaces run together. */
export const norm = (value: string) =>
	value
		.replace(/[ ⁠]/g, (c) => (c === " " ? " " : ""))
		.replace(/\s+/g, " ")
		.trim();
/** A node's text as it reads, each block apart from the next. */
export const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, dt, dd, h1, h2, h3"))
		block.append(" ");
	return norm(copy.textContent ?? "");
};

/** The app at `path`, as a reader opens it, once its h1 is shown. */
export async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

/**
 * A page's main text with each block on its own line, as the proper-name allow-lists read it
 * (`capitalisedIn`): a block's first word starts a line, so it isn't taken for a name.
 */
export async function pageLines(path: string) {
	const { container, unmount } = await visit(path);
	const copy = container.querySelector("main")?.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, dt, dd, h1, h2, h3"))
		block.prepend("\n");
	unmount();
	return (copy.textContent ?? "")
		.replace(/\u2060/g, "")
		.replace(/[^\S\n]+/g, " ");
}
