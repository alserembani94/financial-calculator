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
import * as siteEn from "#/site/wording";
import * as siteMs from "#/site/wording.ms";
import {
	ACCESS_GROUPS,
	GROUP_ORDER,
	KIND_SOURCES,
	SAVINGS_GUIDE_SOURCES,
	SAVINGS_KINDS,
} from "./savings-kinds";
import { BNM_FCI_SURVEY, EMERGENCY_CASH, TH_SAVINGS } from "./savings-sources";
import { copyRow, copyRows, copySection } from "./test/copy";
import { RECORD_STATE, recordState, TELLS_THE_PERSON } from "./test/names";
import {
	namesAFirm,
	RANKS,
	ratesIn,
	SHARIAH_LABEL,
	withoutAllowedPercent,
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
			for (const kind of ACCESS_GROUPS[group]) {
				const words: en.KindWords = SAVINGS.kinds[kind];
				const section = within(region).getByRole("region", {
					name: words.name,
				});
				expect(section).toHaveAttribute("data-kind", kind);
				expect(text(section.querySelector("p"))).toBe(words.line);
				const terms = [...section.querySelectorAll("dt")].map(
					(dt) => dt.textContent,
				);
				const values = [...section.querySelectorAll("dd")].map((dd) =>
					text(dd),
				);
				const shown = FACTS.filter((name) => words[name] !== undefined);
				expect(terms, kind).toEqual(shown.map((name) => SAVINGS.labels[name]));
				expect(values, kind).toEqual(
					shown.map((name) =>
						factOnPage(words[name] as en.Fact, siteEn.CONTROLS.newTab),
					),
				);
				// Its links: each to its source on the publisher's site, in a new tab.
				const { check, shariah, record } = KIND_SOURCES[kind];
				expect(
					within(section)
						.queryAllByRole("link")
						.map((a) => [a.getAttribute("href"), a.getAttribute("target")]),
				).toEqual(
					[shariah, record, check]
						.filter((s) => s !== undefined)
						.map((s) => [s.href.en, "_blank"]),
				);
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
		// No calculator: nothing to fill in, no button, and no link into the app.
		expect(
			main.querySelectorAll("input, textarea, select, [contenteditable]"),
		).toHaveLength(0);
		expect(within(main).queryAllByRole("button")).toEqual([]);
		expect(
			within(main)
				.queryAllByRole("link")
				.filter((a) => a.getAttribute("href")?.startsWith("/")),
		).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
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
		// Tabung Haji's page is in Malay only, and says so on the English page.
		expect(lines).toContain(
			`Source: TH, ${TH_SAVINGS.title.en} (in Malay) (opens in a new tab). Checked 12 December 2026.`,
		);
		expect(lines.filter((line) => line.includes("(in Malay)"))).toHaveLength(1);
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
		expect(screen.getByText("Page updated 12 December 2026.")).toBeVisible();
		expect(entry(GUIDE).dateModified).toBe("2026-12-12");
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
		expect(document.title).toBe(entry(GUIDE).title);
	});
});

