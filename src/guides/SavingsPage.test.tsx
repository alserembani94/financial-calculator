// "Kinds of savings and investments" (#308): the guide page as a reader meets it, its words against
// the copy (docs/research/what-you-own-copy.md §16, with §1, §4 and §9's approved strings), its
// sources and their dates, and what it must never show, in both languages. The Malay page's own
// checks are in SavingsPage.ms.test.tsx.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import {
	GUIDE_SOURCES,
	guideHeadline,
	guideWarnings,
	isRealDay,
	LICENSE,
	malayTwins,
	PAGES,
	type PageEntry,
} from "#/seo/pages";
import { ogTitle } from "#/seo/titles";
import { formatDate } from "#/site/language";
import * as siteEn from "#/site/wording";
import * as siteMs from "#/site/wording.ms";
import {
	ACCESS_GROUPS,
	GROUP_ORDER,
	KIND_SOURCES,
	SAVINGS_GUIDE_SOURCES,
	SAVINGS_KINDS,
} from "./savings-kinds";
import {
	BNM_FCI_SURVEY,
	EMERGENCY_CASH,
	KWSP_ACCOUNTS,
	KWSP_DIVIDEND,
	PTPTN,
	type SavingsSource,
	TH_ISTITOAH,
	TH_SAVINGS,
} from "./savings-sources";
import { copyRow, copyRows, copySection } from "./test/copy";
import { RECORD_STATE, recordState, TELLS_THE_PERSON } from "./test/names";
import {
	ALLOWED_FIGURES,
	capitalisedIn,
	figuresIn,
	namesAFirm,
	RANKS,
	ratesIn,
	SAVINGS_PROPER_NAMES,
	SHARIAH_LABEL,
	shariahLabelsIn,
	withoutAllowedPercent,
	withoutAsnbHarus,
} from "./test/savings-guards";
import * as en from "./wording";
import * as ms from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

const { SAVINGS } = en;
const GUIDE = "savings-and-investments";
const entry = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;
const norm = (value: string) =>
	value
		.replace(/[ ⁠]/g, (c) => (c === " " ? " " : ""))
		.replace(/\s+/g, " ")
		.trim();
/** A node's text as it reads, each block apart from the next. */
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, dt, dd, h1, h2, h3"))
		block.append(" ");
	return norm(copy.textContent ?? "");
};
/** A fact's words: its sentence, then its link's text. */
const fact = (value: en.Fact) =>
	norm(typeof value === "string" ? value : `${value.text} ${value.link}`);
/** A fact as the page reads it: a link is followed by its new-tab label. */
const factOnPage = (value: en.Fact, newTab: string) =>
	typeof value === "string" ? fact(value) : `${fact(value)} ${newTab}`;

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

/** Every row of a three-column table in What you own's copy, in order, past its header row: [English, Malay]. */
const everyRow = (heading: string) =>
	[
		...copySection(heading, "what-you-own").matchAll(
			/^\| (.+?) \| (.+?) \| (.+?) \|$/gm,
		),
	]
		.slice(1)
		.map(([, , english, malay]) => [english, malay] as const);

const FACTS = [
	"whatItIs",
	"value",
	"oversight",
	"takingOut",
	"shariah",
	"taxRelief",
	"record",
	"check",
] as const;

