// "What is CCRIS?" (#224): the guide page as a reader meets it, and its words against the approved
// copy (docs/research/commitments-copy.md §14 and §7.1), in both languages. The Malay page's own
// checks are in CcrisPage.ms.test.tsx.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import {
	CCRIS_PARTICIPANTS,
	CCRIS_REPORT,
	ECCRIS_FAQ,
} from "#/commitments/sources";
import { getRouter } from "#/router";
import {
	GUIDE_SOURCES,
	guideHeadline,
	LICENSE,
	malayTwins,
	PAGES,
	type PageEntry,
} from "#/seo/pages";
import { ogTitle } from "#/seo/titles";
import { formatDate } from "#/site/language";
import * as siteEn from "#/site/wording";
import * as siteMs from "#/site/wording.ms";
import { NAMED_BUREAUS_AND_LENDERS } from "./test/names";
import * as en from "./wording";
import * as ms from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

const { CCRIS } = en;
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

const COPY = readFileSync(
	join(import.meta.dirname, "../../docs/research/commitments-copy.md"),
	"utf8",
);
/** A section of the copy file, up to the next heading. */
function copySection(heading: string): string {
	const from = COPY.indexOf(heading);
	expect(from, heading).toBeGreaterThanOrEqual(0);
	return COPY.slice(from, COPY.indexOf("\n#", from + 1));
}
/** A three-column table's rows by their first cell: [English, Malay]. */
function copyRows(heading: string): Map<string, [string, string]> {
	return new Map(
		[...copySection(heading).matchAll(/^\| (.+?) \| (.+?) \| (.+?) \|$/gm)]
			.filter(([, first]) => !/^-+$/.test(first) && first !== "Section")
			.map(([, first, english, malay]) => [first, [english, malay]]),
	);
}
/** A two-column table's rows, in order: [English, Malay]. */
function copyPairs(heading: string): [string, string][] {
	return [...copySection(heading).matchAll(/^\| ([^|]+?) \| ([^|]+?) \|$/gm)]
		.filter(([, first]) => !/^-+$/.test(first) && first !== "English")
		.map(([, english, malay]) => [english, malay]);
}

