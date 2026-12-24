// The header on laptop and wider (#121): the site's navigation with the page shown marked, Edit
// details on every page, and Change display's compact choices. happy-dom has no CSS, so what `lg`
// hides is in the DOM here; e2e/site-header.spec.ts checks what shows at each width.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubResizableWidth } from "#/design-system/test/width";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import * as salaryEn from "#/salary/wording";
import * as salaryMs from "#/salary/wording.ms";
import type { Words } from "./language";
import { TOOL_PAGES } from "./site-pages";
import * as en from "./wording";
import * as ms from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

const { NAV, DISPLAY, FOOTER } = en;
const { DETAILS } = salaryEn;

/** The words of the page `visit` last loaded: Malay under /ms, English otherwise (#110). */
let W: Words<typeof en> = en;
let WS: Words<typeof salaryEn> = salaryEn;
const salaryBox = () =>
	screen.getByRole("textbox", { name: WS.FIELDS.salary.label });

afterEach(() => {
	vi.unstubAllGlobals();
	clear();
	localStorage.clear();
});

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

/** The whole app at an address, as a visit to it would load it. */
async function visit(path: string) {
	const malay = /^\/ms(?:[/#]|$)/.test(path);
	W = malay ? ms : en;
	WS = malay ? salaryMs : salaryEn;
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await act(async () => {});
	return { router, ...view };
}

// The site's header comes first: an article's own `<header>` (inside its `<article>`, so not a
// banner in a browser) is one here too, as happy-dom's roles don't look at where it is.
const header = () => screen.getAllByRole("banner")[0];
const nav = () =>
	within(header()).getByRole("navigation", { name: W.NAV.name });
const more = () => within(nav()).getByRole("button", { name: W.NAV.more });
const tools = () => within(nav()).getByRole("button", { name: W.NAV.tools });
const editLink = () =>
	within(header()).queryByRole("link", { name: W.NAV.edit });
const addLink = () => within(header()).queryByRole("link", { name: W.NAV.add });

/** Each main page, the nav link marked on it, by its key. */
const PAGES = [
	["/salary", "salary"],
	["/map", "map"],
] as const;
/** The pages under More (#166), each with the entry it marks there. */
const SECONDARY = [
	["/articles", "articles"],
	["/about", "about"],
] as const;
const SUBPAGES = [
	["/epf", "epf"],
	["/socso", "socso"],
	["/eis", "eis"],
	["/pcb", "pcb"],
] as const;

describe("the header's navigation (#121)", () => {
	for (const prefix of ["", "/ms"])
		for (const [path, key] of PAGES)
			it(`${prefix}${path}: lists the pages in the page's language and marks ${NAV[key]}`, async () => {
				await visit(`${prefix}${path}`);
				const links = within(nav()).getAllByRole("link");
				expect(links.map((a) => a.textContent)).toEqual([
					W.NAV.salary,
					W.NAV.map,
				]);
				expect(links.map((a) => a.getAttribute("href"))).toEqual(
					["/salary", "/map"].map((p) => `${prefix}${p}`),
				);
				const current = links.filter((a) => a.hasAttribute("aria-current"));
				expect(current.map((a) => a.textContent)).toEqual([W.NAV[key]]);
				expect(current[0]).toHaveAttribute("aria-current", "page");
				// Salary, Tools, Your map, More, in that order (#289, #324); neither menu marked.
				expect(
					[...nav().querySelectorAll("ul > li > a, ul > li > button")].map(
						(e) => e.textContent,
					),
				).toEqual([W.NAV.salary, W.NAV.tools, W.NAV.map, W.NAV.more]);
				for (const menu of [tools(), more()]) {
					expect(menu).not.toHaveAttribute("data-current");
					expect(menu).not.toHaveAttribute("aria-describedby");
				}
			});

	for (const prefix of ["", "/ms"])
		for (const [path, key] of SECONDARY)
			it(`${prefix}${path}: marks More, says so closed, and ticks ${NAV[key]} in it (#166)`, async () => {
				const user = userEvent.setup();
				await visit(`${prefix}${path}`);
				expect(
					within(nav())
						.getAllByRole("link")
						.filter((a) => a.hasAttribute("aria-current")),
				).toEqual([]);
				expect(more()).toHaveTextContent(W.NAV.more);
				expect(more()).toHaveAttribute("data-current", "true");
				expect(more()).toHaveAccessibleDescription(W.NAV.hasThisPage);
				await user.click(more());
				const menu = await screen.findByRole("menu", { name: W.NAV.more });
				// Petawang's own pages are a group of their own (#217).
				const items = within(
					within(menu).getByRole("group", { name: W.NAV.petawang }),
				).getAllByRole("menuitem");
				expect(items.map((i) => i.getAttribute("href"))).toEqual(
					["/articles", "/about"].map((p) => `${prefix}${p}`),
				);
				// Articles before About, each with its icon and its line as its description.
				expect(
					items.map((i) =>
						i
							.querySelector("[slot=label]")
							?.textContent?.startsWith(
								i.getAttribute("href")?.endsWith("/about")
									? W.NAV.about
									: W.NAV.articles,
							),
					),
				).toEqual([true, true]);
				expect(
					items.map(
						(i) => i.querySelector("svg")?.getAttribute("class")?.split(" ")[1],
					),
				).toEqual(["lucide-newspaper", "lucide-info"]);
				expect(items[0]).toHaveAccessibleDescription(W.NAV.lines.articles);
				expect(items[1]).toHaveAccessibleDescription(W.NAV.lines.about);
				const current = within(menu).getByRole("menuitem", {
					name: `${W.NAV[key]} ${W.NAV.thisPage}`,
				});
				expect(
					within(menu)
						.getAllByRole("menuitem")
						.filter((i) => i.hasAttribute("data-current")),
				).toEqual([current]);
			});

	// An article is in Articles, but Articles leads to the list: it's marked as this page's
	// section, never "(this page)" (#167, PM166-1).
	for (const prefix of ["", "/ms"])
		it(`${prefix}/articles/belanjawan-2027: marks More, says so closed, and ticks Articles in it as this page's section`, async () => {
			const user = userEvent.setup();
			await visit(`${prefix}/articles/belanjawan-2027`);
			expect(more()).toHaveAttribute("data-current", "true");
			expect(more()).toHaveAccessibleDescription(W.NAV.hasThisSection);
			await user.click(more());
			const menu = await screen.findByRole("menu", { name: W.NAV.more });
			const items = within(menu).getAllByRole("menuitem");
			const current = within(menu).getByRole("menuitem", {
				name: `${W.NAV.articles} ${W.NAV.thisSection}`,
			});
			expect(current).toHaveAttribute("href", `${prefix}/articles`);
			expect(items.filter((i) => i.hasAttribute("data-current"))).toEqual([
				current,
			]);
			expect(menu).not.toHaveTextContent(W.NAV.thisPage);
		});

	it("names the section mark in both languages (#167)", () => {
		expect([en.NAV.thisSection, ms.NAV.thisSection]).toEqual([
			"(this section)",
			"(bahagian ini)",
		]);
	});

	// #166: approved on #160, the line under Articles in both dropdown and drawer.
	it('More reads "More" and "Lagi", and Articles\' line is the approved one', () => {
		expect([en.NAV.more, ms.NAV.more]).toEqual(["More", "Lagi"]);
		expect([en.NAV.articles, ms.NAV.articles]).toEqual(["Articles", "Artikel"]);
		expect([en.NAV.lines.articles, ms.NAV.lines.articles]).toEqual([
			"What's changing, and how it affects your numbers",
			"Perubahan terkini dan kesannya pada angka anda",
		]);
	});

	it("opens More from the keyboard: Enter on EPF, its first entry, Up on About, its last, Escape back to the button (#166, #217)", async () => {
		const user = userEvent.setup();
		await visit("/salary");
		more().focus();
		// Focus alone doesn't open it.
		expect(more()).toHaveAttribute("aria-expanded", "false");
		await user.keyboard("{Enter}");
		const menu = await screen.findByRole("menu", { name: NAV.more });
		await waitFor(() =>
			expect(
				within(menu).getByRole("menuitem", { name: FOOTER.links.epf }),
			).toHaveFocus(),
		);
		await user.keyboard("{Escape}");
		await waitFor(() => expect(more()).toHaveFocus());
		await waitFor(() =>
			expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
		);
		await user.keyboard("{ArrowUp}");
		const again = await screen.findByRole("menu", { name: NAV.more });
		await waitFor(() =>
			expect(
				within(again).getByRole("menuitem", { name: NAV.about }),
			).toHaveFocus(),
		);
	});

	for (const prefix of ["", "/ms"])
		for (const [path, scheme] of SUBPAGES)
			it(`${prefix}${path}: marks the dropdown, says so closed, and ticks ${FOOTER.links[scheme]} in it`, async () => {
				const user = userEvent.setup();
				await visit(`${prefix}${path}`);
				expect(
					within(nav())
						.getAllByRole("link")
						.filter((a) => a.hasAttribute("aria-current")),
				).toEqual([]);
				expect(more()).toHaveAttribute("data-current", "true");
				expect(more()).toHaveAccessibleDescription(W.NAV.hasThisPage);
				await user.click(more());
				const menu = await screen.findByRole("menu", { name: W.NAV.more });
				const items = within(
					within(menu).getByRole("group", { name: W.NAV.guidesDeductions }),
				).getAllByRole("menuitem");
				expect(items.map((i) => i.getAttribute("href"))).toEqual(
					[
						"/epf",
						// Your EPF accounts, a section of /epf, right after EPF (#321).
						"/epf#your-epf-accounts",
						"/socso",
						"/eis",
						"/pcb",
						"/reliefs",
					].map((p) => `${prefix}${p}`),
				);
				const current = within(menu).getByRole("menuitem", {
					name: `${W.FOOTER.links[scheme]} ${W.NAV.thisPage}`,
				});
				expect(current).toHaveAttribute("data-current", "true");
				// Each one-line description is the item's description, not its name.
				expect(current).toHaveAccessibleDescription(W.NAV.lines[scheme]);
				expect(
					within(menu)
						.getAllByRole("menuitem")
						.filter((i) => i.hasAttribute("data-current")),
				).toEqual([current]);
			});

	// #217, #224, #308 (copy: docs/research/commitments-copy.md §1, what-you-own-copy.md §1): More
	// holds every page but Salary, Commitments and Your map, in four sections each named by its
	// heading.
	for (const [path, more_, sections] of [
		[
			"/epf",
			"More",
			[
				"Guides: Deductions",
				"Guides: Loans and credit",
				"Guides: Savings and investments",
				"Petawang",
			],
		],
		[
			"/ms/epf",
			"Lagi",
			[
				"Panduan: Potongan",
				"Panduan: Pinjaman dan kredit",
				"Panduan: Simpanan dan pelaburan",
				"Petawang",
			],
		],
	] as const)
		it(`${path}: More reads "${more_}" and holds the sections ${sections.join(", ")} (#217)`, async () => {
			await visit(path);
			expect(more()).toHaveTextContent(more_);
			expect([
				W.NAV.guidesDeductions,
				W.NAV.guidesLoans,
				W.NAV.guidesSavings,
				W.NAV.petawang,
			]).toEqual(sections);
			await userEvent.setup().click(more());
			const menu = await screen.findByRole("menu", { name: more_ });
			expect(within(menu).getAllByRole("group")).toHaveLength(4);
			for (const name of sections)
				expect(within(menu).getByRole("group", { name })).toBeInTheDocument();
			expect(
				within(menu)
					.getAllByRole("menuitem")
					.map((i) => i.getAttribute("href")),
			).toEqual(
				[
					"/epf",
					"/epf#your-epf-accounts",
					"/socso",
					"/eis",
					"/pcb",
					"/reliefs",
					"/ccris",
					"/interest",
					"/savings-and-investments",
					// How to check a firm or scheme, then Your EPF accounts again, under Savings (#321).
					"/check-a-firm",
					"/epf#your-epf-accounts",
					"/articles",
					"/about",
				].map((p) => `${path.startsWith("/ms") ? "/ms" : ""}${p}`),
			);
		});

	it("names each deduction page as the footer does, then How tax relief works by its title (#334)", async () => {
		const user = userEvent.setup();
		await visit("/map");
		await user.click(more());
		const menu = await screen.findByRole("menu");
		const group = within(menu).getByRole("group", {
			name: NAV.guidesDeductions,
		});
		expect(
			within(group)
				.getAllByRole("menuitem")
				.map((i) => i.querySelector("[slot=label]")?.textContent),
		).toEqual([
			FOOTER.links.epf,
			NAV["epf-accounts"],
			FOOTER.links.socso,
			FOOTER.links.eis,
			FOOTER.links.pcb,
			"How tax relief works",
		]);
		// Right after PCB, with its line as its description.
		expect(
			within(group).getByRole("menuitem", { name: "How tax relief works" }),
		).toHaveAccessibleDescription(
			"Relief, rebate and donation, and when each is claimed",
		);
	});

	for (const [prefix, more_, name, line] of [
		[
			"",
			"More",
			"How tax relief works",
			"Relief, rebate and donation, and when each is claimed",
		],
		[
			"/ms",
			"Lagi",
			"Memahami pelepasan cukai",
			"Pelepasan, rebat dan derma, dan bila setiap satu dituntut",
		],
	] as const)
		it(`${prefix}/reliefs: marks More, and ticks ${name} under Deductions (#334)`, async () => {
			const user = userEvent.setup();
			await visit(`${prefix}/reliefs`);
			expect(more()).toHaveAttribute("data-current", "true");
			await user.click(more());
			const menu = await screen.findByRole("menu", { name: more_ });
			const W_ = prefix ? ms : en;
			const current = within(
				within(menu).getByRole("group", { name: W_.NAV.guidesDeductions }),
			).getByRole("menuitem", { name: `${name} ${W_.NAV.thisPage}` });
			expect(current).toHaveAttribute("href", `${prefix}/reliefs`);
			expect(current).toHaveAttribute("data-current", "true");
			expect(current).toHaveAccessibleDescription(line);
		});

	it("marks nothing on the not-found page, English and Malay", async () => {
		for (const path of ["/no-such-page", "/ms/no-such-page"]) {
			const { unmount } = await visit(path);
			expect(
				within(nav())
					.getAllByRole("link")
					.filter((a) => a.hasAttribute("aria-current")),
			).toEqual([]);
			expect(more()).not.toHaveAttribute("data-current");
			expect(tools()).not.toHaveAttribute("data-current");
			unmount();
		}
	});

	it("has no accessibility violations, closed or open", async () => {
		const user = userEvent.setup();
		const { container } = await visit("/epf");
		expect(await axe(container)).toHaveNoViolations();
		await user.click(more());
		await screen.findByRole("menu");
		expect(await axe(document.body)).toHaveNoViolations();
	});
});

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

describe("the header's words", () => {
	it("say Edit details as Salary's own button does, in each language", () => {
		expect(NAV.edit).toBe(DETAILS.edit);
		expect(ms.NAV.edit).toBe(salaryMs.DETAILS.edit);
	});
});

describe("the Loans and credit guides in More (#224, #225)", () => {
	for (const prefix of ["", "/ms"])
		it(`${prefix}/ccris: marks More, says so closed, and ticks ${NAV.ccris} in its own section`, async () => {
			const user = userEvent.setup();
			await visit(`${prefix}/ccris`);
			expect(
				within(nav())
					.getAllByRole("link")
					.filter((a) => a.hasAttribute("aria-current")),
			).toEqual([]);
			expect(more()).toHaveAttribute("data-current", "true");
			expect(more()).toHaveAccessibleDescription(W.NAV.hasThisPage);
			await user.click(more());
			const menu = await screen.findByRole("menu", { name: W.NAV.more });
			const items = within(
				within(menu).getByRole("group", { name: W.NAV.guidesLoans }),
			).getAllByRole("menuitem");
			expect(items.map((i) => i.getAttribute("href"))).toEqual([
				`${prefix}/ccris`,
				`${prefix}/interest`,
			]);
			const [ccris, interest] = items;
			expect(ccris).toHaveAccessibleName(`${W.NAV.ccris} ${W.NAV.thisPage}`);
			expect(ccris).toHaveAccessibleDescription(W.NAV.lines.ccris);
			expect(ccris).toHaveAttribute("data-current", "true");
			expect(ccris.querySelector("svg")).toHaveClass("lucide-file-search");
			expect(interest).toHaveAccessibleName(W.NAV.interest);
			expect(interest).toHaveAccessibleDescription(W.NAV.lines.interest);
			expect(interest).not.toHaveAttribute("data-current");
		});
	for (const prefix of ["", "/ms"])
		it(`${prefix}/interest: marks More, and ticks ${NAV.interest} after What is CCRIS?, with its icon`, async () => {
			const user = userEvent.setup();
			await visit(`${prefix}/interest`);
			expect(more()).toHaveAttribute("data-current", "true");
			expect(more()).toHaveAccessibleDescription(W.NAV.hasThisPage);
			await user.click(more());
			const menu = await screen.findByRole("menu", { name: W.NAV.more });
			const [ccris, interest] = within(
				within(menu).getByRole("group", { name: W.NAV.guidesLoans }),
			).getAllByRole("menuitem");
			expect(ccris).not.toHaveAttribute("data-current");
			expect(interest).toHaveAttribute("href", `${prefix}/interest`);
			expect(interest).toHaveAccessibleName(
				`${W.NAV.interest} ${W.NAV.thisPage}`,
			);
			expect(interest).toHaveAccessibleDescription(W.NAV.lines.interest);
			expect(interest).toHaveAttribute("data-current", "true");
			expect(interest.querySelector("svg")).toHaveClass("lucide-percent");
		});
});

describe("the Savings and investments guides in More (#308, #321)", () => {
	for (const guide of ["savings-and-investments", "check-a-firm"] as const)
		it(`/${guide}: marks More, and ticks ${NAV[guide]} alone, each page with its line`, async () => {
			const user = userEvent.setup();
			await visit(`/${guide}`);
			expect(more()).toHaveAccessibleDescription(NAV.hasThisPage);
			await user.click(more());
			const menu = await screen.findByRole("menu", { name: NAV.more });
			const items = within(
				within(menu).getByRole("group", { name: NAV.guidesSavings }),
			).getAllByRole("menuitem");
			const pages = [
				"savings-and-investments",
				"check-a-firm",
				// A section of EPF's page, never marked as this page.
				"epf-accounts",
			] as const;
			expect(items).toHaveLength(pages.length);
			for (const [i, page] of pages.entries()) {
				expect(items[i]).toHaveAccessibleName(
					page === guide ? `${NAV[page]} ${NAV.thisPage}` : NAV[page],
				);
				expect(items[i]).toHaveAccessibleDescription(NAV.lines[page]);
			}
			expect(
				within(menu)
					.getAllByRole("menuitem")
					.filter((item) => item.hasAttribute("data-current")),
			).toHaveLength(1);
		});
});

// #324 (decision #289, copy docs/research/tax-relief-copy.md §1): Commitments leaves the top row for
// Tools, a menu of the tools as one row of cards; its address stays.
describe("Tools (#324)", () => {
	// The Tools panel lays its cards out as one row of four places (`cardRow` in SiteNav): a fifth
	// tool would wrap to a second row, which #289 doesn't want. More tools need a new layout first.
	it("has four tools at most, the one row's places (CR324-6)", () => {
		expect(TOOL_PAGES.length).toBeLessThanOrEqual(4);
	});

	it('reads "Tools" and "Alatan"; Commitments\' card is copy §1\'s', () => {
		expect([en.NAV.tools, ms.NAV.tools]).toEqual(["Tools", "Alatan"]);
		expect([en.NAV.commitments, ms.NAV.commitments]).toEqual([
			"Commitments",
			"Komitmen",
		]);
		expect([en.NAV.lines.commitments, ms.NAV.lines.commitments]).toEqual([
			"Loans and other monthly payments against your take-home",
			"Pinjaman dan bayaran bulanan lain berbanding gaji bersih",
		]);
	});

	it("has Tax relief's card from copy §1 (#326)", () => {
		expect([en.NAV["tax-relief"], ms.NAV["tax-relief"]]).toEqual([
			"Tax relief",
			"Pelepasan cukai",
		]);
		expect([en.NAV.lines["tax-relief"], ms.NAV.lines["tax-relief"]]).toEqual([
			"Your tax reliefs against each limit, and a possible refund",
			"Pelepasan cukai anda berbanding setiap had, dan anggaran bayaran balik",
		]);
	});

	it("has What you own's card from copy §1 (#307)", () => {
		expect([en.NAV["what-you-own"], ms.NAV["what-you-own"]]).toEqual([
			"What you own",
			"Harta anda",
		]);
		expect([
			en.NAV.lines["what-you-own"],
			ms.NAV.lines["what-you-own"],
		]).toEqual([
			"Savings, investments and things you own, against what you owe",
			"Simpanan, pelaburan dan barang milik anda, berbanding hutang anda",
		]);
	});

	it("has the Simulator's card from copy §1 (#317)", () => {
		expect([en.NAV.simulator, ms.NAV.simulator]).toEqual([
			"Simulator",
			"Simulator",
		]);
		expect([en.NAV.lines.simulator, ms.NAV.lines.simulator]).toEqual([
			"Try a retirement age and your own figures",
			"Cuba umur persaraan berbeza dengan angka anda sendiri",
		]);
	});

	for (const prefix of ["", "/ms"])
		it(`${prefix}/simulator: marks Tools, and ticks the Simulator's card, the fourth and last (#317)`, async () => {
			const user = userEvent.setup();
			await visit(`${prefix}/simulator`);
			expect(
				within(nav())
					.getAllByRole("link")
					.filter((a) => a.hasAttribute("aria-current")),
			).toEqual([]);
			expect(tools()).toHaveAttribute("data-current", "true");
			expect(tools()).toHaveAccessibleDescription(W.NAV.hasThisPage);
			expect(more()).not.toHaveAttribute("data-current");
			await user.click(tools());
			const menu = await screen.findByRole("menu", { name: W.NAV.tools });
			const card = within(menu).getByRole("menuitem", {
				name: `${W.NAV.simulator} ${W.NAV.thisPage}`,
			});
			expect(within(menu).getAllByRole("menuitem")).toHaveLength(4);
			expect(within(menu).getAllByRole("menuitem").at(3)).toBe(card);
			expect(card).toHaveAttribute("href", `${prefix}/simulator`);
			expect(card).toHaveAccessibleDescription(W.NAV.lines.simulator);
			expect(card).toHaveAttribute("data-current", "true");
			// Sliders, then the tick.
			const icons = [...card.querySelectorAll("svg")].map(
				(svg) => svg.getAttribute("class")?.split(" ")[1],
			);
			expect(icons).toEqual(["lucide-sliders-horizontal", "lucide-check"]);
		});

	for (const prefix of ["", "/ms"])
		it(`${prefix}/what-you-own: marks Tools, and ticks What you own's card, the third (#307)`, async () => {
			const user = userEvent.setup();
			await visit(`${prefix}/what-you-own`);
			expect(
				within(nav())
					.getAllByRole("link")
					.filter((a) => a.hasAttribute("aria-current")),
			).toEqual([]);
			expect(tools()).toHaveAttribute("data-current", "true");
			expect(tools()).toHaveAccessibleDescription(W.NAV.hasThisPage);
			expect(more()).not.toHaveAttribute("data-current");
			await user.click(tools());
			const menu = await screen.findByRole("menu", { name: W.NAV.tools });
			const card = within(menu).getByRole("menuitem", {
				name: `${W.NAV["what-you-own"]} ${W.NAV.thisPage}`,
			});
			expect(within(menu).getAllByRole("menuitem").at(2)).toBe(card);
			expect(card).toHaveAttribute("href", `${prefix}/what-you-own`);
			expect(card).toHaveAccessibleDescription(W.NAV.lines["what-you-own"]);
			expect(card).toHaveAttribute("data-current", "true");
			// Coins, then the tick.
			const icons = [...card.querySelectorAll("svg")].map(
				(svg) => svg.getAttribute("class")?.split(" ")[1],
			);
			expect(icons).toEqual(["lucide-coins", "lucide-check"]);
			for (const other of [W.NAV.commitments, W.NAV["tax-relief"]]) {
				const each = within(menu).getByRole("menuitem", { name: other });
				expect(each).not.toHaveAttribute("data-current");
				expect(each.querySelector(".lucide-check")).toBeNull();
			}
		});

	it("follows What you own's card to /what-you-own, in-app (#307)", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/salary");
		await user.click(tools());
		const menu = await screen.findByRole("menu", { name: NAV.tools });
		await user.click(
			within(menu).getByRole("menuitem", { name: NAV["what-you-own"] }),
		);
		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/what-you-own"),
		);
		await waitFor(() =>
			expect(tools()).toHaveAttribute("data-current", "true"),
		);
		expect(document.title).toBe("What you own · Petawang");
	});

	for (const prefix of ["", "/ms"])
		it(`${prefix}/tax-relief: marks Tools, and ticks Tax relief's card, after Commitments' (#326)`, async () => {
			const user = userEvent.setup();
			await visit(`${prefix}/tax-relief`);
			expect(
				within(nav())
					.getAllByRole("link")
					.filter((a) => a.hasAttribute("aria-current")),
			).toEqual([]);
			expect(tools()).toHaveAttribute("data-current", "true");
			expect(tools()).toHaveAccessibleDescription(W.NAV.hasThisPage);
			expect(more()).not.toHaveAttribute("data-current");
			await user.click(tools());
			const menu = await screen.findByRole("menu", { name: W.NAV.tools });
			const card = within(menu).getByRole("menuitem", {
				name: `${W.NAV["tax-relief"]} ${W.NAV.thisPage}`,
			});
			expect(card).toHaveAttribute("href", `${prefix}/tax-relief`);
			expect(card).toHaveAccessibleDescription(W.NAV.lines["tax-relief"]);
			expect(card).toHaveAttribute("data-current", "true");
			// A receipt with lines (lucide has no receipt with a percent sign), then the tick.
			const icons = [...card.querySelectorAll("svg")].map(
				(svg) => svg.getAttribute("class")?.split(" ")[1],
			);
			expect(icons).toEqual(["lucide-receipt-text", "lucide-check"]);
			// Commitments' card isn't ticked.
			const commitments = within(menu).getByRole("menuitem", {
				name: W.NAV.commitments,
			});
			expect(commitments).not.toHaveAttribute("data-current");
			expect(commitments.querySelector(".lucide-check")).toBeNull();
		});

	it("moves along the row with Right and Left, and wraps round (#326, #307, #317: four cards)", async () => {
		const user = userEvent.setup();
		await visit("/salary");
		tools().focus();
		await user.keyboard("{Enter}");
		const menu = await screen.findByRole("menu", { name: NAV.tools });
		const commitments = within(menu).getByRole("menuitem", {
			name: NAV.commitments,
		});
		const taxRelief = within(menu).getByRole("menuitem", {
			name: NAV["tax-relief"],
		});
		const whatYouOwn = within(menu).getByRole("menuitem", {
			name: NAV["what-you-own"],
		});
		const simulator = within(menu).getByRole("menuitem", {
			name: NAV.simulator,
		});
		await waitFor(() => expect(commitments).toHaveFocus());
		await user.keyboard("{ArrowRight}");
		expect(taxRelief).toHaveFocus();
		await user.keyboard("{ArrowRight}");
		expect(whatYouOwn).toHaveFocus();
		await user.keyboard("{ArrowRight}");
		expect(simulator).toHaveFocus();
		await user.keyboard("{ArrowRight}");
		expect(commitments).toHaveFocus();
		await user.keyboard("{ArrowLeft}");
		expect(simulator).toHaveFocus();
		await user.keyboard("{ArrowLeft}");
		expect(whatYouOwn).toHaveFocus();
		await user.keyboard("{ArrowLeft}");
		expect(taxRelief).toHaveFocus();
		await user.keyboard("{ArrowLeft}");
		expect(commitments).toHaveFocus();
	});

	it("follows Tax relief's card to /tax-relief, in-app", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/salary");
		await user.click(tools());
		const menu = await screen.findByRole("menu", { name: NAV.tools });
		await user.click(
			within(menu).getByRole("menuitem", { name: NAV["tax-relief"] }),
		);
		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/tax-relief"),
		);
		await waitFor(() =>
			expect(tools()).toHaveAttribute("data-current", "true"),
		);
	});

	for (const prefix of ["", "/ms"])
		it(`${prefix}/commitments: marks Tools, says so closed, and ticks Commitments' card in it`, async () => {
			const user = userEvent.setup();
			await visit(`${prefix}/commitments`);
			// No top-level link to Commitments now, and none marked.
			expect(
				within(nav())
					.getAllByRole("link")
					.map((a) => a.getAttribute("href")),
			).toEqual([`${prefix}/salary`, `${prefix}/map`]);
			expect(
				within(nav())
					.getAllByRole("link")
					.filter((a) => a.hasAttribute("aria-current")),
			).toEqual([]);
			expect(tools()).toHaveAttribute("data-current", "true");
			expect(tools()).toHaveAccessibleDescription(W.NAV.hasThisPage);
			expect(more()).not.toHaveAttribute("data-current");
			await user.click(tools());
			const menu = await screen.findByRole("menu", { name: W.NAV.tools });
			// One row of cards, no sections.
			expect(within(menu).queryAllByRole("group")).toEqual([]);
			const items = within(menu).getAllByRole("menuitem");
			expect(items.map((i) => i.getAttribute("href"))).toEqual([
				`${prefix}/commitments`,
				`${prefix}/tax-relief`,
				`${prefix}/what-you-own`,
				`${prefix}/simulator`,
			]);
			// Found by its name, so a second tool doesn't move it (CR324-2).
			const card = within(menu).getByRole("menuitem", {
				name: `${W.NAV.commitments} ${W.NAV.thisPage}`,
			});
			expect(card).toHaveAccessibleDescription(W.NAV.lines.commitments);
			expect(card).toHaveAttribute("data-current", "true");
			// The wallet (#289), then the tick that marks it, as in More.
			const icons = [...card.querySelectorAll("svg")].map(
				(svg) => svg.getAttribute("class")?.split(" ")[1],
			);
			expect(icons).toEqual(["lucide-wallet", "lucide-check"]);
			expect(card).toHaveClass("rounded-card", "border-interactive-primary");
		});

	for (const path of [
		"/salary",
		"/ms/map",
		"/epf",
		"/articles/belanjawan-2027",
	])
		it(`${path}: Tools isn't marked, and nothing in it is ticked`, async () => {
			const user = userEvent.setup();
			await visit(path);
			expect(tools()).not.toHaveAttribute("data-current");
			expect(tools()).not.toHaveAttribute("aria-describedby");
			await user.click(tools());
			const menu = await screen.findByRole("menu", { name: W.NAV.tools });
			expect(within(menu).getAllByRole("menuitem")).toHaveLength(
				TOOL_PAGES.length,
			);
			// Commitments and Tax relief (#326) alike.
			for (const card of within(menu).getAllByRole("menuitem")) {
				expect(card).not.toHaveAttribute("data-current");
				expect(card).toHaveClass("rounded-card", "border-line-neutral");
				expect(card.querySelector(".lucide-check")).toBeNull();
			}
		});

	it("opens from the keyboard on Commitments, Escape back to the button; opening it closes More", async () => {
		const user = userEvent.setup();
		await visit("/salary");
		await user.click(more());
		await screen.findByRole("menu", { name: NAV.more });
		tools().focus();
		await user.keyboard("{Enter}");
		const menu = await screen.findByRole("menu", { name: NAV.tools });
		await waitFor(() =>
			expect(
				within(menu).getByRole("menuitem", { name: NAV.commitments }),
			).toHaveFocus(),
		);
		expect(screen.queryByRole("menu", { name: NAV.more })).toBeNull();
		await user.keyboard("{Escape}");
		await waitFor(() => expect(tools()).toHaveFocus());
		await waitFor(() =>
			expect(screen.queryByRole("menu")).not.toBeInTheDocument(),
		);
	});

	it("follows Commitments' card to /commitments, in-app", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/ms/salary");
		await user.click(tools());
		const menu = await screen.findByRole("menu", { name: ms.NAV.tools });
		await user.click(
			within(menu).getByRole("menuitem", { name: ms.NAV.commitments }),
		);
		await waitFor(() =>
			expect(router.state.location.pathname).toBe("/ms/commitments"),
		);
		await waitFor(() =>
			expect(tools()).toHaveAttribute("data-current", "true"),
		);
	});

	it("has no accessibility violations, open", async () => {
		const user = userEvent.setup();
		await visit("/commitments");
		await user.click(tools());
		await screen.findByRole("menu");
		expect(await axe(document.body)).toHaveNoViolations();
	});
});
