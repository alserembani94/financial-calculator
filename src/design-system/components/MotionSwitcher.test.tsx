import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { DISPLAY } from "#/site/wording";
import { isMotionReduced, motionStorageKey } from "../lib/motion";
import { renderInApp } from "../test/render";
import { MotionSwitcher } from "./MotionSwitcher";

/** The site's words, as the header's display settings pass them. */
const words = {
	"aria-label": DISPLAY.motion,
	deviceLabel: DISPLAY.motions.device,
	reducedLabel: DISPLAY.motions.reduced,
	fullLabel: DISPLAY.motions.full,
};

afterEach(() => {
	localStorage.clear();
	document.documentElement.removeAttribute("data-motion");
});

describe("MotionSwitcher", () => {
	it("defaults to following the device, named Motion from the site's words", () => {
		renderInApp(<MotionSwitcher {...words} />);
		expect(
			screen.getByRole("radiogroup", { name: "Motion" }),
		).toBeInTheDocument();
		expect(screen.getByRole("radio", { name: "Same as device" })).toBeChecked();
		expect(document.documentElement).not.toHaveAttribute("data-motion");
	});

	it("sets less or full motion on the page, which JavaScript motion follows", async () => {
		const user = userEvent.setup();
		renderInApp(<MotionSwitcher {...words} />);

		await user.click(screen.getByText("Less motion"));
		expect(document.documentElement).toHaveAttribute("data-motion", "reduced");
		expect(localStorage.getItem(motionStorageKey)).toBe("reduced");
		expect(isMotionReduced()).toBe(true);

		await user.click(screen.getByText("Full motion"));
		expect(document.documentElement).toHaveAttribute("data-motion", "full");
		expect(isMotionReduced()).toBe(false);

		await user.click(screen.getByText("Same as device"));
		expect(document.documentElement).not.toHaveAttribute("data-motion");
		expect(localStorage.getItem(motionStorageKey)).toBeNull();
	});

	it("starts from the saved choice", () => {
		localStorage.setItem(motionStorageKey, "reduced");
		renderInApp(<MotionSwitcher {...words} />);
		expect(screen.getByRole("radio", { name: "Less motion" })).toBeChecked();
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(<MotionSwitcher {...words} />);
		expect(await axe(container)).toHaveNoViolations();
	});
});