describe("the copy (#224, copy §14 and §7.1)", () => {
	const page = copyRows('## 14. Guide page: "What is CCRIS?"');
	const sheet = copyPairs('### 7.1 "What is CCRIS?" sheet');
	const row = (name: string) => {
		const found = page.get(name);
		if (!found) throw new Error(`no copy row ${name}`);
		return found;
	};

	it.each([
		["en", en, 0],
		["ms", ms, 1],
	] as const)("is the approved copy word for word, in %s", (_, words, i) => {
		const { CCRIS: C, GUIDE_TEXT: G } = words;
		expect(C.title).toBe(row("Title")[i]);
		expect(C.whatItIs.heading).toBe(row("What it is (heading)")[i]);
		// "What it is" is the explainer sheet's first two paragraphs, after its title.
		const sheetLines = sheet.map((pair) => pair[i]);
		expect(sheetLines[0]).toBe(C.title);
		expect(C.whatItIs.text).toEqual(sheetLines.slice(1, 3));
		expect(C.holds.heading).toBe(row("What it holds (heading)")[i]);
		expect(C.holds.text).toBe(row("What it holds")[i]);
		expect(C.doesNotHold.heading).toBe(
			row("What it doesn't hold (heading, draft #224)")[i],
		);
		expect(C.doesNotHold.text).toBe(row("What it doesn't hold")[i]);
		expect(C.whoCanSee.heading).toBe(row("Who can see it (heading)")[i]);
		// The copy's three sentences, one per item.
		expect(C.whoCanSee.items.join(" ")).toBe(row("Who can see it")[i]);
		expect(C.wrong.heading).toBe(row("If something's wrong (heading)")[i]);
		expect(C.wrong.text).toBe(row("If something's wrong")[i]);
		expect(C.toCommitments).toBe(row("Link to Commitments")[i]);
		expect(G.licence.join("")).toBe(row("Licence line (draft #224)")[i]);
		// Each source's title, and the participants list's date, as the copy gives them.
		const lang = i === 0 ? "en" : "ms";
		for (const source of GUIDE_SOURCES.ccris)
			expect(row("Sources")[i]).toContain(source.title[lang]);
		expect(row("Sources")[i]).toContain(
			formatDate(CCRIS_PARTICIPANTS.dated, lang),
		);
	});

	it.each([
		["en", en, siteEn],
		["ms", ms, siteMs],
	] as const)("names the page alike everywhere, in %s (CR224-5)", (lang, words, site) => {
		// The h1, the header's and drawer's link, the Article's headline and the share card.
		expect(
			new Set([
				words.CCRIS.title,
				site.NAV.ccris,
				guideHeadline("ccris", lang),
				ogTitle("ccris", lang),
			]),
		).toEqual(new Set([words.CCRIS.title]));
	});

	it("gives the page's description as the copy's, in both languages", () => {
		const description = row("Description (meta)");
		expect(entry("ccris").description).toBe(description[0]);
		expect(malayTwins().find((e) => e.id === "ms-ccris")?.description).toBe(
			description[1],
		);
	});

	it("names no credit bureau and no lender, in either language", () => {
		const all = (value: unknown): string[] =>
			typeof value === "string"
				? [value]
				: value !== null && typeof value === "object"
					? Object.values(value).flatMap(all)
					: [];
		for (const [lang, words] of [
			["en", en],
			["ms", ms],
		] as const) {
			const strings = [
				...all(words.CCRIS),
				...GUIDE_SOURCES.ccris.map((s) => s.title[lang]),
			];
			expect(strings.length).toBeGreaterThan(15);
			expect(strings.filter((s) => NAMED_BUREAUS_AND_LENDERS.test(s))).toEqual(
				[],
			);
		}
		// The check itself catches a name.
		expect(NAMED_BUREAUS_AND_LENDERS.test("Check your CTOS score")).toBe(true);
		expect(NAMED_BUREAUS_AND_LENDERS.test("a ctos report")).toBe(true);
		expect(NAMED_BUREAUS_AND_LENDERS.test("electoscope")).toBe(false);
		// "Grab" and "Boost" only as the names are written, not the English words.
		expect(NAMED_BUREAUS_AND_LENDERS.test("Pay with Grab")).toBe(true);
		expect(NAMED_BUREAUS_AND_LENDERS.test("a Boost wallet")).toBe(true);
		expect(NAMED_BUREAUS_AND_LENDERS.test("grab a coffee")).toBe(false);
		expect(NAMED_BUREAUS_AND_LENDERS.test("a boost to savings")).toBe(false);
		expect(NAMED_BUREAUS_AND_LENDERS.test("Grabbed")).toBe(false);
	});
});