describe("the copy (#308, copy §16, with §1, §4 and §9)", () => {
	const page = copyRows("### 16.1 Page", "what-you-own");
	const menu = copyRows("## 1. Tools menu and footer", "what-you-own");
	// §4's and §16.2's rows share their first cells ("Group", a publisher), so read every row.
	const groups = everyRow("## 4. Split by when it can be used");
	const sources = everyRow("### 16.2 Sources");
	const picker = copyRows('## 9. Picker: "Add what you own"', "what-you-own");
	const row = (name: string) => copyRow(page, name).map(norm);

	it.each([
		["en", en, siteEn, 0],
		["ms", ms, siteMs, 1],
	] as const)("is the copy word for word, in %s", (lang, words, site, i) => {
		const S = words.SAVINGS;
		expect(S.title).toBe(row("Title")[i]);
		for (const [n, line] of S.intro.entries())
			expect(line).toBe(row(`Intro ${n + 1}`)[i]);
		expect(S.contents).toBe(row("Jump links heading")[i]);
		for (const [key, label] of Object.entries(S.labels))
			expect(label, key).toBe(row(`Label: ${key}`)[i]);
		expect(norm(S.emergencyCash)).toBe(
			row("Emergency cash (draft wording; figures from BNM)")[i],
		);
		// The groups are §4's, word for word, in its order.
		const groupRows = groups.map((r) => r[i]);
		for (const group of GROUP_ORDER) {
			expect(groupRows).toContain(S.groups[group].heading);
			expect(groupRows).toContain(S.groups[group].note);
		}
		// Each kind's name and line are §9's "name · line"; its facts are §16's.
		const choices = [...picker.values()].map((r) => norm(r[i]));
		for (const kind of SAVINGS_KINDS) {
			const k: en.KindWords = S.kinds[kind];
			expect(choices, kind).toContain(norm(`${k.name} · ${k.line}`));
			for (const name of FACTS) {
				const value = k[name];
				if (value === undefined) {
					expect(page.has(`${kind}: ${name}`), `${kind}: ${name}`).toBe(false);
					continue;
				}
				if (typeof value === "string")
					expect(norm(value), `${kind}: ${name}`).toBe(
						row(`${kind}: ${name}`)[i],
					);
				else {
					expect(norm(value.text)).toBe(row(`${kind}: ${name}`)[i]);
					expect(norm(value.link)).toBe(row(`${kind}: ${name} (link)`)[i]);
				}
			}
		}
		// The More menu's section and the footer's line are §1's.
		expect(site.NAV.guidesSavings).toBe(
			copyRow(menu, "More: new guides section")[i],
		);
		expect(
			copyRow(menu, "Footer line")[i].replace("{guide links}", S.title),
		).toBe(
			site.FOOTER.savings([S.title])
				.map((part) => String(part))
				.join(""),
		);
		expect(site.NAV.lines[GUIDE]).toBe(row("Drawer line")[i]);
		expect(words.GUIDE_TEXT.malayOnly("{title}")).toBe(
			row("Source with only a Malay page")[i],
		);
		// The page's description and card name.
		const twin =
			lang === "en"
				? entry(GUIDE)
				: (malayTwins().find((e) => e.id === `ms-${GUIDE}`) as PageEntry);
		expect(twin.description).toBe(row("Description (meta)")[i]);
		expect(twin.og.title).toBe(S.title);
		// Every source's title, as the Sources section names it.
		const titles = sources.map((r) => r[i]);
		expect(titles).toEqual(SAVINGS_GUIDE_SOURCES.map((s) => s.title[lang]));
	});

	it("has a row in §16 for every fact, and no row the page doesn't use", () => {
		const used = new Set([
			"Title",
			"Intro 1",
			"Intro 2",
			"Jump links heading",
			"Emergency cash (draft wording; figures from BNM)",
			"Card name (share card, draft)",
			"Description (meta)",
			"Drawer line",
			"Source with only a Malay page",
			"Where",
			...Object.keys(SAVINGS.labels).map((key) => `Label: ${key}`),
			...SAVINGS_KINDS.flatMap((kind) =>
				FACTS.flatMap((name) => {
					const value = (SAVINGS.kinds[kind] as en.KindWords)[name];
					if (value === undefined) return [];
					return typeof value === "string"
						? [`${kind}: ${name}`]
						: [`${kind}: ${name}`, `${kind}: ${name} (link)`];
				}),
			),
		]);
		expect([...page.keys()].filter((name) => !used.has(name))).toEqual([]);
	});

	it.each([
		["en", en, siteEn],
		["ms", ms, siteMs],
	] as const)("names the page alike everywhere, in %s", (lang, words, site) => {
		// The h1, the header's and drawer's link, the Article's headline and the share card.
		expect(
			new Set([
				words.SAVINGS.title,
				site.NAV[GUIDE],
				guideHeadline(GUIDE, lang),
				ogTitle(GUIDE, lang),
			]),
		).toEqual(new Set([words.SAVINGS.title]));
	});
});

