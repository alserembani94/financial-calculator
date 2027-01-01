// What the header offers beside the navigation on laptop and wider: Edit details on every page and
// Change display's compact choices (#121), and the language link (#217).

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { stubResizableWidth } from "#/design-system/test/width";
import { salaryStorageKey } from "#/salary/storage";
import {
	DISPLAY,
	freshHeader,
	header,
	NAV,
	nav,
	visit,
	W,
	WS,
} from "./test/header";

freshHeader();

vi.mock("#/devtools", () => ({ default: () => null }));

const salaryBox = () =>
	screen.getByRole("textbox", { name: WS.FIELDS.salary.label });

/** As a laptop or a phone: every `min-width` query matches, or none does. */

/** Saved details, so Salary is a return visit: below `lg` its form starts closed. */
const saved = () =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-12-01",
		}),
	);

const editLink = () =>
	within(header()).queryByRole("link", { name: W.NAV.edit });

const addLink = () => within(header()).queryByRole("link", { name: W.NAV.add });

// #217 (map #189): room in the laptop row for More and the pages to come.
describe("the header's language link and Change display (#217)", () => {
	for (const [path, short, name, display] of [
		["/salary", "BM", "Bahasa Melayu", "Change display"],
		["/ms/salary", "EN", "English", "Tukar paparan"],
		["/map", "BM", "Bahasa Melayu", "Change display"],
		["/ms/map", "EN", "English", "Tukar paparan"],
	] as const)
		it(`${path}: the language link shows "${short}", is named "${name}", and Change display is its icon, named "${display}"`, async () => {
			await visit(path);
			const link = within(header()).getByRole("link", {
				name: `${short} ${name}`,
			});
			// The words shown start the name, for voice control (WCAG 2.5.3, QA217-1).
			expect(link).toHaveAccessibleName(`${short} ${name}`);
			expect(link.querySelector(".sr-only")).toHaveTextContent(name);
			expect(link.textContent?.replace(name, "").trim()).toBe(short);
			const button = within(header()).getByRole("button", { name: display });
			expect(button).toHaveTextContent("");
			expect(button.querySelector("svg")).not.toBeNull();
		});

	it("keeps the full name in the drawer, which has room for it", async () => {
		const user = userEvent.setup();
		await visit("/epf");
		await user.click(within(header()).getByRole("button", { name: NAV.menu }));
		const drawer = await screen.findByRole("dialog", { name: NAV.menu });
		expect(
			within(drawer).getByRole("link", { name: "Bahasa Melayu" }),
		).toHaveTextContent(/^Bahasa Melayu$/);
	});
});

describe("Edit details on every page (#121)", () => {
	for (const path of [
		"/map",
		"/epf",
		"/socso",
		"/eis",
		"/pcb",
		"/about",
		"/no-such-page",
	])
		for (const prefix of ["", "/ms"])
			it(`${prefix}${path}: a link to Salary with the form open, in the page's language`, async () => {
				saved();
				await visit(`${prefix}${path}`);
				expect(editLink()).toHaveAttribute("href", `${prefix}/salary#edit`);
				// In the look of Salary's own Edit details button, at every width (#122).
				expect(editLink()).toHaveClass("border-interactive-secondary");
				expect(editLink()?.className).not.toMatch(
					/(?:^|\s)(?:max-lg:)?hidden(?:\s|$)/,
				);
			});

	it("isn't on Salary, which has its own button below lg and an open form from lg", async () => {
		saved();
		stubResizableWidth(false);
		await visit("/salary");
		expect(editLink()).toBeNull();
		expect(
			within(header()).getByRole("button", { name: NAV.edit }),
		).toBeInTheDocument();
	});

	for (const path of ["/salary#edit", "/ms/salary#edit"])
		it(`${path}: a return visit arrives with the form open and focus in its first field, then drops #edit`, async () => {
			saved();
			stubResizableWidth(false);
			const { router } = await visit(path);
			await waitFor(() => expect(salaryBox()).toHaveFocus());
			// In place of this entry (CR121-2): Back goes to the page before, not to #edit again.
			await waitFor(() => expect(router.history.location.hash).toBe(""));
			expect(router.history.location.pathname).toBe(path.replace("#edit", ""));
			expect(router.history.length).toBe(1);
			expect(salaryBox()).toHaveFocus();
		});

	it("without #edit, a return visit's form stays closed and nothing takes focus", async () => {
		saved();
		stubResizableWidth(false);
		await visit("/salary");
		expect(
			screen.queryByRole("textbox", { name: "Monthly salary" }),
		).toBeNull();
		expect(document.activeElement).toBe(document.body);
	});

	it("from another page, lands on Salary with focus in the form, not on the page's heading", async () => {
		saved();
		stubResizableWidth(false);
		const user = userEvent.setup();
		const { router } = await visit("/ms/epf");
		const link = editLink();
		if (!link) throw new Error("no Edit details");
		await user.click(link);
		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/ms/salary"),
		);
		// #edit has done its work: the entry is /ms/salary, and Back goes to /ms/epf (CR121-2).
		await waitFor(() => expect(router.history.location.hash).toBe(""));
		expect(router.history.length).toBe(2);
		await waitFor(() => expect(salaryBox()).toHaveFocus());
		// And it stays there: the heading focus after a navigation (#44) leaves it be.
		await act(async () => {});
		expect(salaryBox()).toHaveFocus();
	});
});

