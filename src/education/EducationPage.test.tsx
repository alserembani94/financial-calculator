import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { LATEST_YEAR, YEARS } from "#/breakdown";
import { formatRinggit } from "#/design-system";
import { getRouter } from "#/router";
import { OPTIONS_TEXT, TERMS } from "#/salary/wording";
import {
	headline,
	LICENSE,
	PAGES,
	type PageEntry,
	publisherNode,
	SCHEMES,
	type SchemeId,
} from "#/seo/pages";
import { rulesFile } from "#/seo/rules-file";
import { titleFor } from "#/seo/titles";
import { avoidedWords, unlawfulYear } from "#/seo/wording-check";
import { FOOTER, READING } from "#/site/wording";
import eisData from "../../docs/research/data/eis-2025.json";
import { escapeRegExp } from "../escape-reg-exp";
import { employerStep, exampleBands, exampleRows } from "./examples";
import { bandLabel, PAGE_TEXT, percent, rowLabel, WHAT_IT_IS } from "./wording";

// The root route loads the devtools in development, which tests are; they aren't under test.
vi.mock("#/devtools", () => ({ default: () => null }));

const RULES = rulesFile();
const latest = RULES.years[String(LATEST_YEAR)];
const entry = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;
/** One space for any run of white space, the no-break space after "RM" included. */
const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/**
 * A node's text as it reads: each element apart from the next (textContent would run a title
 * into the sentence after it), inline elements included, so spacing is checked loosely.
 */
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	const blocks = copy.querySelectorAll(
		"p, li, div, h1, h2, h3, th, td, caption",
	);
	for (const block of blocks) block.append(" ");
	return norm(copy.textContent ?? "");
};
const money = (sen: number) => norm(formatRinggit(sen));
const nlabel = norm;

/** The whole app at an address, as a visit to it would load it. */
async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}
const routeId = (router: ReturnType<typeof getRouter>) =>
	router.state.matches.at(-1)?.routeId;

/** Each table row's text, header cell first, as people (and screen readers) get it. */
const tableRows = (container: HTMLElement) =>
	[...container.querySelectorAll("table tbody tr")].map((tr) =>
		[...tr.children].map((cell) => text(cell)),
	);

/** The article's JSON-LD node in a page's graph. */
const article = (id: SchemeId) =>
	(entry(id).jsonLd?.["@graph"] as Record<string, unknown>[] | undefined)?.find(
		(n) => n["@type"] === "Article",
	) as Record<
		string,
		// biome-ignore lint/suspicious/noExplicitAny: JSON-LD read back in a test
		any
	>;

