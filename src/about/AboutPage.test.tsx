import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { LATEST_YEAR, sources, yearFacts } from "#/breakdown";
import { formatRinggit } from "#/design-system";
import { renderInApp } from "#/design-system/test/render";
import { getRouter } from "#/router";
import { ASSUMPTIONS } from "#/salary/wording";
import { IS_NOT, LONG_ABOUT, ONE_LINE, PRIVACY_LINE } from "#/seo/brand";
import {
	ATTRIBUTION,
	CALCULATOR_TOOL,
	headline,
	LICENSE,
	ORIGIN,
	PAGES,
	type PageEntry,
	publisherNode,
	SCHEMES,
} from "#/seo/pages";
import { avoidedWords, unlawfulYear } from "#/seo/wording-check";
import { SiteFooter } from "#/site/SiteFooter";
import { FOOTER } from "#/site/wording";
import { WhoSection } from "./AboutPage";
import { GOLDEN_CASES } from "./golden";
import { WHO, type Who } from "./who";
import { ABOUT_TEXT } from "./wording";

// The root route loads the devtools in development, which tests are; they aren't under test.
vi.mock("#/devtools", () => ({ default: () => null }));

const ROOT = join(import.meta.dirname, "../..");
const BRAND = readFileSync(join(ROOT, "docs/brand.md"), "utf8");
const entry = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;
const about = entry("about");
/** One space for any run of white space, the no-break space after "RM" included. */
const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as it reads, each block apart from the next. */
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, h1, h2, h3"))
		block.append(" ");
	return norm(copy.textContent ?? "");
};
/** Everything a person reads in the page's main column, without the footer. */
const mainText = () => text(document.querySelector("main"));

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}
const routeId = (router: ReturnType<typeof getRouter>) =>
	router.state.matches.at(-1)?.routeId;
const region = (name: string) => screen.getByRole("region", { name });

/** A blockquote line in docs/brand.md, after the bold label that introduces it. */
function brandQuote(label: string): string {
	const at = BRAND.indexOf(label);
	expect(at, label).toBeGreaterThan(-1);
	return (BRAND.slice(at).match(/\n> (.+)\n/) as RegExpMatchArray)[1];
}

/** A clearly fake "Who's behind it", for the tests only. */
const FIXTURE: Who = {
	paragraphs: {
		en: ["Fixture paragraph one.", "Fixture paragraph two."],
		ms: ["Perenggan contoh satu."],
	},
	contact: {
		text: "fixture@example.invalid",
		href: "mailto:fixture@example.invalid",
	},
	publisher: { type: "Person", name: "Fixture" },
};

describe("the brand's wording, word for word from docs/brand.md", () => {
	it("the long about text, the disclaimer and the privacy line", () => {
		expect(LONG_ABOUT).toBe(brandQuote("**Long** (about 100 words):"));
		expect(FOOTER.disclaimer).toBe(
			brandQuote("**Footer disclaimer** (every page):"),
		);
		expect(PRIVACY_LINE).toBe(
			brandQuote("**Privacy line** (next to any input):"),
		);
		expect(ONE_LINE).toBe(brandQuote("**One line** (bios, app stores):"));
	});

	it("what Petawang is not, without the ADR numbers", () => {
		const section = BRAND.slice(
			BRAND.indexOf("### What Petawang is not"),
			BRAND.indexOf("## About text"),
		);
		const items = [...section.matchAll(/^- \*\*(.+?)\*\* (.+)$/gm)].map(
			([, lead, rest]) => [lead, rest.replace(/ \(ADR-\d{4}\)/, "")],
		);
		expect(items).toEqual(IS_NOT.map((item) => [...item]));
	});
});

