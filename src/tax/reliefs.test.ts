// The relief list's build test (#325, spec #305): every offered year's list is whole, in both
// languages, with a tier for every relief and sources for the year, and every kind entered in one year
// still counts somewhere in another. A new year can't ship half-done.

import { describe, expect, it } from "vitest";
import { rm } from "../breakdown/money";
import { YEARS, type Year } from "../breakdown/years";
import {
	FIRST_HOME_SIGNED_FROM,
	fileRelief,
	firstHomeCap,
	RELIEF_IDS,
	RELIEF_LISTS,
	type Relief,
	reliefFor,
	reliefsFor,
	sourcesFor,
	type Text,
	type YearReliefs,
} from "./reliefs";

const LANGS = ["en", "ms"] as const;

/** The main tiles, in order (#293). */
const MAIN = [
	"medical",
	"parentsMedical",
	"educationSelf",
	"lifestyle",
	"sports",
	"childcare",
	"lifeInsurance",
	"educationMedicalInsurance",
	"sspn",
	"prsDeferredAnnuity",
	"voluntaryEpf",
	"donations",
];

/** "Other reliefs", in order, each with the year file's relief it needs (#293). */
const OTHER: Record<string, string> = {
	disabledSelf: "disabledSelf",
	disabledSpouse: "disabledSpouse",
	supportingEquipment: "supportingEquipment",
	breastfeeding: "breastfeeding",
	evChargingCompost: "evChargingCompost",
	tourismAdmission: "tourismAdmission",
	alimony: "spouse",
};

/** Every string a relief shows, by what it is. */
function texts(relief: Relief): [string, Text][] {
	const all: [string, Text][] = [
		["name", relief.name],
		["hint", relief.hint],
		...(relief.note ? [["note", relief.note] as [string, Text]] : []),
		...(relief.answer ? [["answer", relief.answer] as [string, Text]] : []),
		...relief.kinds.map((k): [string, Text] => [`kind ${k.id}`, k.name]),
		...relief.kinds.map((k): [string, Text] => [`kind ${k.id} short`, k.short]),
		...relief.choices.map((c): [string, Text] => [`choice ${c.id}`, c.name]),
	];
	return all.map(([what, text]) => [`${relief.id} ${what}`, text]);
}

/**
 * Kinds entered under `from`'s list that don't count anywhere in `to`'s: a kind counts where `to`
 * moves it (to a relief that has that kind), or else under its own relief, if `to` has that
 * relief and the kind. A kind whose relief `to` doesn't have shows "Not a relief" there, so it
 * isn't missing.
 */
function unmappedKinds(from: YearReliefs, to: YearReliefs): string[] {
	return from.reliefs.flatMap((relief) =>
		relief.kinds
			.filter((kind) => {
				const movedTo = to.kindMoves[kind.id];
				if (movedTo)
					return !to.reliefs
						.find((r) => r.id === movedTo)
						?.kinds.some((k) => k.id === kind.id);
				const same = to.reliefs.find((r) => r.id === relief.id);
				return same !== undefined && !same.kinds.some((k) => k.id === kind.id);
			})
			.map((kind) => `${relief.id}.${kind.id}`),
	);
}

