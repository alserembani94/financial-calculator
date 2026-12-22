// "How tax relief works" (#334): the guide page as a reader meets it, and its words against the
// copy (docs/research/tax-relief-copy.md §15), in both languages. Every figure is worked out from
// the year's rules (relief-example.test.ts holds them to the tax; ReliefsPage.example.test.tsx
// proves none is typed). The Malay page's own checks are in ReliefsPage.ms.test.tsx.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { LATEST_YEAR } from "#/breakdown";
import { getRouter } from "#/router";
import {
	GUIDE_SOURCES,
	guideHeadline,
	guideWarnings,
	isRealDay,
	PAGES,
	type PageEntry,
} from "#/seo/pages";
import { ogTitle } from "#/seo/titles";
import * as siteEn from "#/site/wording";
import * as siteMs from "#/site/wording.ms";
import {
	TAX_ACT,
	TAX_PUBLIC_RULING,
	TAX_REFUND_PAGE,
	TAX_RELIEFS_PAGE,
} from "#/tax/sources";
import * as taxEn from "#/tax/wording";
import * as taxMs from "#/tax/wording.ms";
import { guideMoney, reliefsGuideFigures } from "./relief-example";
import { asInCopy, taxCopyRow, taxCopyRows } from "./test/tax-copy";
import * as en from "./wording";
import * as ms from "./wording.ms";

/** The text a button shows, leaving out the hidden copies that hold its width. */
const shownText = (el: Element) => {
	const copy = el.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	return copy.textContent;
};

vi.mock("#/devtools", () => ({ default: () => null }));

const { RELIEFS } = en;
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

const guide = taxCopyRows('## 15. Guide page: "How tax relief works"');
const row = (id: string) => taxCopyRow(guide, id);