describe.each(SCHEMES)("the %s page (#38)", (scheme) => {
	it("is its own route, with the registry's title, its h1 and what it is", async () => {
		const { router } = await visit(`/${scheme}`);
		expect(routeId(router)).toBe(`/${scheme}`);
		expect(document.title).toBe(entry(scheme).title);
		expect(
			screen.getByRole("heading", { level: 1, name: headline(scheme) }),
		).toBeDefined();
		const what = screen.getByRole("region", { name: PAGE_TEXT.whatItIs });
		// Starts from the Salary screen's term hint (spec #13 §10.1), and is two or three sentences.
		expect(text(what.querySelector("p"))).toMatch(
			new RegExp(`^${escapeRegExp(TERMS[scheme].text)}`),
		);
		const sentences = text(what.querySelector("p")).split(/(?<=\.) /);
		expect(sentences.length).toBeGreaterThanOrEqual(2);
		expect(sentences.length).toBeLessThanOrEqual(3);
	});

	it("names its publisher, source, checked date and link from the rules module", async () => {
		await visit(`/${scheme}`);
		const own = latest[scheme];
		const sources = screen.getByRole("region", { name: READING.sources });
		// The rates source comes first; EPF adds its accounts sources after it (#321).
		const [link] = within(sources).getAllByRole("link");
		expect(link.getAttribute("href")).toBe(own.source.url);
		expect(text(link)).toContain(`${own.publisher}, ${own.source.title}`);
		const day = new Intl.DateTimeFormat("en-MY", {
			day: "numeric",
			month: "long",
			year: "numeric",
			timeZone: "UTC",
		}).format(new Date(`${own.checkedOn}T00:00:00Z`));
		expect(text(sources)).toContain(`Checked ${day}.`);
	});

	it("links to the Salary screen and carries the licence line", async () => {
		await visit(`/${scheme}`);
		expect(
			screen
				.getByRole("link", { name: PAGE_TEXT.toSalary })
				.getAttribute("href"),
		).toBe("/salary");
		const licence = screen.getByText(/shared under/).closest("p");
		expect(text(licence)).toBe(
			"This text and the rules on this page are shared under CC BY 4.0 (opens in a new tab).",
		);
		expect(
			within(licence as HTMLElement)
				.getByRole("link")
				.getAttribute("href"),
		).toBe(LICENSE);
	});

	it("has no word the brand avoids, no advice, and 2027 only as not law", async () => {
		const { container } = await visit(`/${scheme}`);
		for (const year of YEARS) {
			await userEvent.click(screen.getByRole("radio", { name: String(year) }));
			const all = text(container);
			expect(avoidedWords(all)).toEqual([]);
			expect(unlawfulYear(all)).toBe(false);
			expect(all).not.toMatch(/you should|we recommend/i);
			// No proposal ever in a table.
			for (const table of container.querySelectorAll("table"))
				expect(text(table)).not.toMatch(/2027|propos/i);
		}
	});

	it("passes axe, with tables read by their headers", async () => {
		const { container } = await visit(`/${scheme}`);
		for (const table of container.querySelectorAll("table")) {
			expect(table.querySelector("caption")).not.toBeNull();
			expect(table.querySelectorAll('th[scope="col"]').length).toBe(
				table.querySelectorAll("thead th").length,
			);
			for (const row of table.querySelectorAll("tbody tr"))
				expect(row.querySelector('th[scope="row"]')).not.toBeNull();
		}
		expect(await axe(container)).toHaveNoViolations();
	});

	it("offers exactly the years the rules file holds, the latest picked first", async () => {
		await visit(`/${scheme}`);
		const group = screen.getByRole("radiogroup", { name: PAGE_TEXT.year });
		expect(
			within(group)
				.getAllByRole("radio")
				.map((r) => r.getAttribute("value")),
		).toEqual(Object.keys(RULES.years));
		expect(Object.keys(RULES.years)).toEqual(YEARS.map(String));
		expect(
			within(group).getByRole("radio", { name: String(LATEST_YEAR) }),
		).toBeChecked();
	});

	it("has JSON-LD that says only what the page shows", async () => {
		const { container } = await visit(`/${scheme}`);
		const a = article(scheme);
		expect(a["@type"]).toBe("Article");
		expect(a.headline).toBe(text(screen.getByRole("heading", { level: 1 })));
		expect(a.description).toBe(entry(scheme).description);
		expect(a.inLanguage).toBe("en-MY");
		expect(a.license).toBe(
			screen.getByRole("link", { name: /CC BY 4.0/ }).getAttribute("href"),
		);
		expect(a.dateModified).toBe(entry(scheme).dateModified);
		expect(text(container)).toContain(
			READING.updated(entry(scheme).dateModified as string),
		);
		// The site's publisher node (#39), in the same graph.
		const graph = entry(scheme).jsonLd?.["@graph"] as Record<string, unknown>[];
		expect(graph.find((n) => n["@id"] === a.publisher["@id"])).toEqual(
			publisherNode(),
		);
		// One citation per source shown, with the shown title, address, publisher and day.
		const shown = [
			...screen
				.getByRole("region", { name: READING.sources })
				.querySelectorAll("a"),
		];
		expect(a.citation).toHaveLength(shown.length);
		const own = latest[scheme];
		expect(a.citation[0]).toEqual({
			"@type": "WebPage",
			name: own.source.title,
			url: shown[0].getAttribute("href"),
			publisher: { "@type": "Organization", name: own.publisher },
			lastReviewed: own.checkedOn,
		});
		expect(JSON.stringify(entry(scheme).jsonLd)).not.toContain("FAQPage");
	});
});

