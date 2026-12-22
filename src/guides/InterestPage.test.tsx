// "How loan interest works" (#225): the guide page as a reader meets it, and its words against the
// approved copy (docs/research/commitments-copy.md §15), in both languages. The worked example's
// figures are the Commitments form's own (InterestPage.example.test.tsx proves none is typed). The
// Malay page's own checks are in InterestPage.ms.test.tsx.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
	FLAT_EXAMPLE,
	flatExample,
	flatInstalment,
	flatInterest,
	flatToBalanceRate,
} from "#/commitments";
import {
	HP_CONSUMER_GUIDE,
	PERSONAL_FINANCING_PD,
} from "#/commitments/sources";
import { formatBasisPoints, formatRinggit } from "#/design-system";
import { getRouter } from "#/router";
import {
	GUIDE_SOURCES,
	guideHeadline,
	guideWarnings,
	isRealDay,
	malayTwins,
	PAGES,
	type PageEntry,
} from "#/seo/pages";
import { ogTitle } from "#/seo/titles";
import { formatDate } from "#/site/language";
import * as siteEn from "#/site/wording";
import * as siteMs from "#/site/wording.ms";
import { copyRow, copyRows } from "./test/copy";
import { NAMED_BUREAUS_AND_LENDERS, stringsIn } from "./test/names";
import * as en from "./wording";
import * as ms from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

const { INTEREST } = en;
const entry = (id: string) => PAGES.find((p) => p.id === id) as PageEntry;
const norm = (value: string) => value.replace(/\s+/g, " ").trim();
/** A node's text as it reads, each block apart from the next. */
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, h1, h2, h3"))
		block.append(" ");
	return norm(copy.textContent ?? "");
};

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

describe("the copy (#225, copy §15)", () => {
	const page = copyRows('## 15. Guide page: "How loan interest works"');
	const row = (name: string) => copyRow(page, name);

	it.each([
		["en", en, 0],
		["ms", ms, 1],
	] as const)("is the approved copy word for word, in %s", (lang, words, i) => {
		const { INTEREST: I, GUIDE_TEXT: G } = words;
		expect(I.title).toBe(row("Title")[i]);
		expect(I.twoWays.heading).toBe(row("Two ways (heading)")[i]);
		expect(I.twoWays.onBalance).toBe(row("On the balance")[i]);
		expect(I.twoWays.flat).toBe(row("Flat rate")[i]);
		expect(I.example.heading).toBe(row("Example (heading)")[i]);
		// Built from the form's figures, and still the copy's sentence: the copy writes money with a
		// plain space where `formatRinggit` puts a no-break one.
		expect(I.example.text.replace(/\u00a0/g, " ")).toBe(row("Example")[i]);
		expect(I.changed.heading).toBe(row("What changed (heading)")[i]);
		expect(I.changed.car).toBe(row("Car loans")[i]);
		expect(I.changed.personal).toBe(row("Personal loans")[i]);
		expect(I.early.heading).toBe(row("Paying off early (heading)")[i]);
		expect(I.early.text).toBe(row("Paying off early")[i]);
		expect(I.yours.heading).toBe(
			row("Where to find yours (heading, draft #225)")[i],
		);
		expect(I.yours.text).toBe(row("Where to find yours")[i]);
		expect(I.toCommitments).toBe(row("Link to Commitments (draft #225)")[i]);
		// The guides share §14's licence line.
		expect(row("Licence line")[i]).toBe("(as §14)");
		expect(G.licence.join("")).toBe(
			copyRow(
				copyRows('## 14. Guide page: "What is CCRIS?"'),
				"Licence line (draft #224)",
			)[i],
		);
		// Each source's title, and the policy document's date, as the copy gives them.
		for (const source of GUIDE_SOURCES.interest)
			expect(row("Sources")[i]).toContain(source.title[lang]);
		expect(row("Sources")[i]).toContain(
			formatDate(PERSONAL_FINANCING_PD.dated, lang),
		);
		expect(row("Sources")[i]).toContain(
			formatDate(HP_CONSUMER_GUIDE.checkedOn, lang),
		);
	});

	it.each([
		["en", en, siteEn, 0],
		["ms", ms, siteMs, 1],
	] as const)(
		"names the page alike everywhere, in %s",
		(lang, words, site, i) => {
			// The h1, the header's and drawer's link, the Article's headline and the share card's title.
			expect(
				new Set([
					words.INTEREST.title,
					site.NAV.interest,
					guideHeadline("interest", lang),
					ogTitle("interest", lang),
				]),
			).toEqual(new Set([words.INTEREST.title]));
			// The drawer's and More's line is copy §1's.
			const nav = copyRows("## 1. Header, drawer and footer");
			// §1 has a "Guide page" row for each guide: this one's is the last.
			expect(site.NAV.interest).toBe(copyRow(nav, "Guide page")[i]);
			expect(site.NAV.lines.interest).toBe(
				copyRow(nav, "Drawer line, How loan interest works")[i],
			);
		},
	);

	it("gives the page the drafted short description and card name, in both languages", () => {
		const en = entry("interest");
		const ms = malayTwins().find((e) => e.id === "ms-interest") as PageEntry;
		const built = row("Description (meta, as built, draft #225)");
		expect(en.description).toBe(built[0]);
		expect(ms.description).toBe(built[1]);
		// The copy's own description runs past the limit; the drafts don't.
		expect(row("Description (meta)")[0].length).toBeGreaterThan(155);
		for (const e of [en, ms])
			expect(e.description.length).toBeLessThanOrEqual(155);
		const card = row("Share card name (draft #225)");
		expect(en.og.name).toBe(card[0]);
		expect(ms.og.name).toBe(card[1]);
		expect(en.og.alt).toBe(
			"Petawang: How loan interest works. On the balance or flat rate.",
		);
		expect(ms.og.alt).toBe(
			"Petawang: cara faedah pinjaman dikira. Atas baki atau kadar rata.",
		);
	});

	it("names no credit bureau and no lender, in either language", () => {
		for (const [lang, words] of [
			["en", en],
			["ms", ms],
		] as const) {
			const strings = [
				...stringsIn(words.INTEREST),
				...GUIDE_SOURCES.interest.map((s) => s.title[lang]),
			];
			expect(strings.length).toBeGreaterThan(12);
			expect(strings.filter((s) => NAMED_BUREAUS_AND_LENDERS.test(s))).toEqual(
				[],
			);
		}
	});
});