describe("/about (#39)", () => {
	it("is its own route, with the registry's title and h1", async () => {
		const { router } = await visit("/about");
		expect(routeId(router)).toBe("/about");
		expect(document.title).toBe(about.title);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
			about.og.title,
		);
	});

	it("has #39's sections, in order", async () => {
		await visit("/about");
		const s = ABOUT_TEXT.sections;
		expect(
			screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
		).toEqual([
			s.what,
			s.who,
			s.isNot,
			s.how,
			s.data,
			s.tool,
			s.reuse,
			s.pages,
		]);
		for (const name of Object.values(s))
			expect(region(name).querySelector("h2")?.textContent).toBe(name);
	});

	it("says what Petawang is in the brand's long text, and what it isn't with the disclaimer", async () => {
		await visit("/about");
		expect(text(region(ABOUT_TEXT.sections.what))).toBe(
			`${ABOUT_TEXT.sections.what} ${LONG_ABOUT}`,
		);
		const isNot = region(ABOUT_TEXT.sections.isNot);
		expect([...isNot.querySelectorAll("li")].map((li) => text(li))).toEqual(
			IS_NOT.map(([lead, rest]) => `${lead} ${rest}`),
		);
		expect(text(isNot)).toContain(FOOTER.disclaimer);
	});

	it("shows the placeholder notice in Who's behind it only while the owner's text is missing", async () => {
		await visit("/about");
		const who = region(ABOUT_TEXT.sections.who);
		if (WHO === null) {
			expect(text(who)).toBe(
				`${ABOUT_TEXT.sections.who} ${ABOUT_TEXT.placeholder.title} ${ABOUT_TEXT.placeholder.body}`,
			);
		} else {
			expect(text(who)).not.toContain(ABOUT_TEXT.placeholder.title);
			for (const p of WHO.paragraphs.en) expect(text(who)).toContain(norm(p));
		}
	});

	it("Who's behind it shows the owner's words and contact, and no placeholder, once supplied", () => {
		const { container, unmount } = renderInApp(<WhoSection who={FIXTURE} />);
		expect(text(container)).toBe(
			`${ABOUT_TEXT.sections.who} Fixture paragraph one. Fixture paragraph two. ${ABOUT_TEXT.contact}fixture@example.invalid`,
		);
		expect(within(container).getByRole("link").getAttribute("href")).toBe(
			"mailto:fixture@example.invalid",
		);
		unmount();
		const withProfile = renderInApp(
			<WhoSection
				who={{
					...FIXTURE,
					profile: {
						text: { en: "Fixture on GitHub", ms: "Fixture di GitHub" },
						href: "https://example.invalid/f",
					},
				}}
			/>,
		);
		expect(
			within(withProfile.container)
				.getByRole("link", { name: "Fixture on GitHub" })
				.getAttribute("href"),
		).toBe("https://example.invalid/f");
		withProfile.unmount();
		const empty = renderInApp(<WhoSection who={null} />);
		expect(text(empty.container)).toContain(ABOUT_TEXT.placeholder.title);
		expect(empty.container.querySelector("a")).toBeNull();
	});

	it("lists the Salary screen's sources for the latest year, each with its publisher, title, link and checked day", async () => {
		await visit("/about");
		const how = region(ABOUT_TEXT.sections.how);
		const links = [...how.querySelectorAll('a[target="_blank"]')];
		const shown = sources(LATEST_YEAR);
		expect(links.map((a) => a.getAttribute("href"))).toEqual(
			shown.map((s) => s.href),
		);
		for (const source of shown) {
			const day = new Intl.DateTimeFormat("en-MY", {
				day: "numeric",
				month: "long",
				year: "numeric",
				timeZone: "UTC",
			}).format(new Date(`${source.checkedOn}T00:00:00Z`));
			expect(text(how)).toContain(
				`${source.publisher}, ${source.title} (opens in a new tab). Checked ${day}.`,
			);
		}
		expect(text(how)).toContain(`sources of ${LATEST_YEAR}'s rules`);
	});

	it("shows the golden-case count from the fixture, never typed", async () => {
		const fixture = JSON.parse(
			readFileSync(join(ROOT, "tests/fixtures/golden.json"), "utf8"),
		);
		expect(GOLDEN_CASES).toBe(fixture.cases.length);
		await visit("/about");
		expect(text(region(ABOUT_TEXT.sections.how))).toContain(
			`checked against ${new Intl.NumberFormat("en-MY").format(fixture.cases.length)} worked cases`,
		);
	});

	it("doesn't put the fixture in the app: nothing under src/ imports it", () => {
		// A positive control: the pattern finds an import, as the golden test writes one.
		expect(
			/(?:from|import\()\s*["'][^"']*golden\.json/.test(
				readFileSync(join(ROOT, "tests/golden.test.ts"), "utf8"),
			),
		).toBe(true);
		const found: string[] = [];
		const walk = (dir: string) => {
			for (const name of readdirSync(dir)) {
				const path = join(dir, name);
				if (statSync(path).isDirectory()) walk(path);
				else if (
					/\.(ts|tsx)$/.test(name) &&
					!/\.test\.tsx?$/.test(name) &&
					/(?:from|import\()\s*["'][^"']*golden\.json/.test(
						readFileSync(path, "utf8"),
					)
				)
					found.push(path);
			}
		};
		walk(join(ROOT, "src"));
		expect(found).toEqual([]);
	});

	it("says how amounts are rounded, from the Salary screen's own threshold", async () => {
		await visit("/about");
		const how = text(region(ABOUT_TEXT.sections.how));
		const above = norm(formatRinggit(yearFacts(LATEST_YEAR).epfRoundsUpAbove));
		expect(above).toBe("RM 20,000.00");
		expect(how).toContain(`Above ${above}, EPF is a rate of the wage`);
		expect(how).toContain("in whole sen");
		expect(how).toContain("only rules that are law");
		expect(
			within(region(ABOUT_TEXT.sections.how))
				.getByRole("link", { name: "rules file" })
				.getAttribute("href"),
		).toBe("/rules.json");
	});

	it("lists the fixed assumptions of spec #13 §4.2 item 7, as the Salary screen words them", async () => {
		expect(Object.values(ASSUMPTIONS)).toEqual([
			"The same salary every month, January to December.",
			"No allowances or overtime, and no bonus.",
			"A private-sector job with one employer.",
		]);
		await visit("/about");
		const list = region(ABOUT_TEXT.sections.how).querySelectorAll("ul li");
		expect([...list].map((li) => text(li))).toEqual(Object.values(ASSUMPTIONS));
	});

	it("says what happens to your data in the brand's privacy line", async () => {
		await visit("/about");
		const data = text(region(ABOUT_TEXT.sections.data));
		expect(data).toContain(PRIVACY_LINE);
		expect(data).toContain("no accounts and no analytics");
	});

	it("says what the calculator tool does with an assistant's figures, and how to add it to Claude, without saying MCP (#242)", async () => {
		await visit("/about");
		const tool = region("Calculator tool");
		const t = ABOUT_TEXT.tool;
		expect(text(tool)).toBe(
			`Calculator tool ${t.what} ${t.sends} ${t.host} ${t.provider} ${t.pages} ${t.addHeading} ${t.addIntro} ${t.steps[0]} ${t.steps[1]} ${t.steps[2]}${CALCULATOR_TOOL} ${t.plans}`,
		);
		// #210's agreed meaning, the host, ADR-0010's provider sentence and the pages' promise beside
		// them, word for word: each is a promise the lawyer reads (#210 questions 13 and 14).
		expect(t.sends).toBe(
			"If you ask an assistant to use it, the assistant sends Petawang the figures you gave it. Petawang works out the breakdown, sends it back and keeps nothing: no record of the figures, no logs, no account.",
		);
		expect(t.host).toBe(
			"Petawang runs on Cloudflare, so each request passes through Cloudflare on the way, as every page does.",
		);
		expect(t.provider).toBe(
			"The assistant's provider can keep your conversation, figures included, under its own terms. Petawang can't change that.",
		);
		expect(t.pages).toBe(
			"What you type into Petawang's own pages still never leaves your device.",
		);
		expect(within(tool).getByRole("heading", { level: 3 }).textContent).toBe(
			"Adding it to Claude",
		);
		expect(t.addIntro).toBe(
			"There's nothing to sign in to at Petawang. In Claude:",
		);
		expect([...tool.querySelectorAll("ol li")].map((li) => text(li))).toEqual([
			'Open "Settings", then "Connectors".',
			'Choose "Add custom connector".',
			`Give it a name, such as Petawang, and enter this address: ${ORIGIN}/mcp`,
		]);
		expect(t.plans).toBe(
			"On a Team or Enterprise plan, an owner may need to add it.",
		);
		expect(CALCULATOR_TOOL).toBe(`${ORIGIN}/mcp`);
		// The address breaks after "//" and before each "." first (<wbr>), and still reads, and
		// copies, as exactly the address.
		const code = tool.querySelector("code");
		expect(code?.textContent).toBe(CALCULATOR_TOOL);
		expect(code?.innerHTML).toBe(
			"https://<wbr>finance<wbr>.alserembani<wbr>.com/mcp",
		);
		// The address is text to copy, not a link: it answers only an assistant.
		expect(within(tool).queryByRole("link")).toBeNull();
		// "MCP" only in /llms.txt (CONTEXT.md, "Calculator tool"), nowhere a person reads.
		expect(document.body.textContent).not.toMatch(/\bMCP\b/);
		expect(document.title).not.toMatch(/\bMCP\b/);
	});

	it.each([
		"/salary",
		"/commitments",
		"/map",
	])("leaves %s without the calculator tool, its privacy line as it was (#215)", async (path) => {
		await visit(path);
		const page = document.body.textContent ?? "";
		expect(page).not.toMatch(/calculator tool|alat pengiraan|\/mcp|\bMCP\b/i);
		expect(page).toContain(PRIVACY_LINE);
	});

	it("says how to reuse the rules and text, from the licence and attribution constants", async () => {
		await visit("/about");
		const reuse = region(ABOUT_TEXT.sections.reuse);
		expect(text(reuse)).toBe(
			`${ABOUT_TEXT.sections.reuse} The rules file, /rules.json, the summary at /llms.txt and the text of the education pages are shared under CC BY 4.0 (opens in a new tab). You may copy and adapt them, commercially too. The statutory rules are the publishers' (EPF, PERKESO, LHDN). The licence covers how Petawang collects and writes them, not the law. To credit them, name "${ATTRIBUTION}", link the licence, and say if you changed anything.`,
		);
		expect(
			within(reuse)
				.getAllByRole("link")
				.map((a) => a.getAttribute("href")),
		).toEqual(["/rules.json", "/llms.txt", LICENSE]);
		// docs/licence.md's limit, word for word.
		expect(
			readFileSync(join(import.meta.dirname, "../../docs/licence.md"), "utf8"),
		).toContain(ABOUT_TEXT.reuse.law);
	});

	it("links the Salary screen and the four education pages", async () => {
		await visit("/about");
		const links = within(region(ABOUT_TEXT.sections.pages)).getAllByRole(
			"link",
		);
		expect(links.map((a) => [a.getAttribute("href"), text(a)])).toEqual([
			["/salary", entry("salary").og.title],
			...SCHEMES.map((s) => [`/${s}`, headline(s)]),
		]);
	});

	it("has JSON-LD that says only what the page shows", async () => {
		await visit("/about");
		const graph = about.jsonLd?.["@graph"] as Record<string, unknown>[];
		const page = graph.find((n) => n["@type"] === "AboutPage") as Record<
			string,
			unknown
		>;
		expect(page.name).toBe(text(screen.getByRole("heading", { level: 1 })));
		expect(page.description).toBe(about.description);
		expect(mainText()).toContain(
			ABOUT_TEXT.updated(about.dateModified as string),
		);
		expect(mainText()).toContain("Page updated 7 December 2026.");
		// The publisher's name is one the page says, and nothing about it the page doesn't.
		const publisher = publisherNode();
		expect(Object.keys(publisher).sort()).toEqual([
			"@id",
			"@type",
			"name",
			"sameAs",
			"url",
		]);
		expect(mainText()).toContain(publisher.name as string);
		// sameAs is the profile the page links to, not one it keeps quiet about.
		expect(
			screen
				.getAllByRole("link")
				.map((a) => a.getAttribute("href"))
				.includes(publisher.sameAs as string),
		).toBe(true);
	});

	it("has no word the brand avoids outside the brand's own approved lines, and no 2027", async () => {
		await visit("/about");
		let all = mainText();
		// The brand's own lines name what Petawang doesn't do: "recommend", "score", "rating".
		for (const approved of [LONG_ABOUT, ...IS_NOT.flat()])
			all = all.replace(approved, "");
		expect(all).not.toBe(mainText());
		expect(avoidedWords(all)).toEqual([]);
		expect(unlawfulYear(mainText())).toBe(false);
		expect(mainText()).not.toMatch(/2027|you should|we recommend/i);
	});

	it("passes axe", async () => {
		const { container } = await visit("/about");
		expect(await axe(container)).toHaveNoViolations();
	});
});

describe("the footer's link to /about (#39)", () => {
	it.each([
		"/salary",
		...SCHEMES.map((s) => `/${s}`),
	])("is on %s, and not marked current", async (path) => {
		await visit(path);
		const link = within(
			document.querySelector("footer") as HTMLElement,
		).getByRole("link", { name: FOOTER.about });
		expect(link.getAttribute("href")).toBe("/about");
		expect(link.getAttribute("aria-current")).toBeNull();
	});

	it("is marked current on /about", async () => {
		await visit("/about");
		expect(
			within(document.querySelector("footer") as HTMLElement)
				.getByRole("link", { name: FOOTER.about })
				.getAttribute("aria-current"),
		).toBe("page");
	});

	it("is in the footer itself, so every page with the footer has it", () => {
		const { container } = renderInApp(<SiteFooter />);
		expect(
			within(container)
				.getByRole("link", { name: FOOTER.about })
				.getAttribute("href"),
		).toBe("/about");
	});
});

describe("titles on in-app navigation to and from /about", () => {
	/** Records every title set from here on, in order. */
	function recordTitles() {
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
		return {
			titles,
			restore: () => Reflect.deleteProperty(document, "title"),
		};
	}

	it("from the Salary screen's footer to /about, then to /epf and /salary from its links, with no other title on the way", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/salary");
		const record = recordTitles();
		try {
			await user.click(screen.getByRole("link", { name: FOOTER.about }));
			await screen.findByRole("heading", { level: 1, name: about.og.title });
			expect(routeId(router)).toBe("/about");
			const pages = () => region(ABOUT_TEXT.sections.pages);
			await user.click(
				within(pages()).getByRole("link", { name: headline("epf") }),
			);
			await screen.findByRole("heading", { level: 1, name: headline("epf") });
			expect(routeId(router)).toBe("/epf");
			await user.click(screen.getByRole("link", { name: FOOTER.about }));
			await screen.findByRole("heading", { level: 1, name: about.og.title });
			expect(routeId(router)).toBe("/about");
			await user.click(
				within(pages()).getByRole("link", { name: entry("salary").og.title }),
			);
			await screen.findByRole("textbox", { name: "Monthly salary" });
			expect(routeId(router)).toBe("/salary");
			expect(record.titles).toEqual([
				about.title,
				entry("epf").title,
				about.title,
				entry("salary").title,
			]);
		} finally {
			record.restore();
		}
	});
});
