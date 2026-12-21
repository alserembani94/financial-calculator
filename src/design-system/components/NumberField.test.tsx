import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { CONTROLS } from "#/site/wording";
import { renderInApp } from "../test/render";
import { NumberField } from "./NumberField";

const nbsp = " ";

describe("NumberField", () => {
	it("formats ringgit when the field is left, not while typing", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(
			<NumberField
				label="Monthly salary"
				formatOptions={{ style: "currency", currency: "MYR" }}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox", { name: "Monthly salary" });

		await user.type(input, "5000");
		expect(input).toHaveValue("5000");

		await user.tab();
		expect(input).toHaveValue(`RM${nbsp}5,000.00`);
		expect(onChange).toHaveBeenLastCalledWith(5000);
	});

	it("opens a number keypad on phones", () => {
		renderInApp(<NumberField label="Age" />);
		expect(screen.getByRole("textbox")).toHaveAttribute("inputmode");
	});

	it("steps by one with the stepper and stops at its limits", async () => {
		const user = userEvent.setup();
		renderInApp(
			<NumberField
				label="Children under 18"
				showStepper
				incrementAriaLabel={CONTROLS.increase("Children under 18")}
				decrementAriaLabel={CONTROLS.decrease("Children under 18")}
				defaultValue={0}
				minValue={0}
				maxValue={2}
			/>,
		);
		const increase = screen.getByRole("button", { name: /increase/i });
		const decrease = screen.getByRole("button", { name: /decrease/i });

		expect(decrease).toBeDisabled();
		await user.click(increase);
		await user.click(increase);
		expect(screen.getByRole("textbox")).toHaveValue("2");
		expect(increase).toBeDisabled();
	});

	it("has no stepper by default", () => {
		renderInApp(<NumberField label="Age" />);
		expect(screen.queryByRole("button")).not.toBeInTheDocument();
	});

	it("shows the error message while invalid", () => {
		renderInApp(
			<NumberField
				label="Age"
				isInvalid
				errorMessage="Please enter an age between 16 and 100."
			/>,
		);
		expect(screen.getByRole("textbox")).toHaveAccessibleDescription(
			"Please enter an age between 16 and 100.",
		);
	});

	it("is a plain text box for free entry, so typing isn't announced as a spin button", () => {
		renderInApp(<NumberField label="Age" />);
		const input = screen.getByRole("textbox", { name: "Age" });
		expect(input).not.toHaveAttribute("aria-roledescription");
		expect(input).toHaveAttribute("inputmode", "decimal");
	});

	it("opens the numeric keypad for whole numbers", () => {
		renderInApp(
			<NumberField label="Age" formatOptions={{ maximumFractionDigits: 0 }} />,
		);
		expect(screen.getByRole("textbox")).toHaveAttribute("inputmode", "numeric");
	});

	it("refuses typing that couldn't become a number", async () => {
		const user = userEvent.setup();
		renderInApp(<NumberField label="Age" minValue={0} />);
		const input = screen.getByRole("textbox");
		await user.type(input, "3a-0x");
		expect(input).toHaveValue("30");
	});

	it("keeps a value outside its limits as typed, for the screen to check", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(
			<NumberField
				label="Age"
				minValue={15}
				maxValue={99}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		await user.type(input, "12");
		await user.tab();
		expect(input).toHaveValue("12");
		expect(onChange).toHaveBeenLastCalledWith(12);
	});

	it("reports each keystroke through onLiveChange, and null while it isn't a number", async () => {
		const user = userEvent.setup();
		const onLiveChange = vi.fn();
		const onChange = vi.fn();
		renderInApp(
			<NumberField
				label="Age"
				onLiveChange={onLiveChange}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		await user.type(input, "-4");
		await user.clear(input);
		expect(onLiveChange.mock.calls.map(([v]) => v)).toEqual([null, -4, null]);
		expect(onChange).not.toHaveBeenCalled();
	});

	it("calls onChange on Enter, and only when the number changed", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(<NumberField label="Age" onChange={onChange} />);
		const input = screen.getByRole("textbox");
		await user.type(input, "30{Enter}");
		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenLastCalledWith(30);
		await user.tab();
		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it("lets keys other than Enter reach what it's in, so Escape closes a dialog (#218)", async () => {
		const user = userEvent.setup();
		const onKeyDown = vi.fn();
		renderInApp(
			// biome-ignore lint/a11y/noStaticElementInteractions: listens for keys that bubble, as a dialog does
			<div onKeyDown={(event) => onKeyDown(event.key)}>
				<NumberField label="Age" />
			</div>,
		);
		await user.type(screen.getByRole("textbox"), "3{Escape}");
		expect(onKeyDown.mock.calls.map(([key]) => key)).toEqual(["3", "Escape"]);
	});

	it("shows a controlled value set from outside", () => {
		const { rerender } = renderInApp(
			<NumberField label="Age" value={30} onChange={() => {}} />,
		);
		expect(screen.getByRole("textbox")).toHaveValue("30");
		rerender(<NumberField label="Age" value={41} onChange={() => {}} />);
		expect(screen.getByRole("textbox")).toHaveValue("41");
	});

	it("reports typing in the stepper's box through onLiveChange too", async () => {
		const user = userEvent.setup();
		const onLiveChange = vi.fn();
		renderInApp(
			<NumberField
				label="Children under 18"
				showStepper
				incrementAriaLabel={CONTROLS.increase("Children under 18")}
				decrementAriaLabel={CONTROLS.decrease("Children under 18")}
				defaultValue={0}
				onLiveChange={onLiveChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		await user.clear(input);
		await user.type(input, "3");
		expect(onLiveChange).toHaveBeenLastCalledWith(3);
	});

	it("shows what a controlled parent holds when it changes the number", async () => {
		const user = userEvent.setup();
		function Capped() {
			const [value, setValue] = useState(5);
			return (
				<NumberField
					label="Age"
					value={value}
					onChange={(n) => setValue(Math.min(n, 10))}
				/>
			);
		}
		renderInApp(<Capped />);
		const input = screen.getByRole("textbox");
		await user.clear(input);
		await user.type(input, "70");
		await user.tab();
		expect(input).toHaveValue("10");
	});

	it("shows the old number when a controlled parent keeps it", async () => {
		const user = userEvent.setup();
		renderInApp(<NumberField label="Age" value={5} onChange={() => {}} />);
		const input = screen.getByRole("textbox");
		await user.clear(input);
		await user.type(input, "70");
		await user.tab();
		expect(input).toHaveValue("5");
	});

	it("keeps a minus sign when minValue is 0 or more, for the screen to check (#436)", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(
			<NumberField
				label="Months left"
				formatOptions={{ maximumFractionDigits: 0 }}
				minValue={0}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		await user.type(input, "-3");
		expect(input).toHaveValue("-3");
		await user.tab();
		expect(input).toHaveValue("-3");
		expect(onChange).toHaveBeenLastCalledWith(-3);
	});

	it("keeps a fraction typed in a whole-number field, for the screen to check (#436)", async () => {
		const user = userEvent.setup();
		const onLiveChange = vi.fn();
		const onChange = vi.fn();
		renderInApp(
			<NumberField
				label="Age"
				formatOptions={{ maximumFractionDigits: 0 }}
				minValue={0}
				onLiveChange={onLiveChange}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		await user.type(input, "27.5");
		expect(input).toHaveValue("27.5");
		expect(onLiveChange.mock.calls.map(([n]) => n)).toEqual([2, 27, 27, 27.5]);
		await user.tab();
		expect(input).toHaveValue("27.5");
		expect(onChange).toHaveBeenLastCalledWith(27.5);
	});

	it('reads a decimal point in a whole-number field: "1200.0" is 1,200, never 12,000 (#436)', async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(
			<NumberField
				label="Months left"
				formatOptions={{ maximumFractionDigits: 0 }}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		await user.type(input, "1200.0");
		await user.tab();
		expect(input).toHaveValue("1,200");
		expect(onChange).toHaveBeenLastCalledWith(1200);
	});

	it('keeps every decimal typed in a whole-number field: "27.04" isn\'t rounded to a whole 27 (CR436-7)', async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(
			<NumberField
				label="Age"
				formatOptions={{ maximumFractionDigits: 0 }}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		await user.type(input, "27.04");
		await user.tab();
		expect(input).toHaveValue("27.04");
		expect(onChange).toHaveBeenLastCalledWith(27.04);
	});

	it("hands out the number as shown, rounded by the format", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(<NumberField label="Rate" onChange={onChange} />);
		const input = screen.getByRole("textbox");
		await user.type(input, "1.23456");
		await user.tab();
		expect(input).toHaveValue("1.235");
		expect(onChange).toHaveBeenLastCalledWith(1.235);
	});

	it("doesn't report a keystroke the stepper's box refuses", async () => {
		const user = userEvent.setup();
		const onLiveChange = vi.fn();
		renderInApp(
			<NumberField
				label="Children under 18"
				showStepper
				incrementAriaLabel={CONTROLS.increase("Children under 18")}
				decrementAriaLabel={CONTROLS.decrease("Children under 18")}
				defaultValue={3}
				minValue={0}
				onLiveChange={onLiveChange}
			/>,
		);
		await user.type(screen.getByRole("textbox"), "x");
		expect(onLiveChange).not.toHaveBeenCalled();
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<div>
				<NumberField label="Age" description="Your age on 1 January." />
				<NumberField
					label="Children under 18"
					showStepper
					incrementAriaLabel={CONTROLS.increase("Children under 18")}
					decrementAriaLabel={CONTROLS.decrease("Children under 18")}
					defaultValue={1}
					minValue={0}
				/>
				<NumberField
					label="Monthly salary"
					isInvalid
					errorMessage="Please enter a salary of RM 1 or more."
				/>
			</div>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