describe("the sources (#308)", () => {
	it("are the guide's, each with a real check-again-by day after the day it was checked", () => {
		expect(GUIDE_SOURCES[GUIDE]).toBe(SAVINGS_GUIDE_SOURCES);
		expect(new Set(SAVINGS_GUIDE_SOURCES).size).toBe(
			SAVINGS_GUIDE_SOURCES.length,
		);
		for (const source of SAVINGS_GUIDE_SOURCES) {
			expect(isRealDay(source.checkAgainBy), source.title.en).toBe(true);
			expect(source.checkAgainBy > source.checkedOn, source.title.en).toBe(
				true,
			);
			expect(isRealDay(source.checkedOn), source.title.en).toBe(true);
		}
	});

	it("back every kind, and every link a kind gives is one of its own sources", () => {
		// The survey first: the page's only figure.
		expect(SAVINGS_GUIDE_SOURCES[0]).toBe(BNM_FCI_SURVEY);
		expect(EMERGENCY_CASH.source).toBe(BNM_FCI_SURVEY);
		const used = new Set([
			BNM_FCI_SURVEY,
			...SAVINGS_KINDS.flatMap((kind) => KIND_SOURCES[kind].sources),
		]);
		expect([...used]).toEqual([...SAVINGS_GUIDE_SOURCES]);
		for (const kind of SAVINGS_KINDS) {
			const { sources, check, shariah, record } = KIND_SOURCES[kind];
			expect(sources.length, kind).toBeGreaterThan(0);
			for (const link of [check, shariah, record])
				if (link) expect(sources, kind).toContain(link);
			// A kind with a linked fact has its link's source, and only then.
			const words: en.KindWords = SAVINGS.kinds[kind];
			expect(typeof words.check === "object", kind).toBe(check !== undefined);
			expect(typeof words.shariah === "object", kind).toBe(
				shariah !== undefined,
			);
			expect(typeof words.record === "object", kind).toBe(record !== undefined);
		}
	});

	it("warn the build once a date has passed, naming the file to change", () => {
		const savings = (today: string) =>
			guideWarnings(today).filter((w) => w.startsWith(`guides: /${GUIDE}:`));
		const first = SAVINGS_GUIDE_SOURCES.map((s) => s.checkAgainBy).sort()[0];
		expect(savings(first)).toEqual([]);
		expect(savings("2027-02-01").length).toBeGreaterThan(0);
		expect(savings("2027-02-01")[0]).toContain(
			"then set a new date in src/guides/savings-sources.ts.",
		);
		expect(savings("2028-01-01")).toHaveLength(SAVINGS_GUIDE_SOURCES.length);
	});
});

