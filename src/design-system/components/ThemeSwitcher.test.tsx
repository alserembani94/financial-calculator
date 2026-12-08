import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { DISPLAY } from "#/site/wording";
import { renderInApp } from "../test/render";
import { ThemeSwitcher, themeStorageKey } from "./ThemeSwitcher";

/** The site's words, as the header's display settings pass them. */
const words = {
	"aria-label": DISPLAY.appearance,
	deviceLabel: DISPLAY.themes.device,
	lightLabel: DISPLAY.themes.light,
	darkLabel: DISPLAY.themes.dark,
};

afterEach(() => {
	localStorage.clear();
	document.documentElement.removeAttribute("data-theme");
});

describe("ThemeSwitcher", () => {
	it("defaults to following the device, named Appearance from the site's words", () => {
		renderInApp(<ThemeSwitcher {...words} />);
		expect(
			screen.getByRole("radiogroup", { name: "Appearance" }),
		).toBeInTheDocument();
		expect(screen.getByRole("radio", { name: "Same as device" })).toBeChecked();
		expect(document.documentElement).not.toHaveAttribute("data-theme");
	});

	it("sets the theme on the page and remembers it in this browser", async () => {
		const user = userEvent.setup();
		renderInApp(<ThemeSwitcher {...words} />);

		await user.click(screen.getByText("Dark"));
		expect(document.documentElement).toHaveAttribute("data-theme", "dark");
		expect(localStorage.getItem(themeStorageKey)).toBe("dark");

		await user.click(screen.getByText("Same as device"));
		expect(document.documentElement).not.toHaveAttribute("data-theme");
		expect(localStorage.getItem(themeStorageKey)).toBeNull();
	});

	it("starts from the saved choice", () => {
		localStorage.setItem(themeStorageKey, "light");
		renderInApp(<ThemeSwitcher {...words} />);
		expect(screen.getByRole("radio", { name: "Light" })).toBeChecked();
	});

	it("takes its words as props", () => {
		renderInApp(
			<ThemeSwitcher
				aria-label="Tampilan"
				deviceLabel="Ikut peranti"
				lightLabel="Cerah"
				darkLabel="Gelap"
			/>,
		);
		expect(
			screen.getByRole("radiogroup", { name: "Tampilan" }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("radio", { name: "Ikut peranti" }),
		).toBeInTheDocument();
	});

	it("has no accessibility violations", async () => {
		const { container } = renderInApp(<ThemeSwitcher {...words} />);
		expect(await axe(container)).toHaveNoViolations();
	});
});