describe("the copy (#334, tax-relief-copy.md §15)", () => {
	it.each([
		["en", en, taxEn, 0],
		["ms", ms, taxMs, 1],
	] as const)(
		"is the copy word for word, in %s, with the year's figures in their places",
		(_lang, words, tax, i) => {
			const R = words.RELIEFS;
			const same = (built: string, id: string) =>
				expect(asInCopy(built), id).toBe(row(id)[i].replace("{year}", "2026"));
			expect(LATEST_YEAR).toBe(2026);
			same(R.title, "guide.title");
			same(R.ways.heading, "guide.ways.heading");
			same(R.ways.relief, "guide.ways.relief");
			same(R.ways.rebate, "guide.ways.rebate");
			same(R.ways.donation, "guide.ways.donation");
			same(R.example.heading, "guide.example.heading");
			same(R.example.base, "guide.example.base");
			same(R.example.relief, "guide.example.relief");
			same(R.example.donation, "guide.example.donation");
			same(R.example.rebate, "guide.example.rebate");
			same(R.example.edge, "guide.example.edge");
			// One year's tax, step by step (#371): every string and each step's sums, as the copy has them.
			const W = R.walk;
			same(W.heading, "guide.walk.heading");
			same(W.intro, "guide.walk.intro");
			same(W.back, "guide.walk.back");
			same(W.next, "guide.walk.next");
			same(W.again, "guide.walk.again");
			same(W.textVersion, "guide.walk.textVersion");
			same(W.note, "guide.walk.note");
			same(W.petawang, "guide.walk.petawang");
			const filled = (id: string, n: string, total: string, heading = "") =>
				row(id)
					[i].replace("{n}", n)
					.replace("{total}", total)
					.replace("{heading}", heading);
			expect(W.counter(3, 12)).toBe(filled("guide.walk.counter", "3", "12"));
			expect(W.announce(3, 12, "X")).toBe(
				filled("guide.walk.announce", "3", "12", "X"),
			);
			const sums = (lines: (typeof W.steps)[number]["sums"]) =>
				lines
					.map((l) => `${l.label}: ${l.value}${l.total ? " (total)" : ""}`)
					.join(" · ");
			expect(W.steps.map((s) => s.id)).toEqual([
				"income",
				"donations",
				"reliefs",
				"bands",
				"slice-1",
				"slice-2",
				"slice-3",
				"slice-4",
				"slice-5",
				"added",
				"rebates",
				"pcb",
			]);
			for (const step of W.steps) {
				same(step.heading, `guide.walk.${step.id}.heading`);
				same(step.sentence, `guide.walk.${step.id}.sentence`);
				same(sums(step.sums), `guide.walk.${step.id}.sums`);
				if (step.small) same(step.small, `guide.walk.${step.id}.small`);
				else expect(guide.has(`guide.walk.${step.id}.small`)).toBe(false);
			}
			// The drawing's labels (#372).
			for (const key of [
				"key",
				"income",
				"afterDonations",
				"chargeable",
				"donation",
				"reliefs",
				"zakat",
				"taxSoFar",
				"atRates",
				"year",
				"notYet",
				"pcb",
				"refund",
			] as const)
				same(W.drawing[key], `guide.walk.drawing.${key}`);
			const shared = (id: string) =>
				row(id)[i].replace("{pct}", "4.0%").replace("{income}", "RM78,000");
			expect(asInCopy(W.drawing.share("4.0%", "RM\u00a078,000"))).toBe(
				shared("guide.walk.drawing.share"),
			);
			expect(asInCopy(W.drawing.shareBefore("4.0%", "RM\u00a078,000"))).toBe(
				shared("guide.walk.drawing.shareBefore"),
			);
			// The old list is gone from the copy, as from the page.
			expect(
				[...guide.keys()].filter((id) => id.startsWith("guide.order")),
			).toEqual([]);
			same(R.pcb.heading, "guide.pcb.heading");
			same(R.pcb.counts, "guide.pcb.counts");
			same(R.pcb.tp1, "guide.pcb.tp1");
			same(R.pcb.same, "guide.pcb.same");
			same(R.when.heading, "guide.when.heading");
			same(R.when.filing, "guide.when.filing");
			same(R.when.dates, "guide.when.dates");
			same(R.when.finalTax, "guide.when.finalTax");
			same(R.receipts.heading, "guide.receipts.heading");
			same(R.receipts.text, "guide.receipts.text");
			same(R.petawang.heading, "guide.petawang.heading");
			// The Tax relief page's own line (§2), the one string both pages share.
			expect(row("guide.petawang.text")[i]).toBe("(as §2 `page.onlyWorking`)");
			expect(R.petawang.text).toBe(tax.PAGE.onlyWorking);
			expect(asInCopy(R.petawang.text)).toBe(
				taxCopyRow(
					taxCopyRows("## 2. Tax relief page: top"),
					"page.onlyWorking",
				)[i],
			);
			same(R.toTool, "guide.toTool");
			// The licence line is the guides' own (copy §14's).
			expect(row("guide.licence")[i]).toContain(
				words.GUIDE_TEXT.licence.join(""),
			);
			// Each source's publisher and title, as the copy's Sources line names them.
			const sources = row("guide.sources")[i];
			for (const source of GUIDE_SOURCES.reliefs)
				expect(sources).toContain(
					`${source.publisher}, ${source.title[_lang]}`,
				);
			expect(sources).toContain(
				i === 0
					? "Each checked 12 December 2026."
					: "Setiap satu disemak 12 Disember 2026.",
			);
			expect(sources).toContain(
				i === 0 ? "checked 13 December 2026." : "disemak 13 Disember 2026.",
			);
		},
	);

	it("says the year's figures, worked out, never typed: RM 59,000, RM 2,490, RM 110, RM 660 and RM 200 for 2026", () => {
		const f = reliefsGuideFigures(LATEST_YEAR);
		for (const words of [en, ms]) {
			const R = words.RELIEFS;
			expect(R.example.base).toContain(guideMoney(f.chargeable));
			expect(R.example.base).toContain(guideMoney(f.tax));
			expect(R.example.relief).toContain(guideMoney(f.lessByRelief));
			expect(R.example.donation).toContain(guideMoney(f.lessByDonation));
			expect(R.example.rebate).toContain(guideMoney(f.lessByZakat));
			for (const figure of [
				f.edge.from,
				f.edge.taxFrom,
				f.edge.to,
				f.edge.taxTo,
				f.edge.less,
			])
				expect(R.example.edge).toContain(guideMoney(figure));
		}
		expect(RELIEFS.example.base).toBe(
			"With 2026 rules, and counting only the reliefs PCB already counts, someone single earning RM 6,000 a month has chargeable income of RM 59,000 and tax of RM 2,490 for the year.",
		);
		expect(RELIEFS.example.edge).toBe(
			"Near RM 35,000 it's different. On chargeable income of RM 36,000 the tax is RM 660. RM 1,000 of relief brings it to RM 35,000, where the RM 400 rebate applies, so the tax falls to RM 200: RM 460 less.",
		);
	});

	it.each([
		["en", en, siteEn, 0],
		["ms", ms, siteMs, 1],
	] as const)(
		"names the page alike everywhere, in %s",
		(lang, words, site, i) => {
			// The h1, More's and the drawer's link, the Article's headline and the share card's title.
			expect(
				new Set([
					words.RELIEFS.title,
					site.NAV.reliefs,
					guideHeadline("reliefs", lang),
					ogTitle("reliefs", lang),
				]),
			).toEqual(new Set([words.RELIEFS.title]));
			const nav = taxCopyRows("## 1. Header, menus and footer");
			expect(site.NAV.reliefs).toBe(taxCopyRow(nav, "more.guide.reliefs")[i]);
			expect(site.NAV.lines.reliefs).toBe(
				taxCopyRow(nav, "drawer.line.reliefs")[i],
			);
			// The footer names it by its subject, last in the Deductions line (draft).
			expect(
				site.FOOTER.deductions(Object.values(site.FOOTER.links)).join(""),
			).toBe(taxCopyRow(nav, "footer.deductions")[i]);
			// Not the Tools card's name (decision 2).
			expect(site.NAV.reliefs).not.toBe(site.NAV["tax-relief"]);
		},
	);

	it("gives no advice and names no product, in either language", () => {
		for (const words of [en, ms]) {
			const all = JSON.stringify(words.RELIEFS);
			expect(all).not.toMatch(
				/\b(?:you should|we recommend|best|anda perlu|sebaiknya|sepatutnya)\b/i,
			);
			// Nothing from a Budget that isn't law.
			expect(all).not.toMatch(/2027|Belanjawan|Budget/);
		}
	});
});

