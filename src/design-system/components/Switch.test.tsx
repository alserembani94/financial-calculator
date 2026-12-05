import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { Switch } from "./Switch";

describe("Switch", () => {
	it("is a switch named by its label, and reads its description", () => {
		renderInApp(
			<Switch description="SOCSO's 24-hour cover.">
				Include LINDUNG 24 Jam
			</Switch>,
		);
		const toggle = screen.getByRole("switch", {
			name: "Include LINDUNG 24 Jam",
		});
		expect(toggle).toHaveAccessibleDescription("SOCSO's 24-hour cover.");
	});

	it("flips on click and with Space", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(<Switch onChange={onChange}>Include LINDUNG 24 Jam</Switch>);
		const toggle = screen.getByRole("switch");

		await user.click(screen.getByText("Include LINDUNG 24 Jam"));
		expect(toggle).toBeChecked();
		await user.keyboard(" ");
		expect(toggle).not.toBeChecked();
		expect(onChange).toHaveBeenCalledTimes(2);
	});

	it("can't be flipped when disabled", async () => {
		const user = userEvent.setup();
		renderInApp(
			<Switch isDisabled defaultSelected>
				Include LINDUNG 24 Jam
			</Switch>,
		);
		await user.click(screen.getByText("Include LINDUNG 24 Jam"));
		expect(screen.getByRole("switch")).toBeChecked();
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<div>
				<Switch defaultSelected description="SOCSO's 24-hour cover.">
					Include LINDUNG 24 Jam
				</Switch>
				<Switch isDisabled>Disabled</Switch>
			</div>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
