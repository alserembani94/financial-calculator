// The header on laptop and wider (#121): the site's navigation with the page shown marked, and
// Tools. happy-dom has no CSS, so what `lg`
// hides is in the DOM here; e2e/site-header.spec.ts checks what shows at each width.
// Edit details, Change display and the language link are in SiteHeader.details.test.tsx; the guides
// under More in SiteHeader.guides.test.tsx.

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import * as salaryEn from "#/salary/wording";
import * as salaryMs from "#/salary/wording.ms";
import { TOOL_PAGES } from "./site-pages";
import { FOOTER, more, NAV, nav, visit, W } from "./test/header";
import * as en from "./wording";
import * as ms from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

const { DETAILS } = salaryEn;

const tools = () => within(nav()).getByRole("button", { name: W.NAV.tools });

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

describe("the header's words", () => {
	it("say Edit details as Salary's own button does, in each language", () => {
		expect(NAV.edit).toBe(DETAILS.edit);
		expect(ms.NAV.edit).toBe(salaryMs.DETAILS.edit);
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