describe("the sources' check-again-by dates (#334)", () => {
	it("are real days, by the time LHDN opens e-Filing for the 2026 return", () => {
		expect(GUIDE_SOURCES.reliefs).toEqual([
			TAX_ACT,
			TAX_PUBLIC_RULING,
			TAX_RELIEFS_PAGE,
			TAX_REFUND_PAGE,
		]);
		for (const source of GUIDE_SOURCES.reliefs) {
			expect(source.checkAgainBy).toBe("2027-03-31");
			expect(isRealDay(source.checkAgainBy ?? ""), source.title.en).toBe(true);
		}
		// The refund page (#372) was checked a day after the others.
		expect(GUIDE_SOURCES.reliefs.map((s) => s.checkedOn)).toEqual([
			"2026-12-12",
			"2026-12-12",
			"2026-12-12",
			"2026-12-13",
		]);
	});

	it("warn only once their date has passed, naming the guide, the source and its file", () => {
		const mine = (today: string) =>
			guideWarnings(today).filter((w) => w.includes("/reliefs:"));
		expect(mine("2026-12-12")).toEqual([]);
		expect(mine("2027-03-31")).toEqual([]);
		expect(mine("2027-04-01")).toEqual(
			[
				"Income Tax Act 1967, online version as at 1 January 2026",
				"Public Ruling No. 7/2025",
				"Tax reliefs page",
				"Tax refund page",
			].map(
				(title) =>
					`guides: /reliefs: the "check again by" date of its source "${title}", 2027-03-31, has passed. Check the page against the law as it stands, then set a new date in src/tax/sources.ts.`,
			),
		);
	});
});