describe("the Kinds of savings and investments page (#308)", () => {
	it("groups the fourteen kinds by access group, each with the same facts in the same order", async () => {
		const { container } = await visit(`/${GUIDE}`);
		expect(
			screen.getByRole("heading", { level: 1, name: SAVINGS.title }),
		).toHaveAttribute("id", "page-heading");
		expect(
			screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
		).toEqual([
			SAVINGS.contents,
			...GROUP_ORDER.map((group) => SAVINGS.groups[group].heading),
			siteEn.READING.sources,
		]);
		expect(
			screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
		).toEqual(
			GROUP_ORDER.flatMap((group) =>
				ACCESS_GROUPS[group].map((kind) => SAVINGS.kinds[kind].name),
			),
		);
		expect(SAVINGS_KINDS).toHaveLength(14);
		expect(GROUP_ORDER.flatMap((group) => ACCESS_GROUPS[group]).sort()).toEqual(
			[...SAVINGS_KINDS].sort(),
		);
		const main = container.querySelector("main") as HTMLElement;
		for (const line of SAVINGS.intro) expect(text(main)).toContain(line);
		for (const group of GROUP_ORDER) {
			const region = screen.getByRole("region", {
				name: SAVINGS.groups[group].heading,
			});
			expect(text(region)).toContain(SAVINGS.groups[group].note);
			// Each kind is a plain section under its group, headed by its name: not a named region,
			// so a screen reader's list of landmarks keeps to the groups (CR308-13).
			expect(
				[...region.querySelectorAll("[data-kind]")].map((k) =>
					k.getAttribute("data-kind"),
				),
			).toEqual([...ACCESS_GROUPS[group]]);
			for (const kind of ACCESS_GROUPS[group]) {
				const words: en.KindWords = SAVINGS.kinds[kind];
				const section = region.querySelector(
					`[data-kind="${kind}"]`,
				) as HTMLElement;
				expect(section.tagName).toBe("SECTION");
				expect(
					screen.queryByRole("region", { name: words.name }),
				).not.toBeInTheDocument();
				expect(
					within(section).getByRole("heading", { level: 3 }),
				).toHaveTextContent(words.name);
				expect(text(section.querySelector("p"))).toBe(words.line);
				const terms = [...section.querySelectorAll("dt")].map(
					(dt) => dt.textContent,
				);
				const values = [...section.querySelectorAll("dd")].map((dd) =>
					text(dd),
				);
				const shown = FACTS.filter((name) => words[name] !== undefined);
				expect(terms, kind).toEqual(shown.map((name) => SAVINGS.labels[name]));
				// A check line is followed by the line to How to check a firm or scheme, and EPF's
				// taking money out by the line to Your EPF accounts (#321).
				expect(values, kind).toEqual(
					shown.map((name) => {
						const line = factOnPage(
							words[name] as en.Fact,
							siteEn.CONTROLS.newTab,
						);
						if (name === "check")
							return `${line} ${SAVINGS.checkGuide} ${en.CHECK_FIRM.title}`;
						if (kind === "epf" && name === "takingOut")
							return `${line} ${SAVINGS.accountsGuide} ${siteEn.NAV["epf-accounts"]}`;
						return line;
					}),
				);
				// Its links: each to its source on the publisher's site, in a new tab.
				const { check, shariah, record } = KIND_SOURCES[kind];
				expect(
					within(section)
						.queryAllByRole("link")
						.map((a) => [a.getAttribute("href"), a.getAttribute("target")]),
				).toEqual([
					...[shariah, record, check]
						.filter((s) => s !== undefined)
						.map((s) => [s.href.en, "_blank"]),
					...(kind === "epf" ? [["/epf#your-epf-accounts", null]] : []),
					...(check ? [["/check-a-firm", null]] : []),
				]);
			}
		}
		// The survey's figure, under Available now only.
		const now = screen.getByRole("region", {
			name: SAVINGS.groups.now.heading,
		});
		const figure = now.querySelector('[data-fact="emergency-cash"]');
		expect(text(figure)).toBe(norm(SAVINGS.emergencyCash));
		expect(text(figure)).toContain("61%");
		expect(text(figure)).toContain("Bank Negara Malaysia");
		expect(text(figure)).not.toMatch(/\bFEN\b|Financial Education Network/);
		expect(
			container.querySelectorAll('[data-fact="emergency-cash"]'),
		).toHaveLength(1);
		// No calculator: nothing to fill in, no button, and no link into the app: its only links on
		// the site go to How to check a firm or scheme, one after each check line, and to Your EPF
		// accounts, after EPF's taking money out (#321).
		expect(
			main.querySelectorAll("input, textarea, select, [contenteditable]"),
		).toHaveLength(0);
		expect(within(main).queryAllByRole("button")).toEqual([]);
		const own = within(main)
			.queryAllByRole("link")
			.map((a) => a.getAttribute("href"))
			.filter((href) => href?.startsWith("/"));
		expect(own.length).toBeGreaterThan(0);
		expect(new Set(own)).toEqual(
			new Set(["/check-a-firm", "/epf#your-epf-accounts"]),
		);
		expect(await axe(container)).toHaveNoViolations();
	});

	it.each([
		["en", en, `/${GUIDE}`],
		["ms", ms, `/ms/${GUIDE}`],
	] as const)(
		'links each access group from "On this page", after the intro, in %s',
		async (_, words, path) => {
			const { container } = await visit(path);
			const S = words.SAVINGS;
			const nav = screen.getByRole("navigation", { name: S.contents });
			// After the intro, before the first group.
			const main = container.querySelector("main") as HTMLElement;
			const intro = within(main).getByText(S.intro[1]);
			const first = screen.getByRole("region", {
				name: S.groups[GROUP_ORDER[0]].heading,
			});
			expect(
				intro.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING,
			).toBeTruthy();
			expect(
				nav.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING,
			).toBeTruthy();
			const links = within(nav).getAllByRole("link");
			expect(links.map((a) => a.textContent)).toEqual(
				GROUP_ORDER.map((group) => S.groups[group].heading),
			);
			// Each link goes to its group's heading on this page, by an id the page has once.
			for (const [i, group] of GROUP_ORDER.entries()) {
				const region = screen.getByRole("region", {
					name: S.groups[group].heading,
				});
				const heading = within(region).getByRole("heading", { level: 2 });
				expect(heading.id).toMatch(/^group-/);
				expect(links[i]).toHaveAttribute("href", `#${heading.id}`);
				expect(links[i]).not.toHaveAttribute("target");
				expect(container.querySelectorAll(`[id="${heading.id}"]`)).toHaveLength(
					1,
				);
			}
		},
	);

	it('follows "On this page" within the page: no route change, the same title, the h1 not focused', async () => {
		const { router } = await visit(`/${GUIDE}`);
		const title = document.title;
		const nav = screen.getByRole("navigation", { name: SAVINGS.contents });
		const link = within(nav).getByRole("link", {
			name: SAVINGS.groups.locked.heading,
		});
		const user = userEvent.setup();
		await user.click(link);
		expect(window.location.hash).toBe("#group-locked");
		expect(router.state.location.pathname).toBe(`/${GUIDE}`);
		expect(router.state.status).toBe("idle");
		expect(document.title).toBe(title);
		expect(
			screen.getByRole("heading", { level: 1, name: SAVINGS.title }),
		).not.toHaveFocus();
		window.location.hash = "";
	});

	it("lists every source, linked in a new tab with the day it was checked", async () => {
		await visit(`/${GUIDE}`);
		const region = screen.getByRole("region", { name: siteEn.READING.sources });
		const lines = within(region)
			.getAllByRole("paragraph")
			.map((p) => norm(p.textContent ?? ""));
		expect(lines).toHaveLength(SAVINGS_GUIDE_SOURCES.length);
		expect(lines[0]).toBe(
			"Source: BNM, Financial Capability and Inclusion Demand Side Survey 2024 (opens in a new tab). Checked 12 December 2026.",
		);
		// Tabung Haji's and PTPTN's pages are in Malay only, and say so on the English page.
		expect(lines).toContain(
			`Source: TH, ${TH_SAVINGS.title.en} (in Malay) (opens in a new tab). Checked 13 December 2026.`,
		);
		expect(lines).toContain(
			"Source: TH, FAQ Seruan Istito'ah - Pelan Persediaan Haji, 21 September 2026 (in Malay) (opens in a new tab). Checked 13 December 2026.",
		);
		expect(lines).toContain(
			`Source: PTPTN, ${PTPTN.title.en} (in Malay) (opens in a new tab). Checked 12 December 2026.`,
		);
		expect(lines.filter((line) => line.includes("(in Malay)"))).toHaveLength(
			SAVINGS_GUIDE_SOURCES.filter((source) => "onlyIn" in source).length,
		);
		expect(SAVINGS_GUIDE_SOURCES.filter((s) => "onlyIn" in s)).toEqual([
			TH_SAVINGS,
			TH_ISTITOAH,
			PTPTN,
		]);
		// A page no one could open says when it was checked only once someone has (CR308-4): the
		// page gives no day for it, and its citation no lastReviewed. The owner opened KWSP's
		// account FAQ and TH's two pages on 13 December 2026, and KWSP's Dividend page on 20 December.
		expect(
			SAVINGS_GUIDE_SOURCES.filter((source) => "unopened" in source),
		).toEqual([]);
		expect(KWSP_DIVIDEND.checkedOn).toBe("2026-12-20");
		const openedByOwner: readonly SavingsSource[] = [
			TH_SAVINGS,
			TH_ISTITOAH,
			KWSP_ACCOUNTS,
		];
		for (const source of openedByOwner)
			expect(source.checkedOn, source.title.en).toBe("2026-12-13");
		for (const [i, source] of SAVINGS_GUIDE_SOURCES.entries())
			expect(
				lines[i].match(/Checked \d+ December 2026\.$/)?.[0],
				lines[i],
			).toBe(
				"unopened" in source
					? undefined
					: `Checked ${source === KWSP_DIVIDEND ? 20 : openedByOwner.includes(source) ? 13 : 12} December 2026.`,
			);
		const article = (
			entry(GUIDE).jsonLd as {
				"@graph": { citation?: { url: string; lastReviewed?: string }[] }[];
			}
		)["@graph"].find((node) => node.citation);
		expect(
			article?.citation?.map((c) => [c.url, c.lastReviewed ?? null]),
		).toEqual(
			SAVINGS_GUIDE_SOURCES.map((source) => [
				source.href.en,
				"unopened" in source ? null : source.checkedOn,
			]),
		);
		expect(
			within(region)
				.getAllByRole("link")
				.map((a) => [a.getAttribute("href"), a.getAttribute("target")]),
		).toEqual(SAVINGS_GUIDE_SOURCES.map((s) => [s.href.en, "_blank"]));
	});

	it("ends with the licence and the day the page was updated", async () => {
		await visit(`/${GUIDE}`);
		const licence = screen.getByRole("link", { name: /^CC BY 4\.0/ });
		expect(licence).toHaveAttribute("href", LICENSE);
		expect(screen.getByText("Page updated 13 December 2026.")).toBeVisible();
		expect(entry(GUIDE).dateModified).toBe("2026-12-13");
	});

	it("sets its title, and is marked in the header's More and the footer's own line", async () => {
		await visit(`/${GUIDE}`);
		expect(document.title).toBe("Kinds of savings and investments · Petawang");
		const banner = screen.getAllByRole("banner")[0];
		expect(
			within(banner).getByRole("button", { name: siteEn.NAV.more }),
		).toHaveAttribute("data-current", "true");
		const footer = screen.getByRole("navigation", { name: siteEn.FOOTER.nav });
		expect(text(footer)).toContain(
			"Savings and investments: Kinds of savings and investments",
		);
		expect(
			within(footer)
				.getAllByRole("link")
				.filter((a) => a.getAttribute("aria-current") === "page")
				.map((a) => [a.textContent, a.getAttribute("href")]),
		).toEqual([[SAVINGS.title, `/${GUIDE}`]]);
	});

	it("is reached from the footer's line on another page", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/ccris");
		const footer = screen.getByRole("navigation", { name: siteEn.FOOTER.nav });
		await user.click(within(footer).getByRole("link", { name: SAVINGS.title }));
		await screen.findByRole("heading", { level: 1, name: SAVINGS.title });
		expect(router.state.location.pathname).toBe(`/${GUIDE}`);
		expect(router.state.matches.at(-1)?.routeId).toBe(`/${GUIDE}`);
		expect(document.title).toBe(entry(GUIDE).title);
	});
});