describe("what the page never shows (#308, the owner's rules on #301)", () => {
	/** The page's text in a language, rendered, with its sources' titles. */
	async function pageText(lang: "en" | "ms") {
		const { container, unmount } = await visit(
			lang === "en" ? `/${GUIDE}` : `/ms/${GUIDE}`,
		);
		const main = text(container.querySelector("main"));
		unmount();
		return main;
	}
	const ASNB_RULING = {
		en: SAVINGS.kinds.asnb.shariah,
		ms: ms.SAVINGS.kinds.asnb.shariah,
	};

	it.each([
		"en",
		"ms",
	] as const)("no firm, no rate and no ranking, in %s", async (lang) => {
		const main = await pageText(lang);
		expect(main.length).toBeGreaterThan(5000);
		expect(namesAFirm(main)).toBe(false);
		expect(ratesIn(main)).toEqual([]);
		expect(main).not.toMatch(RANKS);
		// Every allowed percentage is the page's: PRS's rules and the survey's figure, no more.
		const { rest, used } = withoutAllowedPercent(main);
		expect(used.size).toBe(5);
		expect(rest).not.toMatch(/%/);
	});

	it.each([
		"en",
		"ms",
	] as const)("never states the reader's own record, or tells them what to do, in %s", async (lang) => {
		const main = await pageText(lang);
		expect(recordState(main)).toEqual([]);
		// ASNB's own ruling says "harus" (permissible): its sentence, and only it, is ASNB's word.
		const ruling = norm(ASNB_RULING[lang] as string);
		expect(main).toContain(ruling);
		expect(main.replace(ruling, "")).not.toMatch(TELLS_THE_PERSON);
		// The check reads "harus" in either language, so the ruling is taken out on purpose.
		expect(main).toMatch(TELLS_THE_PERSON);
	});

	it.each([
		["en", en],
		["ms", ms],
	] as const)("labels nothing Shariah itself, and never ASNB, in %s", async (lang, words) => {
		const kinds = words.SAVINGS.kinds;
		// ASNB's status is ASNB's word, "harus", with ASNB's page as the source.
		expect(norm(String(kinds.asnb.shariah))).toMatch(/\bharus\b/);
		expect(SHARIAH_LABEL.test(fact(kinds.asnb.shariah as en.Fact))).toBe(false);
		expect(KIND_SOURCES.asnb.sources.map((s) => s.publisher)).toContain("ASNB");
		// The SC's list is the only place "Shariah-compliant" appears, and it's linked.
		for (const kind of SAVINGS_KINDS) {
			const all = FACTS.map((name) => (kinds[kind] as en.KindWords)[name])
				.filter((v) => v !== undefined)
				.map((v) => fact(v as en.Fact));
			const labelled = all.filter((v) => SHARIAH_LABEL.test(v));
			if (labelled.length > 0) {
				expect(["unittrust", "shares"], kind).toContain(kind);
				expect(KIND_SOURCES[kind].shariah?.publisher).toBe("SC");
			}
		}
		const main = await pageText(lang);
		const asnb = norm(String(kinds.asnb.shariah));
		expect(main).toContain(asnb);
	});

	it("links nowhere on Petawang but its own page, and never to a firm checker of its own", async () => {
		const { container } = await visit(`/${GUIDE}`);
		const hrefs = [...container.querySelectorAll("a")].map(
			(a) => a.getAttribute("href") ?? "",
		);
		expect(hrefs.filter((href) => /check-a-firm/.test(href))).toEqual([]);
		expect(text(container)).not.toMatch(/check a firm on Petawang/i);
	});

	it("catches what it looks for (positive controls)", () => {
		// Firms, in any case, but the ordinary words only as the name is written.
		expect(namesAFirm("Invest with StashAway")).toBe(true);
		expect(namesAFirm("a public mutual fund")).toBe(true);
		expect(namesAFirm("Maybank's savings account")).toBe(true);
		expect(namesAFirm("Buy on Luno")).toBe(true);
		expect(namesAFirm("PNB runs ASNB")).toBe(true);
		expect(namesAFirm("Principal Asset Management")).toBe(true);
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
		// The allowed percentages only as their whole phrases.
		expect(ratesIn("with an 8% tax penalty")).toEqual([]);
		expect(ratesIn("with a 9% tax penalty")).not.toEqual([]);
		expect(ratesIn("62% of Malaysians reported")).not.toEqual([]);
		// Rankings and labels.
		expect(RANKS.test("the best fund")).toBe(true);
		expect(RANKS.test("dana terbaik")).toBe(true);
		expect(RANKS.test("bestari")).toBe(false);
		expect(SHARIAH_LABEL.test("ASB is Shariah-compliant")).toBe(true);
		expect(SHARIAH_LABEL.test("ASB patuh Syariah")).toBe(true);
		// The person-told check catches "harus", so ASNB's sentence must be taken out to pass.
		expect(TELLS_THE_PERSON.test(String(ms.SAVINGS.kinds.asnb.shariah))).toBe(
			true,
		);
		expect(recordState("your record shows arrears")).not.toEqual([]);
		expect(RECORD_STATE.length).toBeGreaterThan(5);
	});
});
