// Tests only (#223): "Clear saved details" asks first, inline, then clears on the second press.

import { screen, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";

/**
 * Presses "Clear saved details", then the same button in its question: what a person does to
 * clear. `name` is the button's name in the page's language; the question is the only group whose
 * name starts as copy §11's does.
 */
export async function clearSaved(
	user: ReturnType<typeof userEvent.setup>,
	name = "Clear saved details",
) {
	await user.click(screen.getByRole("button", { name }));
	const question = screen.getByRole("group", {
		name: /^(This clears|Ini mengosongkan)/,
	});
	await user.click(within(question).getByRole("button", { name }));
}