describe("the rates come from the rules module", () => {
	it("EPF: the rule in words and the Third Schedule's rows", async () => {
		const { container } = await visit("/epf");
		const r = latest.epf;
		const step = employerStep(r.partA);
		expect(step).toEqual({ upTo: 500000, below: 13, above: 12 });
		const all = text(container);
		expect(all).toContain(
			`Your employer pays about 13% on a wage up to ${money(500000)}, and about 12% above it.`,
		);
		expect(all).toContain(
			`Above ${money(r.aboveTable.above)}, you pay 11% and your employer 12%`,
		);
		// The age rules in spec #13 §4.3's words.
		expect(all).toContain(
			"You pay none from age 60. Your employer still pays 4%.",
		);
		expect(tableRows(container)).toEqual(
			exampleRows(r.partA, r.wageFloor).map((row) => [
				norm(rowLabel(row)),
				money(row.employee),
				money(row.employer),
			]),
		);
		expect(tableRows(container)[0][0]).toBe("RM 1,680.01 to RM 1,700.00");
	});

	it("SOCSO: LINDUNG 24 Jam in 2026, and the 2025 table when picked", async () => {
		const { container } = await visit("/socso");
		const rows = (year: string) =>
			exampleBands(RULES.years[year].socso.bands).map((band) => {
				const cell = band.firstCategory as Record<string, number>;
				return [
					nlabel(bandLabel(band)),
					money(cell.employee),
					...(cell.employeeLindung24Jam === undefined
						? []
						: [money(cell.employeeLindung24Jam)]),
					money(cell.employer),
				];
			});
		expect(tableRows(container)).toEqual(rows("2026"));
		expect(text(container)).toContain(
			"From 1 June 2026, your share includes LINDUNG 24 Jam",
		);
		expect(text(container)).toContain(
			"From age 60, all of what you pay is LINDUNG 24 Jam. Your employer still pays for injury at work.",
		);
		await userEvent.click(screen.getByRole("radio", { name: "2025" }));
		expect(tableRows(container)).toEqual(rows("2025"));
		expect(tableRows(container).at(-1)).toEqual([
			"Above RM 6,000.00",
			"RM 29.75",
			"RM 104.15",
		]);
		expect(text(container)).not.toContain("LINDUNG");
		expect(text(container)).toContain(
			"You pay none from age 60. Your employer still pays for injury at work.",
		);
	});

	it("EIS: names Act 800 by its current title (#147)", async () => {
		const current = eisData.actDisplayName.find((n) => n.to === null);
		expect(current?.name).toBe(
			"Employment Insurance System and Employment Services Act 2017",
		);
		expect(WHAT_IT_IS.eis.join(" ")).toContain(current?.name);
		const { container } = await visit("/eis");
		expect(text(container)).toContain(current?.name);
	});

	it("EIS: the shares, ceiling, ages and bands", async () => {
		const { container } = await visit("/eis");
		const r = latest.eis;
		const all = text(container);
		expect(all).toContain(
			"You and your employer each pay about 0.2% of your wage.",
		);
		expect(all).toContain(
			`Contributions stop rising above ${money(r.ceiling)}.`,
		);
		expect(all).toContain("None under 18, from you or your employer.");
		expect(all).toContain("None from age 60, from you or your employer.");
		expect(tableRows(container)).toEqual(
			exampleBands(r.bands).map((band) => [
				nlabel(bandLabel(band)),
				money(band.employee),
				money(band.employer),
			]),
		);
	});

	it("PCB: the reliefs, every row of the tax table, and the 2025 source when picked", async () => {
		const { container } = await visit("/pcb");
		const r = latest.pcb;
		expect(tableRows(container)).toEqual(
			r.table.map((row, i) => [
				nlabel(bandLabel({ above: row.M, upTo: r.table[i + 1]?.M ?? null })),
				percent(row.rate),
			]),
		);
		const reliefs = [
			...container.querySelectorAll('li[data-slot="amount-row"]'),
		].map((li) => text(li.lastElementChild));
		expect(reliefs).toEqual(
			[
				r.reliefs.self,
				r.reliefs.spouse,
				r.reliefs.perChild,
				r.reliefs.epfUpTo,
			].map((sen) => money(sen)),
		);
		// Under the reliefs, the ones PCB leaves out and the way to Tax relief (#333).
		const list = container.querySelector('li[data-slot="amount-row"]')
			?.parentElement as HTMLElement;
		const line = list.nextElementSibling as HTMLElement;
		expect(text(line)).toBe(
			"Other reliefs are claimed when you file, or on Form TP1. See Tax relief.",
		);
		expect(
			within(line).getByRole("link", { name: "Tax relief" }),
		).toHaveAttribute("href", "/tax-relief");
		expect(line.nextElementSibling?.textContent).toBe("Tax rates for the year");
		await userEvent.click(screen.getByRole("radio", { name: "2025" }));
		expect(
			text(screen.getByRole("region", { name: READING.sources })),
		).toContain("PCB specification for 2025");
	});
});

