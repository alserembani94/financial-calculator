// "Jenis simpanan dan pelaburan" on its Malay address (#308): the groups and kinds in Malay, each
// link to its publisher's Malay page where there is one, the sources with Malay titles, the header
// and footer in Malay, and no English from the wording modules left on the page. React Aria keeps
// the table it first reads for the page's life, so this file gives it the Malay one first, as
// src/main.tsx does on a Malay page.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { getRouter } from "#/router";
import { malayTwins } from "#/seo/pages";
import { supplyReactAriaStrings } from "#/site/react-aria-strings";
import { pairs } from "#/site/test/wording-walk";
import * as siteMs from "#/site/wording.ms";
import { languageNoted } from "./SourceLink";
import {
	ACCESS_GROUPS,
	GROUP_ORDER,
	KIND_SOURCES,
	SAVINGS_GUIDE_SOURCES,
} from "./savings-kinds";
import {
	BNM_DIRECTORIES,
	BNM_MHS,
	KWSP_ACCOUNTS,
	KWSP_DIVIDEND,
	LHDN_RELIEFS,
	LHDN_RPGT,
	PIDM_DEPOSITS,
	PTPTN,
	type SavingsSource,
	SC_ABOUT,
	TH_SAVINGS,
} from "./savings-sources";
import { namesAFirm, ratesIn } from "./test/savings-guards";
import type { Fact, KindWords } from "./wording";
import { CHECK_FIRM, GUIDE_TEXT, SAVINGS } from "./wording.ms";

vi.mock("#/devtools", () => ({ default: () => null }));

supplyReactAriaStrings("ms", siteMs.REACT_ARIA);

const GUIDE = "savings-and-investments";
const norm = (value: string) =>
	value.replace(/⁠/g, "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
/** A node's text as it reads, each block apart from the next. */
const text = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const block of copy.querySelectorAll("p, li, div, dt, dd, h1, h2, h3"))
		block.append(" ");
	return norm(copy.textContent ?? "");
};
/** A fact as the Malay page reads it: a link to an English-only page says so (PM308-7). */
const fact = (value: Fact, source?: SavingsSource) =>
	norm(
		typeof value === "string"
			? value
			: `${value.text} ${languageNoted(source as SavingsSource, value.link, GUIDE_TEXT)} ${siteMs.CONTROLS.newTab}`,
	);

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return { router, ...view };
}

/** Every English string of two words or more that differs from its Malay one. */
const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				ms.get(path) !== words && /\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([path, words]) => [path, norm(words)] as const),
);