describe("what the page never shows (#308, the owner's rules on #301)", () => {
	/** The page's whole text in a language, rendered: intros, notes, facts and its sources' titles. */
	async function pageText(lang: "en" | "ms") {
		const { container, unmount } = await visit(
			lang === "en" ? `/${GUIDE}` : `/ms/${GUIDE}`,
		);
		const main = text(container.querySelector("main"));
		unmount();
		return main;
	}
	/** The page's text with each block on its own line, so a block's first word starts a line. */
	async function pageLines(lang: "en" | "ms") {
		const { container, unmount } = await visit(
			lang === "en" ? `/${GUIDE}` : `/ms/${GUIDE}`,
		);
		const copy = container.querySelector("main")?.cloneNode(true) as Element;
		for (const block of copy.querySelectorAll("p, li, div, dt, dd, h1, h2, h3"))
			block.prepend("\n");
		unmount();
		return (copy.textContent ?? "")
			.replace(/\u2060/g, "")
			.replace(/[^\S\n]+/g, " ");
	}
	/** Every day the page shows, as it writes it: its sources' and its own. */
	const datesOn = (lang: "en" | "ms") => [
		...new Set(
			[
				...SAVINGS_GUIDE_SOURCES.flatMap((source) => [
					...("unopened" in source ? [] : [source.checkedOn]),
					...("dated" in source && source.dated ? [source.dated] : []),
				]),
				entry(GUIDE).dateModified as string,
			].map((day) => norm(formatDate(day, lang))),
		),
	];

	it.each(["en", "ms"] as const)(
		"no firm, no rate and no ranking, in %s",
		async (lang) => {
			const main = await pageText(lang);
			expect(main.length).toBeGreaterThan(5000);
			expect(namesAFirm(main)).toBe(false);
			expect(ratesIn(main)).toEqual([]);
			expect(main).not.toMatch(RANKS);
			// Every allowed percentage is the page's: PRS's rules and the survey's figure, no more.
			const { rest, used } = withoutAllowedPercent(main);
			expect(used.size).toBe(5);
			expect(rest).not.toMatch(/%/);
			// No figure but the allowed ones (QA308-1), and every one of them used, so none can linger.
			const figures = figuresIn(main, datesOn(lang));
			expect(figures.unknown).toEqual([]);
			expect([...figures.used].sort()).toEqual([...ALLOWED_FIGURES].sort());
			// No name but the public bodies', the schemes', the Acts' and the sources' own (QA308-4).
			// The link to How to check a firm or scheme is a title, its first word capitalised after a
			// check line's colon: its words are taken out, not allowed as names (CR321-10). So are the
			// words of the link to Your EPF accounts, after EPF's taking money out.
			const title = (lang === "en" ? en : ms).CHECK_FIRM.title;
			const accounts = (lang === "en" ? siteEn : siteMs).NAV["epf-accounts"];
			const lines = (await pageLines(lang))
				.replaceAll(` ${title}`, "")
				.replaceAll(` ${accounts}`, "");
			expect([...capitalisedIn(lines)].sort()).toEqual(
				[...SAVINGS_PROPER_NAMES[lang]].sort(),
			);
		},
	);

	it.each(["en", "ms"] as const)(
		"never states the reader's own record, or tells them what to do, in %s",
		async (lang) => {
			const main = await pageText(lang);
			expect(recordState(main)).toEqual([]);
			// ASNB's own ruling says "harus" (permissible): that word, once, and only it, is taken out.
			const { rest, taken } = withoutAsnbHarus(main);
			expect(taken).toBe(1);
			expect(rest).not.toMatch(TELLS_THE_PERSON);
			// The check reads "harus" in either language, so the word is taken out on purpose.
			expect(main).toMatch(TELLS_THE_PERSON);
		},
	);

	it.each([
		["en", en],
		["ms", ms],
	] as const)(
		"labels nothing Shariah itself, and never ASNB, in %s",
		async (lang, words) => {
			const kinds = words.SAVINGS.kinds;
			// ASNB's status is ASNB's word, "harus", linked to ASNB's ruling (CR308-8).
			expect(fact(kinds.asnb.shariah)).toMatch(/\bharus\b/);
			expect(KIND_SOURCES.asnb.shariah?.publisher).toBe("ASNB");
			// The whole page, intros and notes and facts and sources (CR308-5): a label stands only in
			// the SC's own phrases for its list, and each of them is used.
			const main = await pageText(lang);
			expect(main).toContain(fact(kinds.asnb.shariah));
			const { labels, used } = shariahLabelsIn(main);
			expect(labels).toEqual([]);
			// English: the list's title (its link and its source), and the SC's two sentences. Malay: the
			// same in Malay, and the list's English title in the Sources.
			expect(used.size).toBe(lang === "en" ? 3 : 4);
		},
	);

	it.each([
		["en", en],
		["ms", ms],
	] as const)(
		"links How to check a firm or scheme after each register, the register's own link first (#321), in %s",
		async (lang, words) => {
			const prefix = lang === "en" ? "" : "/ms";
			const { container } = await visit(`${prefix}/${GUIDE}`);
			const checked = SAVINGS_KINDS.filter((kind) => KIND_SOURCES[kind].check);
			expect(checked).toHaveLength(6);
			for (const kind of checked) {
				const section = container.querySelector(
					`[data-kind="${kind}"]`,
				) as HTMLElement;
				const row = within(section)
					.getByText(words.SAVINGS.labels.check)
					.closest("div") as HTMLElement;
				const links = within(row).getAllByRole("link");
				expect(
					links.map((a) => a.getAttribute("href")),
					kind,
				).toEqual([
					KIND_SOURCES[kind].check?.href[lang],
					`${prefix}/check-a-firm`,
				]);
				expect(links[1]).toHaveTextContent(words.CHECK_FIRM.title);
				expect(text(row)).toContain(
					norm(`${words.SAVINGS.checkGuide} ${words.CHECK_FIRM.title}`),
				);
			}
			// Only there and in the footer's Savings and investments line: no checker of Petawang's own.
			const hrefs = [...container.querySelectorAll("a")].map(
				(a) => a.getAttribute("href") ?? "",
			);
			expect(hrefs.filter((href) => /check-a-firm/.test(href))).toHaveLength(
				checked.length + 1,
			);
			expect(text(container)).not.toMatch(
				/check a firm on Petawang|semak syarikat di Petawang/i,
			);
		},
	);

	it("catches what it looks for (positive controls)", () => {
		// Firms, in any case, but the ordinary words only as the name is written.
		expect(namesAFirm("Invest with StashAway")).toBe(true);
		expect(namesAFirm("a public mutual fund")).toBe(true);
		expect(namesAFirm("Maybank's savings account")).toBe(true);
		expect(namesAFirm("Buy on Luno")).toBe(true);
		expect(namesAFirm("PNB runs ASNB")).toBe(true);
		expect(namesAFirm("Principal Asset Management")).toBe(true);
		// Gold dealers, fund platforms and brokers (QA308-4, G3 and G4).
		expect(namesAFirm("in an account at Poh Kong")).toBe(true);
		expect(namesAFirm("bought through FSMOne")).toBe(true);
		expect(namesAFirm("on Fundsupermart")).toBe(true);
		expect(namesAFirm("with UOB Kay Hian")).toBe(true);
		expect(namesAFirm("the principal of a loan")).toBe(false);
		expect(namesAFirm("vice versa")).toBe(false);
		expect(namesAFirm("Tabung Haji and ASNB, regulated by the SC")).toBe(false);
		// Rates and dividend figures, in English and Malay.
		expect(ratesIn("ASB paid 5.75 sen a unit")).not.toEqual([]);
		expect(ratesIn("a 6.15% dividend")).not.toEqual([]);
		expect(ratesIn("dividen 6.15%")).not.toEqual([]);
		expect(ratesIn("agihan 5.50 sen seunit")).not.toEqual([]);
		expect(ratesIn("a dividend of RM 500.00")).not.toEqual([]);
		expect(ratesIn("a rate of 3.5 a year")).not.toEqual([]);
		expect(ratesIn("6 per cent")).not.toEqual([]);
		expect(ratesIn("6 peratus")).not.toEqual([]);
		// The allowed percentages only as their whole phrases, the year's too (QA308-4, R4).
		expect(ratesIn("with an 8% tax penalty")).toEqual([]);
		expect(ratesIn("with a 9% tax penalty")).not.toEqual([]);
		expect(ratesIn("62% of Malaysians reported")).not.toEqual([]);
		expect(ratesIn("(2025: 6.3%)")).not.toEqual([]);
		// Figures with no % and no keyword near them (QA308-1, R1b and R2b), in both languages.
		expect(figuresIn("ASB paid out RM 0.05 a unit for 2025.").unknown).toEqual([
			"RM 0.05",
		]);
		expect(figuresIn("ASB membayar RM 0.05 seunit bagi 2025.").unknown).toEqual(
			["RM 0.05"],
		);
		expect(
			figuresIn("For 2025 it was 6.15 for Simpanan Konvensional.").unknown,
		).toEqual(["6.15"]);
		expect(figuresIn("Akaun Emas, from 61").unknown).toEqual(["61"]);
		// A day is taken out only whole, and only a day the page shows.
		expect(
			figuresIn("Checked 12 December 2026.", ["12 December 2026"]),
		).toEqual({ unknown: [], used: new Set() });
		expect(
			figuresIn("Checked 13 December 2026.", ["12 December 2026"]).unknown,
		).toEqual(["13", "2026"]);
		// Names: a capitalised word the allow-list doesn't have is caught.
		expect(capitalisedIn("bought at Kedai Emas Sinar")).toEqual(
			new Set(["Kedai", "Emas", "Sinar"]),
		);
		// Rankings and labels.
		expect(RANKS.test("the best fund")).toBe(true);
		expect(RANKS.test("dana terbaik")).toBe(true);
		expect(RANKS.test("bestari")).toBe(false);
		// Every spelling of a label (QA308-2, S2 and S6).
		for (const label of [
			"ASB is Shariah-compliant",
			"shariah compliant",
			"Shariahcompliant",
			"ASB patuh Syariah",
			"Patuh Syariah",
			"Simpanan patuh Shariah",
			"dana halal",
			"lulus Syariah",
			"diluluskan Syariah",
			"disahkan Syariah",
			"mematuhi Syariah",
			"menepati Syariah",
			"compliant with Shariah",
			"Compliant With The Sharia",
		])
			expect(SHARIAH_LABEL.test(label), label).toBe(true);
		expect(SHARIAH_LABEL.test("Simpanan Shariah")).toBe(false);
		expect(SHARIAH_LABEL.test("conventional or Shariah-based")).toBe(false);
		expect(SHARIAH_LABEL.test("berasaskan Syariah")).toBe(false);
		// Only the SC's own phrases are let through: a label in an intro or on a kind is caught
		// (QA308-2, S3; QA308-3, S4), and so is one next to the SC's list.
		expect(
			shariahLabelsIn("All of them are Shariah-compliant.").labels,
		).toEqual(["Shariah-compliant"]);
		expect(
			shariahLabelsIn(
				"The SC's Shariah Advisory Council lists the Shariah-compliant securities on Bursa Malaysia: List of Shariah-Compliant Securities. Most funds are Shariah-compliant.",
			),
		).toEqual({
			labels: ["Shariah-compliant"],
			used: new Set([
				String(/\bList of Shariah-Compliant Securities\b/gu),
				String(
					/\blists the Shariah-compliant securities on Bursa Malaysia\b/gu,
				),
			]),
		});
		// The person-told check catches "harus", so ASNB's word must be taken out to pass; only the
		// word, so anything added to ASNB's sentence is still caught (CR308-5, M-c).
		expect(TELLS_THE_PERSON.test(fact(ms.SAVINGS.kinds.asnb.shariah))).toBe(
			true,
		);
		expect(
			withoutAsnbHarus(fact(ms.SAVINGS.kinds.asnb.shariah)).rest,
		).not.toMatch(TELLS_THE_PERSON);
		expect(
			withoutAsnbHarus(
				`${fact(SAVINGS.kinds.asnb.shariah)}, so you should buy them.`,
			).rest,
		).toMatch(TELLS_THE_PERSON);
		expect(withoutAsnbHarus("Anda harus membeli ASB.").taken).toBe(0);
		expect(recordState("your record shows arrears")).not.toEqual([]);
		expect(RECORD_STATE.length).toBeGreaterThan(5);
	});
});