describe("the words the reviews settled (CR11-2, CR11-3, CR11-4, PM11-2 to PM11-6)", () => {
	it("EPF: the scope, the floor for a full month and how Petawang counts it, rows not bands", async () => {
		const { container } = await visit("/epf");
		const all = text(container);
		expect(all).toContain(
			"These are the rates for Malaysian citizens: Part A of the Third Schedule under 60, and Part E from 60.",
		);
		expect(all).toContain(
			`For a full month's work, a wage under ${money(170000)}, the minimum wage, is counted as ${money(170000)}. Petawang counts it this way for every month of ${LATEST_YEAR}.`,
		);
		expect(container.querySelector("caption")?.textContent).toBe(
			`EPF each month under 60 in ${LATEST_YEAR}, for some rows of the Third Schedule`,
		);
		expect(all).toContain(
			"Every row, for each year Petawang offers, is in its rules file.",
		);
		expect(all).not.toMatch(/\bbands?\b/);
		await userEvent.click(screen.getByRole("radio", { name: "2025" }));
		expect(text(container)).toContain(
			"Petawang counts it this way for every month of 2025.",
		);
		expect(container.querySelector("caption")?.textContent).toContain(
			"under 60 in 2025,",
		);
	});

	it("SOCSO: both categories' triggers, cover on the way to work, and the closed opt-out", async () => {
		const { container } = await visit("/socso");
		expect(text(container)).toContain(
			"Under 60, the first category covers injury at work or on the way, and invalidity. From 60, or if you first joined SOCSO at 55 or older, the second category covers injury at work or on the way.",
		);
		expect(text(container)).toContain(
			"Local employees could opt out of it until 31 August 2026, when the window closed. Most pay it, and first-time workers must contribute.",
		);
		// The same facts as the Salary screen's LINDUNG 24 Jam option.
		expect(OPTIONS_TEXT.skbbk.help).toContain(
			"The opt-out window closed on 31 August 2026, and first-time workers must contribute",
		);
		await userEvent.click(screen.getByRole("radio", { name: "2025" }));
		expect(text(container)).not.toContain("opt out");
	});

	it("PCB: what it is without repeating itself, the rebate, and the whole table's line", async () => {
		const { container } = await visit("/pcb");
		const all = text(container);
		expect(text(screen.getByRole("region", { name: PAGE_TEXT.whatItIs }))).toBe(
			`${PAGE_TEXT.whatItIs} ${TERMS.pcb.text} When you file your tax return, any tax still due is paid then, and any paid over is refunded.`,
		);
		expect(all).toContain(
			"PCB also takes off the tax rebate for smaller chargeable incomes, so less is due at those incomes than these rates alone give.",
		);
		expect(all).toContain(
			"The reliefs and this table, for each year Petawang offers, are also in its rules file.",
		);
		expect(all).not.toContain("Every band");
	});
});

describe("proposals", () => {
	it("show on the PCB page only, under the not-yet-law label, outside every table", async () => {
		const { container } = await visit("/pcb");
		const label = screen.getByText(PAGE_TEXT.proposal.title);
		const alert = label.closest("div.rounded-card") as HTMLElement;
		expect(text(alert)).toBe(
			"Proposed in Budget 2027, not yet law Budget 2027 would raise the relief for yourself and change the rates on some bands of income. Not used in Petawang's figures. What Budget 2027 changes",
		);
		// It ends with one link, to the article (#162, #169).
		const links = within(alert).getAllByRole("link");
		expect(links).toHaveLength(1);
		expect(links[0]).toHaveAccessibleName("What Budget 2027 changes");
		expect(links[0].getAttribute("href")).toBe("/articles/belanjawan-2027");
		expect(alert.lastElementChild?.textContent).toMatch(/changes$/);
		expect(alert.closest("table")).toBeNull();
		// 2027 only in the proposal: the page's text without it names no 2027.
		expect(text(container).replace(text(alert), "")).not.toMatch(/2027/);
	});

	it.each(["epf", "socso", "eis"])("show none on the %s page", async (id) => {
		const { container } = await visit(`/${id}`);
		expect(text(container)).not.toMatch(/2027|propos/i);
		// No link to an article either (#162).
		for (const link of container.querySelectorAll("a"))
			expect(link.getAttribute("href")).not.toMatch(/\/articles/);
	});
});