describe("the worked example: the form's own figures (#225)", () => {
	it("is RM 50,000 over 7 years at 3% flat: RM 10,500.00, RM 720.24 a month, about 5.57%", () => {
		const example = flatExample();
		expect(example).toMatchObject({
			principal: 5_000_000,
			years: 7,
			flatRate: 300,
			interest: 1_050_000,
			instalment: 72_024,
			onBalance: 557,
		});
		// The same functions the Commitments form calls for its own lines.
		const months = FLAT_EXAMPLE.years * 12;
		expect(example.instalment).toBe(
			flatInstalment(FLAT_EXAMPLE.principal, FLAT_EXAMPLE.flatRate, months),
		);
		expect(example.interest).toBe(
			flatInterest(FLAT_EXAMPLE.principal, FLAT_EXAMPLE.flatRate, months),
		);
		expect(example.onBalance).toBe(
			flatToBalanceRate(FLAT_EXAMPLE.flatRate, months),
		);
		for (const words of [en, ms]) {
			expect(words.INTEREST.example.text).toContain(
				formatRinggit(example.instalment),
			);
			expect(words.INTEREST.example.text).toContain(
				formatBasisPoints(example.onBalance),
			);
		}
	});
});

describe("the sources' check-again-by dates (#225)", () => {
	it("are real days, on the sources whose rule changes on a coming date", () => {
		expect(HP_CONSUMER_GUIDE.checkAgainBy).toBe("2027-03-31");
		expect(PERSONAL_FINANCING_PD.checkAgainBy).toBe("2027-01-01");
		for (const source of Object.values(GUIDE_SOURCES).flat())
			if (source.checkAgainBy !== undefined)
				expect(isRealDay(source.checkAgainBy), source.title.en).toBe(true);
	});

	it("warn only once a date has passed, naming the guide and the source", () => {
		expect(guideWarnings("2026-12-11")).toEqual([]);
		expect(guideWarnings("2027-01-01")).toEqual([]);
		expect(guideWarnings("2027-01-02")).toEqual([
			'guides: /interest: the "check again by" date of its source "Personal Financing policy document", 2027-01-01, has passed. Check the page against the law as it stands, then set a new date in src/commitments/sources.ts.',
		]);
		// Both of this guide's, How tax relief works' four (#334, #372), Kinds of savings and
		// investments' sixteen (#308), How to check a firm or scheme's ten and Your EPF accounts' five
		// (#321), due by 31 March 2027.
		const due = (today: string, guide: string) =>
			guideWarnings(today).filter((w) => w.startsWith(`guides: /${guide}:`));
		expect(guideWarnings("2027-04-01")).toHaveLength(37);
		expect(due("2027-04-01", "check-a-firm")).toHaveLength(10);
		expect(due("2027-04-01", "epf#your-epf-accounts")).toHaveLength(5);
		expect(due("2027-04-01", "reliefs")).toHaveLength(4);
		expect(due("2027-04-01", "savings-and-investments")).toHaveLength(16);
		expect(due("2027-04-01", "interest")).toHaveLength(2);
		expect(due("2027-04-01", "interest")[0]).toContain(
			'"Consumer Guide on the Hire-Purchase (Amendment) Act 2026", 2027-03-31',
		);
	});
});