describe("the How tax relief works page (#334)", () => {
	it("reads as copy §15, in headed sections, with no calculator", async () => {
		const { container } = await visit("/reliefs");
		expect(
			screen.getByRole("heading", { level: 1, name: RELIEFS.title }),
		).toHaveAttribute("id", "page-heading");
		expect(
			screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
		).toEqual([
			RELIEFS.ways.heading,
			RELIEFS.walk.heading,
			"The same RM 1,000, three ways",
			RELIEFS.pcb.heading,
			RELIEFS.when.heading,
			RELIEFS.receipts.heading,
			RELIEFS.petawang.heading,
			siteEn.READING.sources,
		]);
		const section = (name: string) =>
			text(screen.getByRole("region", { name }));
		const reads = (heading: string, ...lines: string[]) =>
			expect(section(heading)).toBe(norm([heading, ...lines].join(" ")));
		reads(
			RELIEFS.ways.heading,
			RELIEFS.ways.relief,
			RELIEFS.ways.rebate,
			RELIEFS.ways.donation,
		);
		expect(section(RELIEFS.example.heading)).toBe(
			norm(
				"The same RM 1,000, three ways With 2026 rules, and counting only the reliefs PCB already counts, someone single earning RM 6,000 a month has chargeable income of RM 59,000 and tax of RM 2,490 for the year. RM 1,000 more of tax relief lowers the tax by RM 110, because the rate on the top part of their chargeable income is 11%. RM 1,000 to an approved body lowers it by the same RM 110. RM 1,000 of zakat lowers it by RM 1,000. Near RM 35,000 it's different. On chargeable income of RM 36,000 the tax is RM 660. RM 1,000 of relief brings it to RM 35,000, where the RM 400 rebate applies, so the tax falls to RM 200: RM 460 less.",
			),
		);
		// The walkthrough (#371) replaces the order list: step 1, its note, the text version and the
		// Tax relief line under it.
		const walk = screen.getByRole("region", { name: RELIEFS.walk.heading });
		const first = RELIEFS.walk.steps[0];
		expect(text(walk)).toContain(norm(RELIEFS.walk.intro));
		expect(
			within(walk).getAllByRole("heading", { level: 3, name: first.heading }),
		).toHaveLength(2);
		expect(text(walk)).toContain(norm(RELIEFS.walk.note));
		expect(text(walk)).toContain(norm(RELIEFS.walk.petawang));
		expect(text(walk)).toContain("Step 1 of 12");
		reads(
			RELIEFS.pcb.heading,
			RELIEFS.pcb.counts,
			RELIEFS.pcb.tp1,
			RELIEFS.pcb.same,
		);
		reads(
			RELIEFS.when.heading,
			RELIEFS.when.filing,
			RELIEFS.when.dates,
			RELIEFS.when.finalTax,
		);
		reads(RELIEFS.receipts.heading, RELIEFS.receipts.text);
		reads(RELIEFS.petawang.heading, taxEn.PAGE.onlyWorking);
		const main = container.querySelector("main") as HTMLElement;
		// The facts the spec names: 30 April hedged, PCB as final tax, 7 years under s.82A(1).
		expect(text(main)).toContain(
			"the return is usually due by 30 April, as LHDN announces each year",
		);
		expect(text(main)).toContain("PCB is then your final tax");
		expect(text(main)).toContain("for 7 years");
		expect(text(main)).toContain("s.82A(1)");
		// No calculator: nothing to fill in. The only buttons are the walkthrough's Back, Next and size button.
		expect(
			main.querySelectorAll("input, textarea, select, [contenteditable]"),
		).toHaveLength(0);
		expect(within(main).queryAllByRole("button").map(shownText)).toEqual([
			RELIEFS.walk.back,
			RELIEFS.walk.next,
			RELIEFS.walk.size.zoomed,
		]);
		// No advice: the brand's words to avoid.
		expect(text(main)).not.toMatch(/\b(?:you should|we recommend|best)\b/i);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("links to Tax relief, with a fixed id, and goes there in the app", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/reliefs");
		const link = screen.getByRole("link", { name: RELIEFS.toTool });
		expect(link).toHaveAttribute("href", "/tax-relief");
		expect(link).toHaveAttribute("id", "reliefs-to-tax-relief");
		await user.click(link);
		await screen.findByRole("heading", { level: 1, name: "Tax relief" });
		expect(router.state.location.pathname).toBe("/tax-relief");
	});

	it("lists LHDN's four sources, each linked in a new tab with the day it was checked", async () => {
		await visit("/reliefs");
		const sources = screen.getByRole("region", {
			name: siteEn.READING.sources,
		});
		expect(
			within(sources)
				.getAllByRole("paragraph")
				.map((p) => norm(p.textContent ?? "")),
		).toEqual([
			"Source: LHDN, Income Tax Act 1967, online version as at 1 January 2026 (opens in a new tab). Checked 12 December 2026.",
			"Source: LHDN, Public Ruling No. 7/2025 (opens in a new tab). Checked 12 December 2026.",
			"Source: LHDN, Tax reliefs page (opens in a new tab). Checked 12 December 2026.",
			"Source: LHDN, Tax refund page (opens in a new tab). Checked 13 December 2026.",
		]);
		expect(
			within(sources)
				.getAllByRole("link")
				.map((a) => [a.getAttribute("href"), a.getAttribute("target")]),
		).toEqual(
			[TAX_ACT, TAX_PUBLIC_RULING, TAX_RELIEFS_PAGE, TAX_REFUND_PAGE].map(
				(s) => [s.href.en, "_blank"],
			),
		);
		for (const source of GUIDE_SOURCES.reliefs)
			expect(source.href.en).toMatch(/^https:\/\/www\.hasil\.gov\.my\//);
	});

	it("ends with the licence and the day the page was updated", async () => {
		await visit("/reliefs");
		const licence = screen.getByRole("link", { name: /^CC BY 4\.0/ });
		expect(text(licence.closest("p"))).toBe(
			"This text is shared under CC BY 4.0 (opens in a new tab).",
		);
		expect(screen.getByText("Page updated 13 December 2026.")).toBeVisible();
		expect(entry("reliefs").dateModified).toBe("2026-12-13");
	});

	it("sets its title, and is marked in the header's More and the footer's Guides", async () => {
		await visit("/reliefs");
		expect(document.title).toBe("How tax relief works · Petawang");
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
				.map((a) => [a.getAttribute("href"), a.getAttribute("aria-current")]),
		).toEqual([
			["/epf", null],
			["/socso", null],
			["/eis", null],
			["/pcb", null],
			["/reliefs", "page"],
			["/ccris", null],
			["/interest", null],
			["/savings-and-investments", null],
			["/check-a-firm", null],
			["/epf#your-epf-accounts", null],
		]);
	});

	it("is reached from the footer's Deductions line on the PCB page", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/pcb");
		const footer = screen.getByRole("navigation", {
			name: siteEn.FOOTER.nav,
		});
		await user.click(within(footer).getByRole("link", { name: "tax relief" }));
		await screen.findByRole("heading", { level: 1, name: RELIEFS.title });
		expect(router.state.location.pathname).toBe("/reliefs");
		expect(document.title).toBe(entry("reliefs").title);
	});
});
