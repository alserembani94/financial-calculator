// React Aria reads its own words from the table `supplyReactAriaStrings` gives it (#107). Here
// that table is a marked copy of the site's, given before anything renders, as src/main.tsx does:
// each word React Aria shows or announces must be the marked one, so it can only have come from
// the table. React Aria keeps the table for the page's life, so this file has it to itself
// (vitest gives each test file its own window and modules).

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Dialog, NumberField, Select, SelectItem } from "#/design-system";
import { renderInApp } from "#/design-system/test/render";
import { supplyReactAriaStrings } from "./react-aria-strings";
import { REACT_ARIA } from "./wording";

/** Each of the site's React Aria words, marked: "Dismiss" becomes "‹Dismiss›". */
const marked = Object.fromEntries(
	Object.entries(REACT_ARIA).map(([pkg, words]) => [
		pkg,
		Object.fromEntries(
			Object.entries(words).map(([key, value]) => [
				key,
				typeof value === "function"
					? (args: { fieldLabel: string }) => `‹${value(args)}›`
					: `‹${value}›`,
			]),
		),
	]),
);
// Without one package, to show React Aria refuses to fall back to its own English.
const { "@react-aria/menu": _menu, ...withoutMenu } = marked;
supplyReactAriaStrings("en", withoutMenu);

describe("React Aria's own words come from the supplied table", () => {
	it("names a dialog's hidden Dismiss buttons from it", () => {
		renderInApp(
			<Dialog title="How PCB is worked out" closeLabel="Close" defaultOpen>
				Your yearly tax, spread over 12 months.
			</Dialog>,
		);
		expect(
			screen.getAllByRole("button", { name: "‹Dismiss›", hidden: true }),
		).not.toHaveLength(0);
		expect(
			screen.queryAllByRole("button", { name: "Dismiss", hidden: true }),
		).toEqual([]);
	});

	it("gives a stepper field its role name and its Empty announcement from it", async () => {
		const user = userEvent.setup();
		renderInApp(
			<NumberField
				label="Children under 18"
				showStepper
				incrementAriaLabel="Increase Children under 18"
				decrementAriaLabel="Decrease Children under 18"
				defaultValue={1}
			/>,
		);
		const box = screen.getByRole("textbox", { name: "Children under 18" });
		expect(box).toHaveAttribute("aria-roledescription", "‹Number field›");
		await user.click(box);
		await user.clear(box);
		await waitFor(() =>
			expect(document.querySelector("[data-live-announcer]")).toHaveTextContent(
				"‹Empty›",
			),
		);
	});

	it("leaves the stepper's button names to the caller's words, not the table's", () => {
		renderInApp(
			<NumberField
				label="Children under 18"
				showStepper
				incrementAriaLabel="Increase Children under 18"
				decrementAriaLabel="Decrease Children under 18"
			/>,
		);
		expect(
			screen.getByRole("button", { name: "Increase Children under 18" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Decrease Children under 18" }),
		).toBeInTheDocument();
	});

	it("fails, rather than falling back to English, for a package the table doesn't have", () => {
		expect(() =>
			renderInApp(
				<Select label="Marital status" placeholder="Choose one">
					<SelectItem id="single">Single</SelectItem>
				</Select>,
			),
		).toThrow('Strings for package "@react-aria/menu"');
	});
});