describe.each(YEARS)("the relief list for %i (#325)", (year) => {
	const list = reliefsFor(year);

	it("has the 12 main tiles, the other reliefs that the year file has (#293), and a first home's loan interest from a house loan only (#331)", () => {
		const tier = (t: string) => list.filter((r) => r.tier === t);
		expect(tier("main").map((r) => r.id)).toEqual(MAIN);
		expect(tier("other").map((r) => r.id)).toEqual(
			Object.entries(OTHER)
				.filter(([, dataId]) => fileRelief(year, dataId) !== undefined)
				.map(([id]) => id),
		);
		// 2026 adds tourist attractions; 2027 moves breastfeeding equipment under medical (Act 890).
		expect(tier("other")).toHaveLength(year === 2026 ? 7 : 6);
		expect(tier("line").map((r) => [r.id, r.input])).toEqual([
			["firstHomeLoanInterest", "line"],
		]);
		expect(
			tier("main").length + tier("other").length + tier("line").length,
		).toBe(list.length);
		// Each tier in order, from 1.
		for (const t of ["main", "other", "line"])
			expect(tier(t).map((r) => r.order)).toEqual(tier(t).map((_, i) => i + 1));
	});

	it("gives the year its sources once, the law first", () => {
		const sources = sourcesFor(year);
		expect(sources.length).toBeGreaterThan(0);
		for (const source of sources) expect(source).toMatch(/^https:\/\//);
		expect(sources[0]).toContain("Income-Tax-Act-1967");
		expect(new Set(sources).size).toBe(sources.length);
	});

	it("gives every relief both languages, a tier and a legal reference", () => {
		for (const relief of list) {
			expect(["main", "other", "line"], relief.id).toContain(relief.tier);
			expect(relief.legalRef, relief.id).toMatch(/^ITA s\.\d/);
			for (const [what, text] of texts(relief))
				for (const lang of LANGS) {
					expect(text[lang].trim(), `${what} (${lang})`).not.toBe("");
					expect(text[lang], `${what} (${lang})`).not.toMatch(
						/undefined|NaN|\{/,
					);
				}
		}
	});

	it("has unique relief and kind ids", () => {
		const ids = list.map((r) => r.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const id of ids) expect(RELIEF_IDS).toContain(id);
		const kinds = list.flatMap((r) => r.kinds.map((k) => k.id));
		expect(new Set(kinds).size).toBe(kinds.length);
	});

	it("takes each figure from the year file, in sen", () => {
		for (const relief of list) {
			if (relief.dataId === null) continue;
			const raw = fileRelief(year, relief.dataId);
			if (!raw) throw new Error(`${relief.dataId} isn't in ${year}'s file`);
			expect(relief.cap, relief.id).toBe(
				raw.capRm === null ? null : rm(raw.capRm),
			);
			expect(relief.tp1Item, relief.id).toBe(raw.mtd.tp1Item);
			expect(relief.inPcbWithoutTp1, relief.id).toBe(
				raw.mtd.treatment === "mandatoryAdditional",
			);
			expect(relief.legalRef, relief.id).toBe(raw.legalRef);
			// Every sub-limit in the file is a kind the page asks for, with the file's figure; a
			// first home's are its price bands' limits instead (#331).
			if (relief.input === "line") continue;
			for (const sub of raw.subCaps)
				expect(
					relief.kinds.find((k) => k.id === sub.id)?.cap,
					`${relief.id}.${sub.id}`,
				).toBe(sub.capRm === null ? null : rm(sub.capRm));
			// A relief the file ends is never listed after its last year.
			if (raw.validUntilYa !== undefined)
				expect(year, relief.id).toBeLessThanOrEqual(raw.validUntilYa);
		}
	});

	it("worded as it's entered: kinds, a yes answer, or the donation's two choices", () => {
		for (const relief of list) {
			expect(relief.answer !== null, relief.id).toBe(relief.input === "yesNo");
			expect(relief.choices.length > 0, relief.id).toBe(
				relief.input === "donation",
			);
			expect(relief.cap === null, relief.id).toBe(relief.input === "donation");
		}
	});

	it("every carried-over kind maps somewhere, in each direction, between years with the same kinds", () => {
		// 2027 has kinds of its own (Act 890). Each year keeps its own entries, so none is carried over.
		const same = year === 2027 ? [] : YEARS.filter((y) => y !== 2027);
		for (const other of same)
			if (other !== year)
				expect(
					unmappedKinds(RELIEF_LISTS[year], RELIEF_LISTS[other]),
					`${year} -> ${other}`,
				).toEqual([]);
		// Each move names a relief and a kind the year has.
		for (const [kind, to] of Object.entries(RELIEF_LISTS[year].kindMoves))
			expect(
				reliefFor(year, to as Relief["id"])?.kinds.map((k) => k.id),
				kind,
			).toContain(kind);
	});
});

describe("the relief lists' year differences (#293)", () => {
	const get = (year: Year, id: Relief["id"]) => {
		const relief = reliefFor(year, id);
		if (!relief) throw new Error(`${id} isn't in ${year}`);
		return relief;
	};

	it("lists tourist attractions in 2026 only", () => {
		expect(reliefFor(2025, "tourismAdmission")).toBeUndefined();
		expect(get(2026, "tourismAdmission")).toMatchObject({
			tier: "other",
			cap: rm(1000),
			tp1Item: "C17",
		});
		expect(get(2026, "tourismAdmission").hint.en).toContain("Only in 2026.");
		expect(get(2026, "tourismAdmission").hint.ms).toContain(
			"Bagi tahun 2026 sahaja.",
		);
	});

	it("covers a child's life insurance from 2026", () => {
		expect(get(2025, "lifeInsurance").hint.en).not.toContain("child");
		expect(get(2026, "lifeInsurance").hint.en).toContain("your child");
		expect(get(2026, "lifeInsurance").hint.ms).toContain("anak");
	});

	it("limits a child's learning-disability therapy to RM6,000 in 2025 and RM10,000 in 2026", () => {
		const kind = (year: Year) =>
			get(year, "medical").kinds.find(
				(k) => k.id === "learningDisabilityChild",
			);
		expect(kind(2025)?.cap).toBe(rm(6000));
		expect(kind(2026)?.cap).toBe(rm(10000));
		expect(kind(2025)?.name.en).toBe(
			"A child's learning disability, 18 or under: diagnosis, early intervention or therapy, up to RM 6,000",
		);
		expect(kind(2026)?.name.ms).toMatch(/sehingga RM\s10,000$/u);
		// The short name says no limit, for a line that says it itself (copy §9).
		expect(kind(2026)?.short).toEqual({
			en: "A child's learning disability",
			ms: "Masalah pembelajaran anak",
		});
	});

	it("adds care centres to childcare, and the grinder and CCTV to the EV relief, from 2026", () => {
		expect(get(2025, "childcare").hint.en).not.toContain("care centre");
		expect(get(2026, "childcare").hint.en).toContain("care centre");
		expect(get(2025, "evChargingCompost").name.en).toBe(
			"EV charger or composter",
		);
		expect(get(2026, "evChargingCompost").name.ms).toBe(
			"Pengecas EV, mesin kompos, pengisar sisa makanan atau CCTV rumah",
		);
	});
});

describe("the relief list's shared limits and donations", () => {
	it("has voluntary EPF share the EPF relief, then use life insurance's (s.49)", () => {
		const epf = reliefFor(2026, "voluntaryEpf");
		expect(epf).toMatchObject({
			dataId: "epf",
			cap: rm(4000),
			overflow: { into: "lifeInsurance", cap: rm(3000) },
			tp1Item: "C11(a)",
		});
		expect(epf?.hint.en).toBe(
			"Shares the EPF relief's RM 4,000 with the EPF from your salary. Above that, it can use life insurance's RM 3,000.",
		);
	});

	it("has alimony use spouse relief's limit", () => {
		expect(reliefFor(2025, "alimony")).toMatchObject({
			dataId: "spouse",
			cap: rm(4000),
			tier: "other",
			tp1Item: "C10 (alimony only)",
		});
	});

	it("marks disabled self and spouse as counted by PCB without TP1, and nothing else", () => {
		for (const year of YEARS)
			for (const relief of reliefsFor(year))
				expect(relief.inPcbWithoutTp1, `${year} ${relief.id}`).toBe(
					relief.id === "disabledSelf" || relief.id === "disabledSpouse",
				);
	});

	// The working-out puts every relief in PCB under TP1 Yes without checking for a TP1 item
	// (CR329-2): a relief that can't go on TP1 and that PCB doesn't count anyway would need that
	// check back, so this fails as soon as one arrives.
	it("every relief but donations goes on Form TP1, or is counted by PCB without it", () => {
		for (const year of YEARS)
			for (const relief of reliefsFor(year))
				if (relief.id !== "donations")
					expect(
						relief.tp1Item !== null || relief.inPcbWithoutTp1,
						`${year} ${relief.id}`,
					).toBe(true);
	});

	it("has disabled self and spouse as yes or no, at the file's figures", () => {
		expect(reliefFor(2026, "disabledSelf")).toMatchObject({
			input: "yesNo",
			cap: rm(7000),
		});
		expect(reliefFor(2026, "disabledSpouse")).toMatchObject({
			input: "yesNo",
			cap: rm(6000),
		});
	});

	it("gives donations one tile with two choices: approved bodies at 10%, the government with no limit", () => {
		for (const year of YEARS) {
			const donations = reliefFor(year, "donations");
			expect(donations).toMatchObject({
				tier: "main",
				order: 12,
				dataId: null,
				cap: null,
				tp1Item: null,
				legalRef: "ITA s.44(6)",
			});
			expect(donations?.choices.map((c) => c.shareOfIncomeBp)).toEqual([
				1000,
				null,
			]);
			expect(donations?.choices[0].name.en).toBe(
				"To an LHDN-approved body (up to 10% of your taxed pay for the year)",
			);
			expect(donations?.choices[0].legalRef).toMatch(
				/^ITA s\.44\(6\), s\.44\(11B\)/,
			);
			expect(donations?.choices[1].name.ms).toBe(
				"Kepada kerajaan atau pihak berkuasa tempatan (tiada had)",
			);
		}
	});
});

describe("the carried-over kinds check", () => {
	it("catches a kind dropped from a relief the next year still has, and a move to nowhere", () => {
		const [from, to] = [RELIEF_LISTS[2025], RELIEF_LISTS[2026]];
		const medicalWithout = (list: YearReliefs): YearReliefs => ({
			...list,
			reliefs: list.reliefs.map((r) =>
				r.id === "medical"
					? { ...r, kinds: r.kinds.filter((k) => k.id !== "dental") }
					: r,
			),
		});
		expect(unmappedKinds(from, medicalWithout(to))).toEqual(["medical.dental"]);
		// Mapped to a relief that has it: counts there.
		const moved: YearReliefs = {
			...medicalWithout(to),
			reliefs: medicalWithout(to).reliefs.map((r) =>
				r.id === "parentsMedical"
					? {
							...r,
							kinds: [...r.kinds, from.reliefs[0].kinds[3]],
						}
					: r,
			),
			kindMoves: { dental: "parentsMedical" },
		};
		expect(unmappedKinds(from, moved)).toEqual([]);
		// Mapped to a relief without it: still caught.
		expect(
			unmappedKinds(from, {
				...medicalWithout(to),
				kindMoves: { dental: "sports" },
			}),
		).toEqual(["medical.dental"]);
		// A relief that ends takes its kinds with it: "Not a relief in {year}", not missing.
		expect(
			unmappedKinds(from, {
				...to,
				reliefs: to.reliefs.filter((r) => r.id !== "medical"),
			}),
		).toEqual([]);
	});
});

describe.each(YEARS)("a first home's loan interest in %i (#331)", (year) => {
	it("limits each price band from the year file: RM7,000 up to RM500,000, RM5,000 to RM750,000, none above", () => {
		const raw = fileRelief(year, "firstHomeLoanInterest");
		const sub = (id: string) =>
			rm(raw?.subCaps.find((s) => s.id === id)?.capRm ?? Number.NaN);
		expect(firstHomeCap(year, "low")).toBe(sub("homeUpTo500k"));
		expect(firstHomeCap(year, "low")).toBe(700_000);
		expect(firstHomeCap(year, "mid")).toBe(sub("home500kTo750k"));
		expect(firstHomeCap(year, "mid")).toBe(500_000);
		expect(firstHomeCap(year, "high")).toBeNull();
		expect(reliefFor(year, "firstHomeLoanInterest")?.cap).toBe(700_000);
	});

	it("dates the agreement window from 1 January 2025, as the year file's note does (s.46B(1))", () => {
		expect(FIRST_HOME_SIGNED_FROM[year]).toBe("2025-01-01");
		expect(fileRelief(year, "firstHomeLoanInterest")).toMatchObject({
			note: expect.stringContaining("SPA executed 1 Jan 2025"),
		});
	});
});