describe("titles on in-app navigation (spec #27 §6.2)", () => {
	it("follow the page through the footer, the Salary link and an unknown address", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/epf");
		expect(document.title).toBe(entry("epf").title);
		const nav = screen.getByRole("navigation", { name: FOOTER.nav });
		expect(
			within(nav)
				.getByRole("link", { name: "EPF" })
				.getAttribute("aria-current"),
		).toBe("page");
		await user.click(within(nav).getByRole("link", { name: "SOCSO" }));
		await screen.findByRole("heading", { level: 1, name: headline("socso") });
		expect(routeId(router)).toBe("/socso");
		expect(document.title).toBe(entry("socso").title);
		await user.click(screen.getByRole("link", { name: PAGE_TEXT.toSalary }));
		await screen.findByRole("textbox", { name: "Monthly salary" });
		expect(routeId(router)).toBe("/salary");
		expect(document.title).toBe(entry("salary").title);
		await act(() => router.navigate({ to: "/pcb" }));
		expect(document.title).toBe(entry("pcb").title);
		await act(() => router.navigate({ href: "/no-such-page" }));
		expect(document.title).toBe(entry("not-found").title);
	});

	it("never show another page's title on the way, not even for a moment (QA11-1)", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/epf");
		// Every title set from here on, in order: document.title, wrapped on the document itself.
		const titles: string[] = [];
		let proto: object | null = Object.getPrototypeOf(document);
		while (proto && !Object.hasOwn(proto, "title"))
			proto = Object.getPrototypeOf(proto);
		const real = Object.getOwnPropertyDescriptor(proto, "title");
		Object.defineProperty(document, "title", {
			configurable: true,
			get: () => real?.get?.call(document),
			set: (value: string) => {
				titles.push(value);
				real?.set?.call(document, value);
			},
		});
		try {
			const footerLink = (name: string) =>
				within(screen.getByRole("navigation", { name: FOOTER.nav })).getByRole(
					"link",
					{ name },
				);
			await user.click(footerLink("SOCSO"));
			await screen.findByRole("heading", { level: 1, name: headline("socso") });
			expect(routeId(router)).toBe("/socso");
			await user.click(footerLink("PCB"));
			await screen.findByRole("heading", { level: 1, name: headline("pcb") });
			// Every title the page set during both navigations, in order.
			expect(titles).toEqual([entry("socso").title, entry("pcb").title]);
			expect(document.title).toBe(entry("pcb").title);
		} finally {
			Reflect.deleteProperty(document, "title");
		}
	});

	it("are worked out from the matched route, not the address alone", () => {
		expect(titleFor("/salary", "/salary")).toBe(entry("salary").title);
		expect(titleFor("/epf", "/epf")).toBe(entry("epf").title);
		// No route matched, or only part of the address.
		expect(titleFor("/Salary", "__root__")).toBe(entry("not-found").title);
		expect(titleFor("/salary/more", "/salary")).toBe(entry("not-found").title);
		// A route without an entry (the showcase, in development) leaves the title alone.
		expect(titleFor("/showcase", "/showcase/")).toBeUndefined();
	});
});

describe("the Salary screen's footer", () => {
	it("links each guide in a sentence per group under Guides, not a navigation bar (#224)", async () => {
		const router = getRouter(
			createMemoryHistory({ initialEntries: ["/salary"] }),
		);
		await act(() => router.load());
		render(<RouterProvider router={router} />);
		const nav = await screen.findByRole("navigation", { name: FOOTER.nav });
		expect(text(nav)).toBe(
			"Guides Deductions: EPF, SOCSO, EIS, PCB and tax relief. Loans and credit: What is CCRIS? · How loan interest works Savings and investments: Kinds of savings and investments · How to check a firm or scheme · Your EPF accounts",
		);
		expect(
			within(nav)
				.getAllByRole("link")
				.map((a) => [a.getAttribute("href"), a.getAttribute("aria-current")]),
		).toEqual([
			...SCHEMES.map((s) => [`/${s}`, null]),
			["/reliefs", null],
			["/ccris", null],
			["/interest", null],
			["/savings-and-investments", null],
			["/check-a-firm", null],
			["/epf#your-epf-accounts", null],
		]);
		expect(nav.closest("footer")).not.toBeNull();
	});
});
