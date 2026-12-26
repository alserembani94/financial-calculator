// The header's Menu below laptop width (#122): an icon-only button opening the drawer with the
// pages, the deduction pages, the language link and the display choices. happy-dom has no CSS, so
// the button is in the DOM at every width here; e2e/site-menu.spec.ts checks what shows where.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { stubResizableWidth } from "#/design-system/test/width";
import { getRouter } from "#/router";
import type { Words } from "./language";
import * as en from "./wording";
import * as ms from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

const { NAV, DISPLAY, CONTROLS, LANGUAGE_NAMES } = en;

/** The words of the page `visit` last loaded: Malay under /ms, English otherwise (#110). */
let W: Words<typeof en> = en;

afterEach(() => {
	vi.unstubAllGlobals();
	localStorage.clear();
	document.documentElement.removeAttribute("data-theme");
	document.documentElement.removeAttribute("data-motion");
});

async function visit(path: string) {
	W = /^\/ms(?:[/#]|$)/.test(path) ? ms : en;
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await act(async () => {});
	return { router, ...view };
}

// The site's header is the first banner: happy-dom counts an article's own `<header>` too.
const menuButton = () =>
	within(screen.getAllByRole("banner")[0]).getByRole("button", {
		name: W.NAV.menu,
	});
const drawer = () => screen.getByRole("dialog", { name: W.NAV.menu });
const pages = () =>
	within(drawer()).getByRole("navigation", { name: W.NAV.name });

async function openMenu() {
	const user = userEvent.setup();
	await user.click(menuButton());
	await screen.findByRole("dialog", { name: W.NAV.menu });
	return user;
}

/** Each page, and the drawer link marked on it. */
const MARKED = [
	["/salary", NAV.salary],
	["/pay-changes", NAV["pay-changes"]],
	["/commitments", NAV.commitments],
	["/tax-relief", NAV["tax-relief"]],
	["/what-you-own", NAV["what-you-own"]],
	["/simulator", NAV.simulator],
	["/map", NAV.map],
	["/articles", NAV.articles],
	["/about", NAV.about],
	["/epf", "EPF"],
	["/socso", "SOCSO"],
	["/eis", "EIS"],
	["/pcb", "PCB"],
	["/reliefs", NAV.reliefs],
	["/ccris", NAV.ccris],
	["/interest", NAV.interest],
	["/savings-and-investments", NAV["savings-and-investments"]],
	["/check-a-firm", NAV["check-a-firm"]],
	["/no-such-page", null],
] as const;

describe("the Menu button", () => {
	it("is icon only, named Menu from the wording, and opens the drawer named Menu", async () => {
		await visit("/epf");
		expect(menuButton()).toHaveAccessibleName(NAV.menu);
		expect(menuButton()).toHaveTextContent("");
		expect(menuButton().querySelector("svg")).toHaveAttribute(
			"aria-hidden",
			"true",
		);
		expect(screen.queryByRole("dialog")).toBeNull();
		await openMenu();
		expect(
			within(drawer()).getByRole("heading", { name: NAV.menu }),
		).toBeInTheDocument();
		expect(
			within(drawer()).getByRole("button", { name: CONTROLS.close }),
		).toBeInTheDocument();
	});

	it("is hidden from lg, where the header has the navigation, the language link and Change display", async () => {
		await visit("/epf");
		expect(menuButton()).toHaveClass("lg:hidden");
		const settings = within(screen.getByRole("banner")).getByRole("button", {
			name: DISPLAY.button,
		});
		expect(settings.closest(".hidden.lg\\:block")).not.toBeNull();
	});
});

describe("crossing to laptop width (QA122-2)", () => {
	it("closes the drawer, whose Menu button is hidden there, and it stays closed on narrowing", async () => {
		const width = stubResizableWidth(false);
		await visit("/epf");
		await openMenu();
		width.resize(true);
		await waitFor(() =>
			expect(screen.queryByRole("dialog", { name: NAV.menu })).toBeNull(),
		);
		width.resize(false);
		expect(screen.queryByRole("dialog", { name: NAV.menu })).toBeNull();
		await openMenu();
		expect(drawer()).toBeInTheDocument();
	});
});

describe("the drawer", () => {
	for (const [prefix, lang] of [
		["", "en"],
		["/ms", "ms"],
	] as const)
		it(`lists Salary and Your map as tiles, then the Tools group, then the Guides, then Articles and About, in the page's language: ${lang}`, async () => {
			await visit(`${prefix}/about`);
			await openMenu();
			const links = within(pages()).getAllByRole("link");
			expect(links.map((a) => a.getAttribute("href"))).toEqual(
				[
					"/salary",
					"/map",
					"/pay-changes",
					"/commitments",
					"/tax-relief",
					"/what-you-own",
					"/simulator",
					"/epf",
					// Your EPF accounts, a section of /epf, after EPF and under Savings (#321).
					"/epf#your-epf-accounts",
					"/socso",
					"/eis",
					"/pcb",
					"/reliefs",
					"/ccris",
					"/interest",
					"/savings-and-investments",
					"/check-a-firm",
					"/epf#your-epf-accounts",
					"/articles",
					"/about",
				].map((p) => `${prefix}${p}`),
			);
			// Tiles with their lines: the main pages, the tools (#324, #326, #307, #317), and Articles
			// before About (#166).
			const tiles = [...links.slice(0, 7), ...links.slice(18)];
			expect(tiles.map((a) => a.textContent)).toEqual([
				`${W.NAV.salary}${W.NAV.lines.salary}`,
				`${W.NAV.map}${W.NAV.lines.map}`,
				`${W.NAV["pay-changes"]}${W.NAV.lines["pay-changes"]}`,
				`${W.NAV.commitments}${W.NAV.lines.commitments}`,
				`${W.NAV["tax-relief"]}${W.NAV.lines["tax-relief"]}`,
				`${W.NAV["what-you-own"]}${W.NAV.lines["what-you-own"]}`,
				`${W.NAV.simulator}${W.NAV.lines.simulator}`,
				`${W.NAV.articles}${W.NAV.lines.articles}`,
				`${W.NAV.about}${W.NAV.lines.about}`,
			]);
			for (const a of tiles) expect(a.className).toMatch(/rounded-card/);
			// The deduction pages by their schemes, then How tax relief works by its title (#334).
			expect(links.slice(7, 18).map((a) => a.textContent)).toEqual([
				W.FOOTER.links.epf,
				W.NAV["epf-accounts"],
				W.FOOTER.links.socso,
				W.FOOTER.links.eis,
				W.FOOTER.links.pcb,
				W.NAV.reliefs,
				W.NAV.ccris,
				W.NAV.interest,
				W.NAV["savings-and-investments"],
				W.NAV["check-a-firm"],
				W.NAV["epf-accounts"],
			]);
			// The tools are a list named by its heading, the laptop header's menu's name (#324).
			const toolsList = within(pages()).getByRole("list", {
				name: W.NAV.tools,
			});
			expect(
				within(toolsList)
					.getAllByRole("link")
					.map((a) => a.getAttribute("href")),
			).toEqual([
				`${prefix}/pay-changes`,
				`${prefix}/commitments`,
				`${prefix}/tax-relief`,
				`${prefix}/what-you-own`,
				`${prefix}/simulator`,
			]);
			expect(
				within(pages()).getByRole("heading", { name: W.NAV.tools }),
			).toBeInTheDocument();
			// The Guides' three smaller groups are lists named by their headings, the laptop More
			// panel's section names (#224, #308, copy §1).
			for (const [name, count] of [
				[W.NAV.guidesDeductions, 6],
				[W.NAV.guidesLoans, 2],
				[W.NAV.guidesSavings, 3],
			] as const) {
				expect(name).toMatch(lang === "en" ? /^Guides: / : /^Panduan: /);
				const group = within(pages()).getByRole("list", { name });
				expect(within(group).getAllByRole("link")).toHaveLength(count);
				expect(
					within(pages()).getByRole("heading", { name }),
				).toBeInTheDocument();
			}
			// Articles and About are headed "Petawang", as More's last section (PM324-1).
			const petawang = within(pages()).getByRole("list", {
				name: W.NAV.petawang,
			});
			expect(
				within(petawang)
					.getAllByRole("link")
					.map((a) => a.getAttribute("href")),
			).toEqual([`${prefix}/articles`, `${prefix}/about`]);
			expect(
				within(pages())
					.getAllByRole("heading")
					.map((h) => h.textContent),
			).toEqual([
				W.NAV.tools,
				W.NAV.guidesDeductions,
				W.NAV.guidesLoans,
				W.NAV.guidesSavings,
				W.NAV.petawang,
			]);
		});

	it("gives each guide the laptop More panel's icon, and each main page its own", async () => {
		await visit("/salary");
		await openMenu();
		const icons = within(pages())
			.getAllByRole("link")
			.map((a) => a.querySelector("svg")?.getAttribute("class")?.split(" ")[1]);
		expect(icons).toEqual([
			"lucide-calculator",
			"lucide-map",
			// Pay changes' calendar with some months marked (#586).
			"lucide-calendar-range",
			// Commitments' wallet, as on its card in the laptop header's Tools (#289).
			"lucide-wallet",
			// Tax relief's receipt with lines (#326): lucide has no receipt with a percent sign.
			"lucide-receipt-text",
			// What you own's coins (#307).
			"lucide-coins",
			// The Simulator's sliders (#317).
			"lucide-sliders-horizontal",
			"lucide-shield-check",
			// Your EPF accounts' layers (#321), after EPF and again under Savings.
			"lucide-layers",
			"lucide-heart-pulse",
			"lucide-briefcase",
			"lucide-receipt",
			// How tax relief works (#334): coins in a hand, apart from PCB's and Tax relief's receipts.
			"lucide-hand-coins",
			"lucide-file-search",
			"lucide-percent",
			"lucide-piggy-bank",
			// How to check a firm or scheme (#321): a magnifier with a tick.
			"lucide-search-check",
			"lucide-layers",
			"lucide-newspaper",
			"lucide-info",
		]);
	});

	for (const [path, marked] of MARKED)
		it(`${path}: marks ${marked ?? "nothing"} as the page shown`, async () => {
			await visit(path);
			await openMenu();
			const current = within(pages())
				.getAllByRole("link")
				.filter((a) => a.getAttribute("aria-current") === "page");
			expect(
				current.map((a) => a.textContent?.startsWith(marked ?? "")),
			).toEqual(marked === null ? [] : [true]);
			if (marked !== null)
				expect(current[0].className).toMatch(/bg-interactive-subtle/);
		});

	// An article is in Articles, but isn't the list its tile leads to (#167, PM166-1).
	for (const prefix of ["", "/ms"])
		it(`${prefix}/articles/belanjawan-2027: marks Articles as this page's section, not as the page shown`, async () => {
			await visit(`${prefix}/articles/belanjawan-2027`);
			await openMenu();
			const links = within(pages()).getAllByRole("link");
			expect(
				links.filter((a) => a.getAttribute("aria-current") === "page"),
			).toEqual([]);
			const marked = links.filter((a) => a.hasAttribute("aria-current"));
			expect(marked.map((a) => a.getAttribute("href"))).toEqual([
				`${prefix}/articles`,
			]);
			expect(marked[0]).toHaveAttribute("aria-current", "true");
			expect(marked[0].className).toMatch(/bg-interactive-subtle/);
		});

	it("has the language link under its heading, to the other language's page, as a whole page load", async () => {
		await visit("/ms/epf");
		await openMenu();
		const link = within(drawer()).getByRole("link", {
			name: LANGUAGE_NAMES.en.name,
		});
		expect(link).toHaveAttribute("href", "/epf");
		expect(link).toHaveAttribute("hreflang", "en");
		expect(link).toHaveAttribute("lang", "en");
		expect(
			within(drawer()).getByRole("heading", { name: ms.NAV.language }),
		).toBeInTheDocument();
		// Not inside the pages' navigation: it's a setting, not a page.
		expect(pages().contains(link)).toBe(false);
	});

	for (const [lang, prefix] of [
		["en", ""],
		["ms", "/ms"],
	] as const)
		it(`has the compact appearance and motion choices, with short words, which apply and persist: ${lang}`, async () => {
			await visit(`${prefix}/map`);
			const user = await openMenu();
			const appearance = within(drawer()).getByRole("radiogroup", {
				name: W.DISPLAY.appearance,
			});
			const motion = within(drawer()).getByRole("radiogroup", {
				name: W.DISPLAY.motion,
			});
			expect(
				within(appearance)
					.getAllByRole("radio")
					.map((r) => r.closest("label")?.textContent),
			).toEqual(Object.values(W.DISPLAY.short.themes));
			expect(
				within(motion)
					.getAllByRole("radio")
					.map((r) => r.closest("label")?.textContent),
			).toEqual(Object.values(W.DISPLAY.short.motions));
			// Compact: an icon before each word (RadioGroup's compact variant), as on laptop.
			for (const group of [appearance, motion])
				for (const radio of within(group).getAllByRole("radio"))
					expect(radio.closest("label")?.querySelector("svg")).not.toBeNull();
			await user.click(
				within(appearance).getByText(W.DISPLAY.short.themes.dark),
			);
			await user.click(
				within(motion).getByText(W.DISPLAY.short.motions.reduced),
			);
			expect(document.documentElement).toHaveAttribute("data-theme", "dark");
			expect(document.documentElement).toHaveAttribute(
				"data-motion",
				"reduced",
			);
			expect(localStorage.getItem("petawang-theme")).toBe("dark");
			expect(localStorage.getItem("petawang-motion")).toBe("reduced");
			// In place: the drawer stays open.
			expect(drawer()).toBeInTheDocument();
		});

	for (const [from, name, to] of [
		["/salary", NAV.map, "/map"],
		["/map", NAV.commitments, "/commitments"],
		["/ms/salary", ms.NAV.commitments, "/ms/commitments"],
		["/epf", "SOCSO", "/socso"],
		["/ms/map", ms.NAV.about, "/ms/about"],
	] as const)
		it(`${from}: following ${name} closes the drawer and goes to ${to}`, async () => {
			const { router } = await visit(from);
			const user = await openMenu();
			await user.click(
				within(pages())
					.getAllByRole("link")
					.find((a) => a.textContent?.startsWith(name)) as HTMLElement,
			);
			await waitFor(() => expect(router.state.location.pathname).toBe(to));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		});

	for (const path of ["/about", "/epf", "/commitments"])
		it(`${path}: the page shown's own link closes the drawer too, stays, and focus goes back to Menu`, async () => {
			const { router } = await visit(path);
			const user = await openMenu();
			await user.click(
				within(pages())
					.getAllByRole("link")
					.find((a) => a.getAttribute("aria-current")) as HTMLElement,
			);
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			await waitFor(() => expect(menuButton()).toHaveFocus());
			expect(router.state.location.pathname).toBe(path);
		});

	it("closes with Close and Escape, focus back on Menu", async () => {
		await visit("/epf");
		let user = await openMenu();
		await user.click(
			within(drawer()).getByRole("button", { name: CONTROLS.close }),
		);
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(menuButton()).toHaveFocus());
		user = await openMenu();
		await user.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(menuButton()).toHaveFocus());
	});

	it("has no accessibility violations, open", async () => {
		await visit("/epf");
		await openMenu();
		expect(await axe(document.body)).toHaveNoViolations();
	});
});
