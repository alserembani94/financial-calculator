import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen } from "@testing-library/react";
import { getRouter } from "#/router";

/** Tests only: the whole app at `path`, as a person opens it, once its h1 and its title are there. */
export async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	// The root sets the title in an effect, after the render.
	await act(async () => {});
	return { router, ...view };
}
