import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { Money } from "./MoneyText";

const nbsp = "\u00a0";

describe("Money", () => {
	it("shows the amount with a quiet RM, kept together", () => {
		const { container } = renderInApp(<Money sen={426820} />);
		const whole = container.firstElementChild as HTMLElement;
		expect(whole.className).toContain("whitespace-nowrap");
		expect(whole.textContent).toBe(`RM${nbsp}4,268.20`);
		const rm = whole.querySelector("span") as HTMLElement;
		expect(rm.textContent).toBe("RM");
		expect(rm.className).toContain("text-content-tertiary");
	});

	it("keeps a minus sign ahead of a quiet RM", () => {
		const { container } = renderInApp(<Money sen={-1250} />);
		const whole = container.firstElementChild as HTMLElement;
		expect(whole.textContent).toBe(`-RM${nbsp}12.50`);
		expect(whole.querySelector("span")?.textContent).toBe("RM");
	});

	it("when breakable, offers a break after each comma only, RM kept with the first group", () => {
		const { container } = renderInApp(<Money sen={106201974} breakable />);
		const whole = container.firstElementChild as HTMLElement;
		expect(whole.className).not.toContain("whitespace-nowrap");
		expect(whole.textContent).toBe(`RM${nbsp}1,062,019.74`);
		expect(whole.querySelectorAll("wbr")).toHaveLength(2);
		expect(whole.innerHTML).toContain(",<wbr>062,<wbr>019.74");
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(
			<p>
				Take-home <Money sen={426820} />
			</p>,
		);
		expect(await axe(container)).toHaveNoViolations();
	});
});
