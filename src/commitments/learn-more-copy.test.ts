// #227: "Where to learn more" says what the approved copy says (docs/research/commitments-copy.md
// §10), in both languages, so a copy edit without a code edit fails, and the other way round. Its
// addresses are plain public-body pages from one data file, and carry nothing from the page.

import { describe, expect, it } from "vitest";
import { copyRows } from "#/guides/test/copy";
import { NAMED_BUREAUS_AND_LENDERS, recordState } from "#/guides/test/names";
import { LEARN_MORE, LEARN_MORE_IDS } from "./sources";
import * as en from "./wording";
import * as ms from "./wording.ms";

const ROWS = copyRows("## 10. Where to learn more");
const at = (where: string, col: 0 | 1) => {
	const row = ROWS.get(where);
	if (!row) throw new Error(`no copy row ${where}`);
	return row[col];
};

describe("Where to learn more says what the copy says (#227)", () => {
	it.each([
		["en", en.LEARN_MORE, 0, "11 December 2026"],
		["ms", ms.LEARN_MORE, 1, "11 Disember 2026"],
	] as const)("%s: the title, each body's line and the checked line", (_, WORDS, col, day) => {
		expect(WORDS.title).toBe(at("Card title", col));
		expect(WORDS.lines).toEqual({
			akpk: at("AKPK", col),
			eccris: at("eCCRIS", col),
			pidm: at("PIDM", col),
			bnmlink: at("BNM LINK", col),
			// The OFS row's name, updated to FMOS (draft, #227).
			ombudsman: at("FMOS (draft, #227)", col),
		});
		expect(WORDS.checked(LEARN_MORE.checkedOn)).toBe(
			at("Checked", col).replace(/\{(date|tarikh)\}/u, day),
		);
	});

	it("the Malay page marks a line whose page is in English inside its sentence; English reads it as it is", () => {
		expect(at("English-only page, Malay (draft, #227)", 1)).toBe(
			"{line, before its full stop} (dalam bahasa Inggeris).",
		);
		expect(ms.LEARN_MORE.englishOnly("pidm")).toBe(
			"Halaman celik kewangan PIDM menerangkan pinjaman, kad kredit dan DSR (dalam bahasa Inggeris).",
		);
		for (const id of LEARN_MORE_IDS)
			expect(en.LEARN_MORE.englishOnly(id)).toBe(en.LEARN_MORE.lines[id]);
	});

	it("says what each body offers, never what anyone should do, names no lender or bureau, and nothing of anyone's record", () => {
		for (const WORDS of [en.LEARN_MORE, ms.LEARN_MORE]) {
			const text = [WORDS.title, ...Object.values(WORDS.lines)].join(" ");
			expect(text).not.toMatch(
				/\b(should|must|need to|recommend|patut|perlu|harus|sepatutnya|sebaiknya|disarankan|syorkan)\b/iu,
			);
			expect(text).not.toMatch(NAMED_BUREAUS_AND_LENDERS);
			expect(recordState(text)).toEqual([]);
		}
	});
});

describe("Where to learn more's addresses (#227)", () => {
	/** Public bodies only: BNM (eCCRIS, BNMLINK), AKPK, PIDM and FMOS. */
	const HOSTS = new Set([
		"www.akpk.org.my",
		"eccris.bnm.gov.my",
		"www.pidm.gov.my",
		"www.bnm.gov.my",
		"www.fmos.org.my",
	]);

	it("are plain https addresses of public bodies, with no query and no fragment", () => {
		for (const id of LEARN_MORE_IDS)
			for (const href of Object.values(LEARN_MORE.links[id].href)) {
				const url = new URL(href);
				expect(url.protocol).toBe("https:");
				expect(HOSTS.has(url.host), href).toBe(true);
				expect(url.search).toBe("");
				expect(url.hash).toBe("");
				expect(url.username + url.password).toBe("");
			}
	});

	it("give each body's Malay page where it has one, and were checked on a real day", () => {
		const { links } = LEARN_MORE;
		// AKPK, PIDM and BNMLINK have Malay pages of their own.
		for (const id of ["akpk", "pidm", "bnmlink"] as const)
			expect(links[id].href.ms).not.toBe(links[id].href.en);
		// Only PIDM's Malay page lists English articles.
		expect(LEARN_MORE_IDS.filter((id) => links[id].englishOnly)).toEqual([
			"pidm",
		]);
		expect(LEARN_MORE.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		expect(new Date(`${LEARN_MORE.checkedOn}T00:00:00Z`).toISOString()).toBe(
			`${LEARN_MORE.checkedOn}T00:00:00.000Z`,
		);
	});
});
