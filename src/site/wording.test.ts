import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { PPZ_SOURCE, sources, YEARS } from "#/breakdown";
import { rulesFile } from "#/seo/rules-file";
import {
	CONTROLS,
	DISPLAY,
	FOOTER,
	REACT_ARIA,
	sourcePublisher,
	sourceTitle,
} from "./wording";
import * as ms from "./wording.ms";

describe("the footer's Guides lines (#224)", () => {
	it("lists the schemes as one English sentence, with each value in its place", () => {
		expect(FOOTER.deductions(["EPF", "SOCSO", "EIS", "PCB"]).join("")).toBe(
			"Deductions: EPF, SOCSO, EIS and PCB.",
		);
		// With How tax relief works, named by its subject (#334, copy §1 footer.deductions).
		expect(FOOTER.deductions(Object.values(FOOTER.links)).join("")).toBe(
			"Deductions: EPF, SOCSO, EIS, PCB and tax relief.",
		);
		expect(FOOTER.loans(["What is CCRIS?"]).join("")).toBe(
			"Loans and credit: What is CCRIS?",
		);
		// The guides' names are titles, one a question: a middle dot keeps them apart (#225).
		expect(
			FOOTER.loans(["What is CCRIS?", "How loan interest works"]).join(""),
		).toBe("Loans and credit: What is CCRIS? · How loan interest works");
	});

	it("keeps each value whole, as its own part, so it can be a link", () => {
		const a = createElement("a", { href: "/epf" }, "a");
		const b = createElement("a", { href: "/socso" }, "b");
		const c = createElement("a", { href: "/eis" }, "c");
		expect(FOOTER.deductions([a, b, c])).toEqual([
			"Deductions: ",
			a,
			", ",
			b,
			" and ",
			c,
			".",
		]);
		expect(FOOTER.loans([a, b])).toEqual(["Loans and credit: ", a, " · ", b]);
	});

	it("joins two with 'and' and one with nothing", () => {
		expect(FOOTER.deductions(["EPF", "PCB"]).join("")).toBe(
			"Deductions: EPF and PCB.",
		);
		expect(FOOTER.deductions(["EPF"]).join("")).toBe("Deductions: EPF.");
	});
});

describe("the footer's Guides lines in Malay (#110, #224)", () => {
	it("lists the schemes by their Malay acronyms as one Malay sentence", () => {
		expect(ms.FOOTER.nav).toBe("Panduan");
		expect(ms.FOOTER.deductions(Object.values(ms.FOOTER.links)).join("")).toBe(
			"Potongan: KWSP, PERKESO, SIP, PCB dan pelepasan cukai.",
		);
		expect(ms.FOOTER.deductions(["KWSP", "PCB"]).join("")).toBe(
			"Potongan: KWSP dan PCB.",
		);
		expect(ms.FOOTER.loans(["Apa itu CCRIS?"]).join("")).toBe(
			"Pinjaman dan kredit: Apa itu CCRIS?",
		);
		expect(
			ms.FOOTER.loans(["Apa itu CCRIS?", "Cara faedah pinjaman dikira"]).join(
				"",
			),
		).toBe("Pinjaman dan kredit: Apa itu CCRIS? · Cara faedah pinjaman dikira");
	});
});

describe("source publishers on screen (#110)", () => {
	it("match the publishers /rules.json gives, in English, for every source and year", () => {
		for (const year of YEARS)
			for (const source of [...sources(year), PPZ_SOURCE])
				expect(sourcePublisher(source.id)).toBe(source.publisher);
	});

	it("are the Malay acronyms on a Malay page", () => {
		expect(
			(["epf", "perkeso", "lhdn", "ppz"] as const).map(ms.sourcePublisher),
		).toEqual(["KWSP", "PERKESO", "LHDN", "PPZ"]);
	});
});

describe("source titles on screen", () => {
	// /rules.json keeps sources.ts's English titles; the screens show these. They must agree.
	it("match the English titles /rules.json gives, for every source and year", () => {
		for (const year of YEARS) {
			for (const source of [...sources(year), PPZ_SOURCE]) {
				expect(sourceTitle(source.id, year)).toBe(source.title);
			}
			const file = rulesFile().years[String(year)];
			expect(sourceTitle("epf", year)).toBe(file.epf.source.title);
			expect(sourceTitle("perkeso", year)).toBe(file.socso.source.title);
			expect(sourceTitle("perkeso", year)).toBe(file.eis.source.title);
			expect(sourceTitle("lhdn", year)).toBe(file.pcb.source.title);
		}
	});

	it("name the year in LHDN's title", () => {
		expect(sourceTitle("lhdn", 2025)).toBe("PCB specification for 2025");
		expect(sourceTitle("lhdn", 2026)).toBe("PCB specification for 2026");
	});
});

describe("the design system's words (#107)", () => {
	it("are the English the components used to default to, word for word", () => {
		expect({
			close: CONTROLS.close,
			pending: CONTROLS.pending,
			choose: CONTROLS.choose,
			newTab: CONTROLS.newTab,
			increase: CONTROLS.increase("Children under 18"),
			decrease: CONTROLS.decrease("Children under 18"),
			source: CONTROLS.source,
			checked: CONTROLS.checked,
			underShare: CONTROLS.underShare("0.1%"),
			themes: DISPLAY.themes,
			motions: DISPLAY.motions,
		}).toEqual({
			close: "Close",
			pending: "Working on it",
			choose: "Choose one",
			newTab: "(opens in a new tab)",
			increase: "Increase Children under 18",
			decrease: "Decrease Children under 18",
			source: "Source",
			checked: "Checked",
			underShare: "under 0.1%",
			themes: { device: "Same as device", light: "Light", dark: "Dark" },
			motions: {
				device: "Same as device",
				reduced: "Less motion",
				full: "Full motion",
			},
		});
	});
});

describe("React Aria's own words", () => {
	it("say in English what React Aria's own English table says, for every word supplied", async () => {
		// Its types give this file's default export as a type only, so it's imported by a name TS
		// doesn't read; it's React Aria's own English, as its LocalizedStringProvider would give it.
		const english = "react-aria-components/i18n/en-US";
		const reactAriaEnglish: Record<string, Record<string, unknown>> = (
			await import(/* @vite-ignore */ english)
		).default;
		// Ours on purpose: a Select's placeholder is the site's own, which every Select passes.
		const ours: Record<string, string> = {
			"react-aria-components selectPlaceholder": CONTROLS.choose,
		};
		const args = { fieldLabel: "Children under 18" };
		const say = (value: unknown) =>
			typeof value === "function" ? value(args) : value;
		for (const [pkg, words] of Object.entries(REACT_ARIA)) {
			const theirs = reactAriaEnglish[pkg];
			expect(theirs, pkg).toBeDefined();
			for (const [key, value] of Object.entries(words))
				expect(say(value), `${pkg} ${key}`).toBe(
					ours[`${pkg} ${key}`] ?? say(theirs[key]),
				);
		}
	});

	it("cover Dismiss, Empty and the number field's words", () => {
		expect(REACT_ARIA["@react-aria/overlays"].dismiss).toBe("Dismiss");
		expect(REACT_ARIA["@react-aria/spinbutton"].Empty).toBe("Empty");
		expect(REACT_ARIA["@react-aria/numberfield"].numberField).toBe(
			"Number field",
		);
	});
});
