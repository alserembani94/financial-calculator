import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { renderInApp } from "../test/render";
import { ThemeSwitcher, themeStorageKey } from "./ThemeSwitcher";

afterEach(() => {
	localStorage.clear();
	document.documentElement.removeAttribute("data-theme");
});

describe("ThemeSwitcher", () => {
	it("defaults to following the device, named Appearance", () => {
		renderInApp(<ThemeSwitcher />);
		expect(
			screen.getByRole("radiogroup", { name: "Appearance" }),
		).toBeInTheDocument();
		expect(screen.getByRole("radio", { name: "Same as device" })).toBeChecked();
		expect(document.documentElement).not.toHaveAttribute("data-theme");
	});

	it("sets the theme on the page and remembers it in this browser", async () => {
		const user = userEvent.setup();
		renderInApp(<ThemeSwitcher />);

		await user.click(screen.getByText("Dark"));
		expect(document.documentElement).toHaveAttribute("data-theme", "dark");
		expect(localStorage.getItem(themeStorageKey)).toBe("dark");

		await user.click(screen.getByText("Same as device"));
		expect(document.documentElement).not.toHaveAttribute("data-theme");
		expect(localStorage.getItem(themeStorageKey)).toBeNull();
	});

	it("starts from the saved choice", () => {
		localStorage.setItem(themeStorageKey, "light");
		renderInApp(<ThemeSwitcher />);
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
		const { container } = renderInApp(<ThemeSwitcher />);
		expect(await axe(container)).toHaveNoViolations();
	});
});