// Atif's choice (#121): off Salary the link is always there; it asks for details until complete
// ones are saved on this device, then edits them.
describe("Add details, then Edit details (#121)", () => {
	for (const path of ["/map", "/epf", "/about", "/no-such-page", "/ms/map"])
		it(`${path}: Add details with nothing saved, to the same form`, async () => {
			await visit(path);
			const prefix = path.startsWith("/ms") ? "/ms" : "";
			expect(addLink()).toHaveAttribute("href", `${prefix}/salary#edit`);
			// At every width (#122), as Edit details is.
			expect(addLink()).toHaveClass("border-interactive-secondary");
			expect(addLink()?.className).not.toMatch(
				/(?:^|\s)(?:max-lg:)?hidden(?:\s|$)/,
			);
			expect(editLink()).toBeNull();
			expect(nav()).toBeInTheDocument();
		});

	it("Edit details with saved details", async () => {
		saved();
		await visit("/epf");
		expect(editLink()).toHaveAttribute("href", "/salary#edit");
		expect(addLink()).toBeNull();
	});

	it("Add details when what's saved has no whole details (a bad salary)", async () => {
		localStorage.setItem(
			salaryStorageKey,
			JSON.stringify({ salary: -5, age: 30, status: "single" }),
		);
		await visit("/map");
		expect(addLink()).toHaveAttribute("href", "/salary#edit");
		expect(editLink()).toBeNull();
	});

	it("with nothing saved, goes to Salary with focus in its first field", async () => {
		stubResizableWidth(true);
		const user = userEvent.setup();
		const { router } = await visit("/epf");
		const link = addLink();
		if (!link) throw new Error("no Add details");
		await user.click(link);
		await waitFor(() => expect(router.state.location.pathname).toBe("/salary"));
		await waitFor(() => expect(salaryBox()).toHaveFocus());
	});

	it("Edit details on the next page once details are saved on Salary, with no reload", async () => {
		stubResizableWidth(true);
		const user = userEvent.setup();
		const { router } = await visit("/salary");
		await user.type(salaryBox(), "5000");
		await user.type(screen.getByRole("textbox", { name: "Age" }), "30");
		// Both fields saved, not only the salary: the header reads the details once as the next page
		// arrives, so leaving before the age is saved would show Add details (the CI flake).
		await waitFor(() => {
			const saved = localStorage.getItem(salaryStorageKey) ?? "";
			expect(saved).toMatch(/500000/);
			expect(saved).toMatch(/"age":30\b/);
		});
		await user.click(within(nav()).getByRole("link", { name: NAV.map }));
		await waitFor(() => expect(router.state.location.pathname).toBe("/map"));
		// The header reads the saved details again as /map renders, a moment after the address.
		await waitFor(() =>
			expect(editLink()).toHaveAttribute("href", "/salary#edit"),
		);
		expect(addLink()).toBeNull();
	});
});

describe("Change display on laptop and wider (#121)", () => {
	it("holds the compact choices, one short word each", async () => {
		stubResizableWidth(true);
		const user = userEvent.setup();
		await visit("/epf");
		await user.click(
			within(header()).getByRole("button", { name: DISPLAY.button }),
		);
		const panel = screen.getByRole("dialog", { name: DISPLAY.title });
		const appearance = within(panel).getByRole("radiogroup", {
			name: DISPLAY.appearance,
		});
		const motion = within(panel).getByRole("radiogroup", {
			name: DISPLAY.motion,
		});
		expect(
			within(appearance)
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent),
		).toEqual(["Device", "Light", "Dark"]);
		expect(
			within(motion)
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent),
		).toEqual(["Device", "Less", "Full"]);
		// The compact switchers: an icon before each word.
		for (const radio of within(panel).getAllByRole("radio"))
			expect(radio.closest("label")?.querySelector("svg")).not.toBeNull();
		await user.click(within(motion).getByText("Less"));
		expect(document.documentElement).toHaveAttribute("data-motion", "reduced");
	});

	it("holds them in Malay on a Malay page (#110)", async () => {
		stubResizableWidth(true);
		const user = userEvent.setup();
		await visit("/ms/epf");
		await user.click(
			within(header()).getByRole("button", { name: "Tukar paparan" }),
		);
		const panel = screen.getByRole("dialog", { name: "Paparan" });
		const words = (name: string) =>
			within(within(panel).getByRole("radiogroup", { name }))
				.getAllByRole("radio")
				.map((r) => r.closest("label")?.textContent);
		expect(words("Tema")).toEqual(["Peranti", "Cerah", "Gelap"]);
		expect(words("Gerakan")).toEqual(["Peranti", "Kurang", "Penuh"]);
		await user.click(within(panel).getByText("Kurang"));
		expect(document.documentElement).toHaveAttribute("data-motion", "reduced");
	});

	it("closes when the window narrows below lg, where the drawer has the choices (QA122-2)", async () => {
		const width = stubResizableWidth(true);
		const user = userEvent.setup();
		await visit("/epf");
		await user.click(
			within(header()).getByRole("button", { name: DISPLAY.button }),
		);
		expect(
			screen.getByRole("dialog", { name: DISPLAY.title }),
		).toBeInTheDocument();
		width.resize(false);
		await waitFor(() =>
			expect(screen.queryByRole("dialog", { name: DISPLAY.title })).toBeNull(),
		);
		width.resize(true);
		expect(screen.queryByRole("dialog", { name: DISPLAY.title })).toBeNull();
	});
});