describe("the What is CCRIS? page (#224)", () => {
	it("reads as copy §14, in headed sections, with no calculator", async () => {
		const { container } = await visit("/ccris");
		expect(
			screen.getByRole("heading", { level: 1, name: CCRIS.title }),
		).toHaveAttribute("id", "page-heading");
		expect(
			screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
		).toEqual([
			CCRIS.whatItIs.heading,
			CCRIS.holds.heading,
			CCRIS.doesNotHold.heading,
			CCRIS.whoCanSee.heading,
			CCRIS.wrong.heading,
			siteEn.READING.sources,
		]);
		const section = (name: string) =>
			text(screen.getByRole("region", { name }));
		expect(section(CCRIS.whatItIs.heading)).toBe(
			norm([CCRIS.whatItIs.heading, ...CCRIS.whatItIs.text].join(" ")),
		);
		expect(section(CCRIS.holds.heading)).toBe(
			`${CCRIS.holds.heading} ${CCRIS.holds.text}`,
		);
		expect(section(CCRIS.doesNotHold.heading)).toBe(
			`${CCRIS.doesNotHold.heading} ${CCRIS.doesNotHold.text}`,
		);
		const who = screen.getByRole("region", { name: CCRIS.whoCanSee.heading });
		expect(
			within(who)
				.getAllByRole("listitem")
				.map((li) => li.textContent),
		).toEqual(CCRIS.whoCanSee.items);
		expect(section(CCRIS.wrong.heading)).toBe(
			`${CCRIS.wrong.heading} ${CCRIS.wrong.text}`,
		);
		// No calculator: nothing to fill in, and nothing to upload or paste.
		const main = container.querySelector("main") as HTMLElement;
		expect(
			main.querySelectorAll("input, textarea, select, [contenteditable]"),
		).toHaveLength(0);
		expect(within(main).queryAllByRole("button")).toEqual([]);
		expect(text(main)).not.toMatch(/\b(?:upload|paste)\b/i);
		expect(text(container)).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("links to Commitments, with a fixed id, and goes there in the app", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/ccris");
		const link = screen.getByRole("link", { name: CCRIS.toCommitments });
		expect(link).toHaveAttribute("href", "/commitments");
		expect(link).toHaveAttribute("id", "ccris-to-commitments");
		await user.click(link);
		await screen.findByRole("heading", { level: 1, name: "Your commitments" });
		expect(router.state.location.pathname).toBe("/commitments");
		expect(document.title).toBe(entry("commitments").title);
	});

	it("lists BNM's three sources, each linked in a new tab with the day it was checked", async () => {
		await visit("/ccris");
		const sources = screen.getByRole("region", {
			name: siteEn.READING.sources,
		});
		expect(
			within(sources)
				.getAllByRole("paragraph")
				.map((p) => norm(p.textContent ?? "")),
		).toEqual([
			"Source: BNM, CCRIS Report page (opens in a new tab). Checked 10 December 2026.",
			"Source: BNM, CCRIS & eCCRIS FAQs (opens in a new tab). Checked 10 December 2026.",
			"Source: BNM, participating financial institutions in CCRIS, 27 October 2026 (opens in a new tab). Checked 10 December 2026.",
		]);
		expect(
			within(sources)
				.getAllByRole("link")
				.map((a) => [a.getAttribute("href"), a.getAttribute("target")]),
		).toEqual(
			[CCRIS_REPORT, ECCRIS_FAQ, CCRIS_PARTICIPANTS].map((s) => [
				s.href.en,
				"_blank",
			]),
		);
	});

	it("ends with the licence and the day the page was updated", async () => {
		await visit("/ccris");
		const licence = screen.getByRole("link", { name: /^CC BY 4\.0/ });
		expect(licence).toHaveAttribute("href", LICENSE);
		expect(text(licence.closest("p"))).toBe(
			"This text is shared under CC BY 4.0 (opens in a new tab).",
		);
		expect(screen.getByText("Page updated 11 December 2026.")).toBeVisible();
		expect(entry("ccris").dateModified).toBe("2026-12-11");
	});

	it("sets its title, and is marked in the header's More and the footer's Guides", async () => {
		await visit("/ccris");
		expect(document.title).toBe("What is CCRIS? · Petawang");
		const banner = screen.getAllByRole("banner")[0];
		expect(
			within(banner).getByRole("button", { name: siteEn.NAV.more }),
		).toHaveAttribute("data-current", "true");
		const footer = screen.getByRole("navigation", {
			name: siteEn.FOOTER.nav,
		});
		expect(
			within(footer)
				.getAllByRole("link")
				.filter((a) => a.getAttribute("aria-current") === "page")
				.map((a) => a.textContent),
		).toEqual([siteEn.NAV.ccris]);
	});

	it("is reached from the footer's Guides line on another page", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/epf");
		const footer = screen.getByRole("navigation", {
			name: siteEn.FOOTER.nav,
		});
		await user.click(
			within(footer).getByRole("link", { name: siteEn.NAV.ccris }),
		);
		await screen.findByRole("heading", { level: 1, name: CCRIS.title });
		expect(router.state.location.pathname).toBe("/ccris");
		expect(document.title).toBe(entry("ccris").title);
	});
});