describe("Jenis simpanan dan pelaburan (#308)", () => {
	it("reads in Malay, with no English left on the page", async () => {
		const { container } = await visit(`/ms/${GUIDE}`);
		expect(
			screen.getByRole("heading", {
				level: 1,
				name: "Jenis simpanan dan pelaburan",
			}),
		).toBeInTheDocument();
		expect(
			screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
		).toEqual([
			"Dalam halaman ini",
			"Boleh guna sekarang",
			"Untuk tujuan tertentu atau kemudian",
			"Terkunci hingga umur 55 atau 60",
			"Hartanah dan barang",
			"Sumber",
		]);
		expect(
			screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
		).toEqual(
			GROUP_ORDER.flatMap((group) =>
				ACCESS_GROUPS[group].map((kind) => SAVINGS.kinds[kind].name),
			),
		);
		const main = text(container.querySelector("main"));
		for (const line of [...SAVINGS.intro, SAVINGS.emergencyCash])
			expect(main).toContain(norm(line));
		expect(main).toContain(
			"61% rakyat Malaysia melaporkan bahawa mereka sukar mendapatkan RM 1,000.00 sebagai wang tunai kecemasan (2021: 47%)",
		);
		expect(main).toContain(
			"PIDM melindungi deposit sehingga RM 250,000.00 bagi setiap pendeposit",
		);
		expect(main).toContain("Halaman dikemas kini 13 Disember 2026.");
		expect(main).toContain("Teks ini dikongsi di bawah CC BY 4.0");
		// No English from the wording modules is left on the page. The exceptions are the SC's
		// lists, whose English titles are their titles in the Malay page's Sources too (the SC has no
		// Malay pages): each kind's own link says it in Malay.
		const page = text(container);
		const sourceTitles = new Set(SAVINGS_GUIDE_SOURCES.map((s) => s.title.ms));
		expect(ENGLISH.length).toBeGreaterThan(400);
		const left = ENGLISH.filter(([, words]) => page.includes(words));
		expect(
			left
				.filter(([, words]) => !sourceTitles.has(words))
				.map(([path]) => path),
		).toEqual([]);
		expect(left.map(([path]) => path).sort()).toEqual([
			// "How to check a firm or scheme" names these two SC registers by their titles in English
			// (#321), the same words as their titles in this page's Sources.
			"guides.CHECK_FIRM.sections.sc.registers.alerts.name",
			"guides.CHECK_FIRM.sections.sc.registers.shariah.name",
			"guides.SAVINGS.kinds.asnb.shariah.link",
			"guides.SAVINGS.kinds.otherinvest.record.link",
			"guides.SAVINGS.kinds.shares.shariah.link",
			"guides.SAVINGS.kinds.unittrust.shariah.link",
		]);
		expect(page).not.toMatch(
			/\b(?:Checked|Source:|Page updated|What it is|Taking money out|Tax relief|Available now|Guides)\b/,
		);
		expect(namesAFirm(page)).toBe(false);
		expect(ratesIn(main)).toEqual([]);
		expect(await axe(container)).toHaveNoViolations();
	});

	it("gives each kind its facts in Malay, linked to the publisher's Malay page where there is one", async () => {
		await visit(`/ms/${GUIDE}`);
		for (const group of GROUP_ORDER)
			for (const kind of ACCESS_GROUPS[group]) {
				const words: KindWords = SAVINGS.kinds[kind];
				const section = document.querySelector(
					`[data-kind="${kind}"]`,
				) as HTMLElement;
				expect(
					within(section).getByRole("heading", { level: 3 }),
				).toHaveTextContent(words.name);
				const links = KIND_SOURCES[kind];
				const shown = (
					[
						"whatItIs",
						"value",
						"oversight",
						"takingOut",
						"shariah",
						"taxRelief",
						"record",
						"check",
					] as const
				).filter((name) => words[name] !== undefined);
				expect(
					[...section.querySelectorAll("dt")].map((dt) => dt.textContent),
				).toEqual(shown.map((name) => SAVINGS.labels[name]));
				// A check line is followed by the line to How to check a firm or scheme, and EPF's
				// taking money out by the line to Akaun KWSP anda (#321).
				expect([...section.querySelectorAll("dd")].map(text)).toEqual(
					shown.map((name) => {
						const line = fact(
							words[name] as Fact,
							name === "check" || name === "shariah" || name === "record"
								? links[name]
								: undefined,
						);
						if (name === "check")
							return `${line} ${SAVINGS.checkGuide} ${CHECK_FIRM.title}`;
						if (kind === "epf" && name === "takingOut")
							return `${line} ${SAVINGS.accountsGuide} ${siteMs.NAV["epf-accounts"]}`;
						return line;
					}),
				);
				const { check, shariah, record } = KIND_SOURCES[kind];
				expect(
					within(section)
						.queryAllByRole("link")
						.map((a) => a.getAttribute("href")),
				).toEqual([
					...[shariah, record, check]
						.filter((s) => s !== undefined)
						.map((s) => s.href.ms),
					...(kind === "epf" ? ["/ms/epf#your-epf-accounts"] : []),
					...(check ? ["/ms/check-a-firm"] : []),
				]);
			}
		// BNM's Malay address for its list leads to the English page (CR308-9), so the link says so.
		expect(BNM_DIRECTORIES.href.ms).toBe(BNM_DIRECTORIES.href.en);
		expect(
			screen.getAllByRole("link", {
				name: /^Senarai Bank Negara Malaysia \(dalam bahasa Inggeris\)/,
			}),
		).toHaveLength(2);
	});

	it("links the sources, with Malay titles, and says which have only an English page", async () => {
		await visit(`/ms/${GUIDE}`);
		const sources = screen.getByRole("region", {
			name: siteMs.READING.sources,
		});
		const lines = within(sources)
			.getAllByRole("paragraph")
			.map((p) => norm(p.textContent ?? ""));
		expect(lines[0]).toBe(
			"Sumber: BNM, Kaji Selidik Keupayaan dan Rangkuman Kewangan dari Segi Permintaan bagi Tahun 2024 (dibuka dalam tab baharu). Disemak 12 Disember 2026.",
		);
		const line = (title: string) =>
			lines.find((l) => l.includes(`, ${title}`)) ?? "";
		// With a Malay page: no note.
		for (const source of [
			PIDM_DEPOSITS,
			BNM_MHS,
			KWSP_ACCOUNTS,
			LHDN_RELIEFS,
			LHDN_RPGT,
			SC_ABOUT,
		])
			expect(line(source.title.ms), source.title.en).not.toContain(
				"bahasa Inggeris",
			);
		// LHDN's own Malay page for RPGT, with its Malay title (PM308-1).
		expect(line(LHDN_RPGT.title.ms)).toBe(
			"Sumber: LHDN, Kadar Cukai Keuntungan Harta Tanah (dibuka dalam tab baharu). Disemak 12 Disember 2026.",
		);
		// Tabung Haji's and PTPTN's pages are in Malay only: no note on the Malay page. TH's page was
		// opened by the owner on 13 December 2026, and says so.
		expect(line(TH_SAVINGS.title.ms)).toBe(
			`Sumber: TH, ${TH_SAVINGS.title.ms} (dibuka dalam tab baharu). Disemak 13 Disember 2026.`,
		);
		// KWSP's Dividend page has its own Malay page, "Dividen": no note. The owner opened it on
		// 20 December 2026, so it has a "Disemak" day (CR308-4).
		expect(line(KWSP_DIVIDEND.title.ms)).toBe(
			"Sumber: KWSP, Dividen (dibuka dalam tab baharu). Disemak 20 Disember 2026.",
		);
		expect(KWSP_DIVIDEND.href.ms).toBe(
			"https://www.kwsp.gov.my/ms/lain-lain/sumber-maklumat/dividen",
		);
		expect(line(PTPTN.title.ms)).toBe(
			`Sumber: PTPTN, ${PTPTN.title.ms} (dibuka dalam tab baharu). Disemak 12 Disember 2026.`,
		);
		// With only an English page: it says so.
		const englishOnly = SAVINGS_GUIDE_SOURCES.filter(
			(s) => s.href.en === s.href.ms && !("onlyIn" in s),
		);
		expect(englishOnly.length).toBeGreaterThan(5);
		expect(
			lines.filter((l) => l.includes("(dalam bahasa Inggeris)")),
		).toHaveLength(englishOnly.length);
		expect(
			within(sources)
				.getAllByRole("link")
				.map((a) => a.getAttribute("href")),
		).toEqual(SAVINGS_GUIDE_SOURCES.map((s) => s.href.ms));
	});

	it("sets its Malay title, and is marked in the footer's own line", async () => {
		await visit(`/ms/${GUIDE}`);
		expect(document.title).toBe("Jenis simpanan dan pelaburan · Petawang");
		expect(document.title).toBe(
			malayTwins().find((e) => e.id === `ms-${GUIDE}`)?.title,
		);
		const footer = screen.getByRole("navigation", { name: "Panduan" });
		expect(text(footer)).toBe(
			"Panduan Potongan: KWSP, PERKESO, SIP, PCB dan pelepasan cukai. Pinjaman dan kredit: Apa itu CCRIS? · Cara faedah pinjaman dikira Simpanan dan pelaburan: Jenis simpanan dan pelaburan · Cara menyemak syarikat atau skim · Akaun KWSP anda",
		);
		expect(
			within(footer)
				.getAllByRole("link")
				.filter((a) => a.getAttribute("aria-current") === "page")
				.map((a) => a.getAttribute("href")),
		).toEqual([`/ms/${GUIDE}`]);
	});

	it("is reached from the footer on another Malay page", async () => {
		const user = userEvent.setup();
		const { router } = await visit("/ms/interest");
		const footer = screen.getByRole("navigation", { name: "Panduan" });
		await user.click(within(footer).getByRole("link", { name: SAVINGS.title }));
		await screen.findByRole("heading", { level: 1, name: SAVINGS.title });
		expect(router.state.location.pathname).toBe(`/ms/${GUIDE}`);
		expect(router.state.matches.at(-1)?.routeId).toBe(`/ms/${GUIDE}`);
	});
});
