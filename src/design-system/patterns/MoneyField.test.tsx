import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { MoneyField } from "./MoneyField";

const nbsp = " ";

describe("MoneyField", () => {
	it("hands typed ringgit to the app as whole sen", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(<MoneyField label="Monthly salary" onChange={onChange} />);
		const input = screen.getByRole("textbox", { name: "Monthly salary" });
		await user.type(input, "5000.10");
		await user.tab();
		expect(onChange).toHaveBeenLastCalledWith(500010);
		expect(input).toHaveValue(`RM${nbsp}5,000.10`);
	});

	it("shows a value given in sen", () => {
		renderInApp(<MoneyField label="Monthly salary" defaultValue={426820} />);
		expect(screen.getByRole("textbox")).toHaveValue(`RM${nbsp}4,268.20`);
	});

	it("reports an empty field as null", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(
			<MoneyField
				label="Monthly salary"
				defaultValue={500000}
				onChange={onChange}
			/>,
		);
		await user.clear(screen.getByRole("textbox"));
		await user.tab();
		expect(onChange).toHaveBeenLastCalledWith(null);
	});

	it("reports the amount as typed, in sen, on every keystroke", async () => {
		const user = userEvent.setup();
		const onLiveChange = vi.fn();
		const onChange = vi.fn();
		renderInApp(
			<MoneyField
				label="Monthly salary"
				onLiveChange={onLiveChange}
				onChange={onChange}
			/>,
		);
		await user.type(screen.getByRole("textbox"), "35.5");
		expect(onLiveChange.mock.calls.map(([sen]) => sen)).toEqual([
			300, 3500, 3500, 3550,
		]);
		expect(onChange).not.toHaveBeenCalled();
	});

	it("refuses a third decimal place, so nothing typed is rounded away (#436)", async () => {
		const user = userEvent.setup();
		const onLiveChange = vi.fn();
		const onChange = vi.fn();
		renderInApp(
			<MoneyField
				label="Monthly salary"
				onLiveChange={onLiveChange}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		await user.type(input, "1.005");
		expect(input).toHaveValue("1.00");
		expect(onLiveChange).toHaveBeenLastCalledWith(100);
		await user.tab();
		expect(input).toHaveValue(`RM${nbsp}1.00`);
		expect(onChange).toHaveBeenLastCalledWith(100);
	});

	it("refuses a pasted amount with more decimal places than ringgit has", async () => {
		const user = userEvent.setup();
		const onLiveChange = vi.fn();
		renderInApp(
			<MoneyField label="Monthly salary" onLiveChange={onLiveChange} />,
		);
		const input = screen.getByRole("textbox");
		await user.click(input);
		await user.paste("1.005");
		expect(input).toHaveValue("");
		expect(onLiveChange).not.toHaveBeenCalled();
	});

	it("adds no digits after the sen when typed at the end of a formatted amount (#436)", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(
			<MoneyField
				label="Akaun Persaraan"
				defaultValue={0}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		// A click leaves the caret at the end, after the sen.
		await user.click(input);
		await user.keyboard("{End}68000");
		expect(input).toHaveValue(`RM${nbsp}0.00`);
		await user.tab();
		expect(onChange).not.toHaveBeenCalled();
	});

	it("keeps a minus sign whatever minValue is, for the screen to check (#436)", async () => {
		const user = userEvent.setup();
		const onLiveChange = vi.fn();
		const onChange = vi.fn();
		renderInApp(
			<MoneyField
				label="Instalment"
				onLiveChange={onLiveChange}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		await user.type(input, "-500");
		expect(input).toHaveValue("-500");
		expect(onLiveChange.mock.calls.map(([sen]) => sen)).toEqual([
			null,
			-500,
			-5000,
			-50000,
		]);
		await user.tab();
		expect(input).toHaveValue(`-RM${nbsp}500.00`);
		expect(onChange).toHaveBeenLastCalledWith(-50000);
	});

	it('reads "-0" as RM 0.00, with no minus sign (CR436-6)', async () => {
		const user = userEvent.setup();
		const onLiveChange = vi.fn();
		const onChange = vi.fn();
		renderInApp(
			<MoneyField
				label="Instalment"
				onLiveChange={onLiveChange}
				onChange={onChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		await user.type(input, "-0");
		expect(Object.is(onLiveChange.mock.calls.at(-1)?.[0], 0)).toBe(true);
		await user.tab();
		expect(input).toHaveValue(`RM${nbsp}0.00`);
		expect(Object.is(onChange.mock.calls.at(-1)?.[0], 0)).toBe(true);
	});

	it("keeps what's typed when its live value comes back as its value", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		function LiveControlled() {
			const [sen, setSen] = useState<number | null>(null);
			return (
				<MoneyField
					label="Monthly salary"
					value={sen}
					onLiveChange={setSen}
					onChange={onChange}
				/>
			);
		}
		renderInApp(<LiveControlled />);
		const input = screen.getByRole("textbox");
		await user.type(input, "5000");
		expect(input).toHaveValue("5000");
		await user.tab();
		expect(input).toHaveValue(`RM${nbsp}5,000.00`);
		expect(onChange).toHaveBeenLastCalledWith(500000);
	});

	it("takes a pasted amount with RM in it", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(<MoneyField label="Monthly salary" onChange={onChange} />);
		await user.click(screen.getByRole("textbox"));
		await user.paste(`RM${nbsp}3,500.50`);
		await user.tab();
		expect(onChange).toHaveBeenLastCalledWith(350050);
	});

	it("keeps an amount above maxValue as typed, for the screen to check", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		renderInApp(
			<MoneyField
				label="Monthly salary"
				maxValue={10_000_000}
				onChange={onChange}
			/>,
		);
		await user.type(screen.getByRole("textbox"), "200000");
		await user.tab();
		expect(onChange).toHaveBeenLastCalledWith(20_000_000);
	});

	it("treats a pasted run of digits too long to hold as not an amount", async () => {
		const user = userEvent.setup();
		const onChange = vi.fn();
		const onLiveChange = vi.fn();
		renderInApp(
			<MoneyField
				label="Monthly salary"
				defaultValue={500000}
				onChange={onChange}
				onLiveChange={onLiveChange}
			/>,
		);
		const input = screen.getByRole("textbox");
		await user.clear(input);
		await user.paste("9".repeat(400));
		expect(onLiveChange).toHaveBeenLastCalledWith(null);
		await user.tab();
		expect(onChange).toHaveBeenLastCalledWith(null);
		expect(input).toHaveValue("");
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<MoneyField
				label="Monthly salary"
				description="Before deductions, without allowances."
			/>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