describe("the How loan interest works page (#225)", () => {
	it("reads as copy §15, in headed sections, with no calculator", async () => {
		const { container } = await visit("/interest");
		expect(
			screen.getByRole("heading", { level: 1, name: INTEREST.title }),
		).toHaveAttribute("id", "page-heading");
		expect(
			screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
		).toEqual([
			INTEREST.twoWays.heading,
			INTEREST.example.heading,
			INTEREST.changed.heading,
			INTEREST.early.heading,
			INTEREST.yours.heading,
			siteEn.READING.sources,
		]);
		const section = (name: string) =>
			text(screen.getByRole("region", { name }));
		expect(section(INTEREST.twoWays.heading)).toBe(
			norm(
				[
					INTEREST.twoWays.heading,
					INTEREST.twoWays.onBalance,
					INTEREST.twoWays.flat,
				].join(" "),
			),
		);
		expect(section(INTEREST.example.heading)).toBe(
			"The same loan, both ways RM 50,000.00 over 7 years at a 3.00% flat rate: RM 10,500.00 of interest and an instalment of RM 720.24. The same instalment on the balance is a yearly rate of about 5.57%.",
		);
		expect(section(INTEREST.changed.heading)).toBe(
			norm(
				[
					INTEREST.changed.heading,
					INTEREST.changed.car,
					INTEREST.changed.personal,
				].join(" "),
			),
		);
		expect(section(INTEREST.early.heading)).toBe(
			`${INTEREST.early.heading} ${INTEREST.early.text}`,
		);
		expect(section(INTEREST.yours.heading)).toBe(
			`${INTEREST.yours.heading} ${INTEREST.yours.text}`,
		);
		// No calculator: nothing to fill in.
		const main = container.querySelector("main") as HTMLElement;
		expect(
			main.querySelectorAll("input, textarea, select, [contenteditable]"),
		).toHaveLength(0);
		expect(within(main).queryAllByRole("button")).toEqual([]);
		expect(text(container)).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
		// No advice: the brand's words to avoid.
		expect(text(main)).not.toMatch(/\b(?:you should|we recommend|best)\b/i);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("links to Commitments, with a fixed id, and goes there in the app", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/interest");
		const link = screen.getByRole("link", { name: INTEREST.toCommitments });
		expect(link).toHaveAttribute("href", "/commitments");
		expect(link).toHaveAttribute("id", "interest-to-commitments");
		await user.click(link);
		await screen.findByRole("heading", { level: 1, name: "Your commitments" });
		expect(router.state.location.pathname).toBe("/commitments");
	});

	it("lists BNM's two sources, each linked in a new tab with the day it was checked", async () => {
		await visit("/interest");
		const sources = screen.getByRole("region", {
			name: siteEn.READING.sources,
		});
		expect(
			within(sources)
				.getAllByRole("paragraph")
				.map((p) => norm(p.textContent ?? "")),
		).toEqual([
			"Source: BNM, Consumer Guide on the Hire-Purchase (Amendment) Act 2026 (opens in a new tab). Checked 11 December 2026.",
			"Source: BNM, Personal Financing policy document, 30 September 2025 (opens in a new tab). Checked 11 December 2026.",
		]);
		expect(
			within(sources)
				.getAllByRole("link")
				.map((a) => [a.getAttribute("href"), a.getAttribute("target")]),
		).toEqual(
			[HP_CONSUMER_GUIDE, PERSONAL_FINANCING_PD].map((s) => [
				s.href.en,
				"_blank",
			]),
		);
		for (const source of GUIDE_SOURCES.interest)
			expect(source.href.en).toMatch(/^https:\/\/www\.bnm\.gov\.my\//);
	});

	it("ends with the licence and the day the page was updated", async () => {
		await visit("/interest");
		const licence = screen.getByRole("link", { name: /^CC BY 4\.0/ });
		expect(text(licence.closest("p"))).toBe(
			"This text is shared under CC BY 4.0 (opens in a new tab).",
		);
		expect(screen.getByText("Page updated 11 December 2026.")).toBeVisible();
		expect(entry("interest").dateModified).toBe("2026-12-11");
	});

	it("sets its title, and is marked in the header's More and the footer's Guides", async () => {
		await visit("/interest");
		expect(document.title).toBe("How loan interest works · Petawang");
		const banner = screen.getAllByRole("banner")[0];
		expect(
			within(banner).getByRole("button", { name: siteEn.NAV.more }),
		).toHaveAttribute("data-current", "true");
		const footer = screen.getByRole("navigation", {
			name: siteEn.FOOTER.nav,
		});
		expect(text(footer)).toBe(
			"Guides Deductions: EPF, SOCSO, EIS, PCB and tax relief. Loans and credit: What is CCRIS? · How loan interest works Savings and investments: Kinds of savings and investments · How to check a firm or scheme · Your EPF accounts",
		);
		expect(
			within(footer)
				.getAllByRole("link")
				.filter((a) => a.getAttribute("aria-current") === "page")
				.map((a) => a.textContent),
		).toEqual([siteEn.NAV.interest]);
	});

	it("is reached from the footer's Guides line on What is CCRIS?", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/ccris");
		const footer = screen.getByRole("navigation", {
			name: siteEn.FOOTER.nav,
		});
		await user.click(
			within(footer).getByRole("link", { name: siteEn.NAV.interest }),
		);
		await screen.findByRole("heading", { level: 1, name: INTEREST.title });
		expect(router.state.location.pathname).toBe("/interest");
		expect(document.title).toBe(entry("interest").title);
	});
});
