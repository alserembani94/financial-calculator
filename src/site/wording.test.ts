import { describe, expect, it } from "vitest";
import { PPZ_SOURCE, sources, YEARS } from "#/breakdown";
import { rulesFile } from "#/seo/rules-file";
import { FOOTER, sourceTitle } from "./wording";

describe("the footer's line", () => {
	it("lists the schemes as one English sentence, with each value in its place", () => {
		expect(FOOTER.line(["EPF", "SOCSO", "EIS", "PCB"]).join("")).toBe(
			"How each deduction works: EPF, SOCSO, EIS and PCB.",
		);
	});

	it("keeps each value whole, as its own part, so it can be a link", () => {
		const a = { name: "a" };
		const b = { name: "b" };
		const c = { name: "c" };
		expect(FOOTER.line([a, b, c])).toEqual([
			"How each deduction works: ",
			a,
			", ",
			b,
			" and ",
			c,
			".",
		]);
	});

	it("joins two with 'and' and one with nothing", () => {
		expect(FOOTER.line(["EPF", "PCB"]).join("")).toBe(
			"How each deduction works: EPF and PCB.",
		);
		expect(FOOTER.line(["EPF"]).join("")).toBe(
			"How each deduction works: EPF.",
		);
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
