// The calculator tool's full breakdown (#239), in English and Malay, and the link in every result.

import { describe, expect, it, vi } from "vitest";
import {
	breakdown,
	DEFAULT_OPTIONS,
	type Details,
	LATEST_YEAR,
	type Options,
	PPZ_SOURCE,
	sources,
	YEARS,
	type Year,
	yearFacts,
} from "../src/breakdown";
import { formatRinggit } from "../src/design-system/lib/money";
import { readLink } from "../src/prefill/link";
import * as salaryEn from "../src/salary/wording";
import * as salaryMs from "../src/salary/wording.ms";
import { ORIGIN } from "../src/seo/pages";
import * as siteEn from "../src/site/wording";
import * as siteMs from "../src/site/wording.ms";
import * as toolEn from "../src/tool/wording";
import * as toolMs from "../src/tool/wording.ms";
import { BASIC, call, figuresFrom, figuresOf } from "./calculator-tool-setup";

const SINGLE: Details = {
	salary: 800000,
	otherPay: [],
	age: 30,
	status: "single",
	children: 0,
};

type Zakat = NonNullable<ReturnType<typeof breakdown>["zakat"]>;

const m = (sen: number) => ({ sen, text: formatRinggit(sen) });

/** Who PPZ's figure is for, as the Salary page says it beside the zakat option. */
const ZAKAT_FOR = {
	en: "For Muslims working in KL, Putrajaya or Labuan. Shows the zakat you'd pay at this salary. It isn't taken out of your take-home.",
	ms: "Untuk pekerja Islam di KL, Putrajaya atau Labuan. Menunjukkan zakat atas gaji ini, tanpa menolaknya daripada gaji bersih anda.",
};

/** The zakat card's figures and words as a result gives them; `extra` is the basis or over-tax line. */
const zakatCard = (
	z: Zakat,
	words: { heading: string; explanation: string },
	appliesTo: string,
	extra: { basis?: string; overTax?: { title: string; body: string } },
) => ({
	heading: words.heading,
	appliesTo,
	monthly: m(z.monthly),
	leftAfterZakat: m(z.leftAfterZakat),
	annual: m(z.annual),
	rebate: m(z.rebate),
	notRefunded: m(z.notRefunded),
	counted: m(z.counted),
	nisab: m(z.nisab),
	reasons: [...z.reasons],
	...extra,
	explanation: words.explanation,
});

describe("the full breakdown (#239)", () => {
	it("gives the employer's cost, and each figure's reasons and basis as the Salary page says them", async () => {
		// Age 62 above the ceilings and RM20,000: EPF stops, SOCSO and EIS too, with their reasons.
		const cases: [Record<string, unknown>, Details][] = [
			[BASIC, SINGLE],
			[
				{ gross: 25000, age: 62, status: "single" },
				{
					salary: 2500000,
					otherPay: [],
					age: 62,
					status: "single",
					children: 0,
				},
			],
			[
				{ gross: 2000, age: 16, status: "single" },
				{
					salary: 200000,
					otherPay: [],
					age: 16,
					status: "single",
					children: 0,
				},
			],
			[
				{ gross: 30000, age: 40, status: "single" },
				{
					salary: 3000000,
					otherPay: [],
					age: 40,
					status: "single",
					children: 0,
				},
			],
			// Some tax, but under RM10 a month: no PCB, with its reason (#443).
			[
				{ gross: 3500, age: 30, status: "single" },
				{
					salary: 350000,
					otherPay: [],
					age: 30,
					status: "single",
					children: 0,
				},
			],
		];
		for (const [args, details] of cases) {
			const out = await call(args);
			const b = breakdown(details, DEFAULT_OPTIONS);
			expect(out.employerCost).toEqual({
				sen: b.employerCost,
				text: formatRinggit(b.employerCost),
			});
			expect(out.epf.reasons).toEqual(b.epf.reasons);
			expect(out.socso.reasons).toEqual(b.socso.reasons);
			expect(out.eis.reasons).toEqual(b.eis.reasons);
			expect(out.pcb.reasons).toEqual(b.pcb.reasons);
			expect(out.epf.basis).toBe(salaryEn.epfBasis(b));
			expect(out.socso.basis).toBe(salaryEn.socsoBasis(b, DEFAULT_OPTIONS));
			expect(out.eis.basis).toBe(salaryEn.eisBasis(b, LATEST_YEAR));
			expect(out.pcb.basis).toBe(salaryEn.pcbBasis(b, LATEST_YEAR));
			expect(out.notes).toEqual(
				salaryEn.notes(b, DEFAULT_OPTIONS, LATEST_YEAR),
			);
		}
		const usual = await call(BASIC);
		expect(usual.epf.reasons).toEqual([]);
		const older = await call({ gross: 25000, age: 62, status: "single" });
		expect(older.epf.reasons).toEqual(["age-60", "above-20000"]);
		expect(older.socso.reasons).toEqual(["ceiling", "age-60"]);
		expect(older.eis.reasons).toEqual(["age-60"]);
		expect(older.notes.map((note) => note.id)).toContain("age-60");
		const young = await call({ gross: 2000, age: 16, status: "single" });
		expect(young.eis.reasons).toEqual(["under-18"]);
		expect(young.notes.map((note) => note.id)).toContain("under-18");
		const under = await call({ gross: 3900, age: 30, status: "single" });
		expect(under.pcb).toMatchObject({ sen: 620, reasons: ["under-minimum"] });
		expect(under.pcb.basis).toContain(
			"so the tax is deducted later in the year instead",
		);
		expect((await call(BASIC)).pcb.basis).toContain(
			"rounded up to the next 5 sen (Source: LHDN, PCB specification for",
		);
	});

	it("gives the rules year, and each rule's publisher, source, checked date and link", async () => {
		const out = await call(BASIC);
		expect(out.rulesYear).toBe(LATEST_YEAR);
		expect(out.sources).toEqual(
			sources(LATEST_YEAR).map((source) => ({
				id: source.id,
				publisher: source.publisher,
				title: source.title,
				checkedOn: source.checkedOn,
				href: source.href,
			})),
		);
		expect(out.sources.map((source) => source.publisher)).toEqual([
			"EPF",
			"PERKESO",
			"LHDN",
		]);
		for (const source of out.sources) {
			expect(source.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(source.href).toMatch(/^https:\/\//);
		}
	});

	it("uses a published year asked for, with that year's rules and sources", async () => {
		const out = await call({ ...BASIC, year: 2025 });
		expect(out.rulesYear).toBe(2025);
		expect(figuresOf(out)).toEqual(
			figuresFrom(SINGLE, { ...DEFAULT_OPTIONS, year: 2025 }),
		);
		expect(out.sources.find((source) => source.id === "lhdn")?.title).toBe(
			"PCB specification for 2025",
		);
	});

	it("uses the latest rules for a year Petawang doesn't have, with a note, and never a proposal", async () => {
		const latest = figuresFrom(SINGLE, DEFAULT_OPTIONS);
		// Budget 2026 is proposed, not law: 2026 gets the latest law's rules.
		for (const year of [2019, 2024, LATEST_YEAR + 1, LATEST_YEAR + 2, 9999]) {
			const out = await call({ ...BASIC, year });
			expect(out.rulesYear, String(year)).toBe(LATEST_YEAR);
			expect(figuresOf(out), String(year)).toEqual(latest);
			expect(out.link).toContain(`year=${LATEST_YEAR}`);
		}
		const later = await call({ ...BASIC, year: LATEST_YEAR + 1 });
		expect(later.notes[0]).toEqual({
			id: "calendar",
			title: `${LATEST_YEAR + 1}'s rules aren't in Petawang yet`,
			sentence: `This uses ${LATEST_YEAR}'s rules, so your ${LATEST_YEAR + 1} payslip may differ.`,
		});
		const earlier = await call({ ...BASIC, year: 2019 });
		expect(earlier.notes[0]).toEqual({
			id: "earlier-year",
			title: toolEn.YEAR_NOTE.earlier(2019, LATEST_YEAR),
		});
		expect(earlier.notes[0].title).toBe(
			`2019's rules aren't in Petawang, so this uses ${LATEST_YEAR}'s rules.`,
		);
		// A year it has gets no such note.
		const published = await call({ ...BASIC, year: LATEST_YEAR });
		expect(
			published.notes.filter((note) => /year|calendar/.test(note.id)),
		).toEqual([]);
		// Every year the tool can use is law: only YEARS, which the law-only bundle check guards.
		expect(YEARS).toContain(published.rulesYear);
	});

	it("warns, as well as notes, when the year asked for isn't in Petawang", async () => {
		const earlier = await call({ ...BASIC, year: 2023 });
		expect(earlier.requestedYear).toBe(2023);
		expect(earlier.rulesYear).toBe(LATEST_YEAR);
		expect(earlier.warnings).toEqual([
			{
				id: "year-not-available",
				text: toolEn.YEAR_NOTE.earlier(2023, LATEST_YEAR),
			},
		]);
		const later = await call({ ...BASIC, year: LATEST_YEAR + 1 });
		expect(later.requestedYear).toBe(LATEST_YEAR + 1);
		expect(later.warnings).toEqual([
			{
				id: "year-not-available",
				text: `${LATEST_YEAR + 1}'s rules aren't in Petawang yet. This uses ${LATEST_YEAR}'s rules, so your ${LATEST_YEAR + 1} payslip may differ.`,
			},
		]);
		// No year asked: null, and no warning while the calendar is in the latest rules' year.
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date(`${LATEST_YEAR}-06-01T00:00:00+08:00`));
		try {
			const none = await call(BASIC);
			expect(none.requestedYear).toBeNull();
			expect(none.warnings).toEqual([]);
		} finally {
			vi.useRealTimers();
		}
		const published = await call({ ...BASIC, year: 2025 });
		expect(published.requestedYear).toBe(2025);
		expect(published.warnings).toEqual([]);
	});

	it("takes any four-digit year, 1000 the first", async () => {
		const out = await call({ ...BASIC, year: 1000 });
		expect(out.rulesYear).toBe(LATEST_YEAR);
		expect(out.notes[0]).toEqual({
			id: "earlier-year",
			title: toolEn.YEAR_NOTE.earlier(1000, LATEST_YEAR),
		});
	});

	it("warns when no year is asked and the calendar has passed the latest rules, in the note's words", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date(`${LATEST_YEAR + 1}-03-01T00:00:00+08:00`));
		try {
			for (const language of ["en", "ms"] as const) {
				const out = await call({ ...BASIC, language });
				expect(out.requestedYear).toBeNull();
				expect(out.rulesYear).toBe(LATEST_YEAR);
				const calendar = out.notes.find((n) => n.id === "calendar");
				if (!calendar?.sentence) throw new Error("no calendar note");
				expect(calendar.title).toContain(String(LATEST_YEAR + 1));
				expect(out.warnings).toEqual([
					{
						id: "year-not-available",
						text: `${calendar.title}. ${calendar.sentence}`,
					},
				]);
			}
			// A published year asked for gets the note but no warning: the person chose it.
			const published = await call({ ...BASIC, year: LATEST_YEAR });
			expect(published.notes.map((n) => n.id)).toContain("calendar");
			expect(published.warnings).toEqual([]);
		} finally {
			vi.useRealTimers();
		}
	});

	it("names the later year asked for, even once the calendar has passed it", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date(`${LATEST_YEAR + 2}-03-01T00:00:00+08:00`));
		try {
			const out = await call({ ...BASIC, year: LATEST_YEAR + 1 });
			expect(out.notes[0]).toEqual({
				id: "calendar",
				title: `${LATEST_YEAR + 1}'s rules aren't in Petawang yet`,
				sentence: `This uses ${LATEST_YEAR}'s rules, so your ${LATEST_YEAR + 1} payslip may differ.`,
			});
		} finally {
			vi.useRealTimers();
		}
	});

	it("reads the calendar year in Malaysian time, not UTC", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		// 16:30 UTC on 31 December is 00:30 on 1 January in Malaysia.
		vi.setSystemTime(new Date(`${LATEST_YEAR}-12-31T16:30:00Z`));
		try {
			const out = await call(BASIC);
			expect(out.notes[0]).toEqual({
				id: "calendar",
				title: `${LATEST_YEAR + 1}'s rules aren't in Petawang yet`,
				sentence: `This uses ${LATEST_YEAR}'s rules, so your ${LATEST_YEAR + 1} payslip may differ.`,
			});
		} finally {
			vi.useRealTimers();
		}
	});

	it("notes, as the page does, when the calendar has passed the latest rules", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date(`${LATEST_YEAR + 1}-03-01T00:00:00+08:00`));
		try {
			const out = await call(BASIC);
			expect(out.rulesYear).toBe(LATEST_YEAR);
			expect(out.notes[0].id).toBe("calendar");
			expect(out.notes[0].title).toBe(
				`${LATEST_YEAR + 1}'s rules aren't in Petawang yet`,
			);
		} finally {
			vi.useRealTimers();
		}
	});

	it("leaves SKBBK in by default, and out when asked", async () => {
		// Under SOCSO's ceiling, so the basis line is about LINDUNG 24 Jam.
		const args = { ...BASIC, gross: 5000 };
		const details = { ...SINGLE, salary: 500000 };
		const on = await call(args);
		expect(on.options).toEqual({ skbbk: true, zakat: false, wife: false });
		// The note is about the months before it began, which only 2026 has.
		expect(on.notes.map((note) => note.id)).not.toContain("skbbk");
		const began = await call({ ...args, year: 2026 });
		expect(began.notes.map((note) => note.id)).toContain("skbbk");
		const off = await call({ ...args, skbbk: false });
		expect(off.options.skbbk).toBe(false);
		expect(figuresOf(off)).toEqual(
			figuresFrom(details, { ...DEFAULT_OPTIONS, skbbk: false }),
		);
		expect(off.socso.sen).toBeLessThan(on.socso.sen);
		expect(off.socso.basis).toBe("LINDUNG 24 Jam not included");
		expect(off.notes.map((note) => note.id)).not.toContain("skbbk");
	});

	it("gives the LINDUNG 24 Jam part of SOCSO, 0 when it's out", async () => {
		const args = {
			gross: 7500,
			age: 30,
			status: "married",
			spouse: "working",
			kids: 1,
		};
		const on = await call(args);
		const off = await call({ ...args, skbbk: false });
		expect(on.socso.skbbk.sen).toBe(on.socso.sen - off.socso.sen);
		expect(on.socso.skbbk).toEqual({ sen: 4465, text: formatRinggit(4465) });
		expect(off.socso.skbbk).toEqual({ sen: 0, text: formatRinggit(0) });
	});

	it("reports SKBBK as not applied for a year without it", async () => {
		const out = await call({ ...BASIC, year: 2025 });
		expect(out.options.skbbk).toBe(false);
		expect(out.socso.skbbk.sen).toBe(0);
		const off = await call({ ...BASIC, year: 2025, skbbk: false });
		expect(off.options).toEqual(out.options);
		// The link keeps the person's choice, as the page does, though 2025 doesn't apply it.
		const choice = (link: string | null) => {
			if (link === null) throw new Error("no link");
			const read = readLink(new URL(link).hash);
			if (read.kind !== "values") throw new Error(`no values: ${read.kind}`);
			return read.values.skbbk;
		};
		expect(choice(out.link)).toBe(true);
		expect(choice(off.link)).toBe(false);
	});

	it("works out zakat only when asked, labelled as information, with PPZ as its source", async () => {
		const without = await call(BASIC);
		expect("zakat" in without).toBe(false);
		expect(without.sources.map((source) => source.id)).not.toContain("ppz");

		const out = await call({ ...BASIC, zakat: true });
		const z = breakdown(SINGLE, { ...DEFAULT_OPTIONS, zakat: true }).zakat;
		if (!z) throw new Error("no zakat");
		expect(out.zakat?.heading).toBe("Zakat, for information");
		// Above the nisab and under the tax: no "none" line and no over-the-tax line.
		expect(z.reasons).toEqual([]);
		expect(z.notRefunded).toBe(0);
		expect(out.zakat).toEqual({
			...zakatCard(z, salaryEn.BREAKDOWN.zakat, ZAKAT_FOR.en, {}),
			// PPZ hasn't announced 2027's nisab, so the tool says whose it uses.
			nisabNote: salaryEn.nisabNote(z.nisab, 2026, LATEST_YEAR),
		});
		// Information only: the take-home is the same with it or without.
		expect(out.takeHome).toEqual(without.takeHome);
		expect(out.sources.at(-1)).toMatchObject({
			id: "ppz",
			publisher: PPZ_SOURCE.publisher,
			href: PPZ_SOURCE.href,
		});

		const low = await call({
			gross: 2000,
			age: 30,
			status: "single",
			zakat: true,
		});
		const lowZ = breakdown(
			{ salary: 200000, otherPay: [], age: 30, status: "single", children: 0 },
			{ ...DEFAULT_OPTIONS, zakat: true },
		).zakat;
		if (!lowZ) throw new Error("no zakat");
		expect(low.zakat?.reasons).toEqual(["below-nisab"]);
		expect(low.zakat).toEqual({
			nisabNote: salaryEn.nisabNote(lowZ.nisab, 2026, LATEST_YEAR),
			...zakatCard(lowZ, salaryEn.BREAKDOWN.zakat, ZAKAT_FOR.en, {
				basis: salaryEn.zakatNoneBasis(lowZ.counted, lowZ.nisab, 2026),
			}),
		});

		// Over 60, so no EPF, and PCB is less than the zakat: the part above the tax isn't refunded.
		const over = await call({
			gross: 3900,
			age: 61,
			status: "single",
			zakat: true,
		});
		const overZ = breakdown(
			{ salary: 390000, otherPay: [], age: 61, status: "single", children: 0 },
			{ ...DEFAULT_OPTIONS, zakat: true },
		).zakat;
		if (!overZ) throw new Error("no zakat");
		expect(overZ.reasons).toEqual([]);
		expect(overZ.notRefunded).toBeGreaterThan(0);
		expect(over.zakat).toEqual({
			nisabNote: salaryEn.nisabNote(overZ.nisab, 2026, LATEST_YEAR),
			...zakatCard(overZ, salaryEn.BREAKDOWN.zakat, ZAKAT_FOR.en, {
				overTax: salaryEn.BREAKDOWN.zakat.overTax,
			}),
		});
	});

	it("counts PPZ's deduction for a wife only when asked, and only for someone married", async () => {
		const married = {
			gross: 9000,
			age: 35,
			status: "married",
			spouse: "not-working",
			kids: 2,
			zakat: true,
		};
		const details: Details = {
			salary: 900000,
			otherPay: [],
			age: 35,
			status: "married-spouse-not-working",
			children: 2,
		};
		const without = await call(married);
		const withWife = await call({ ...married, wife: true });
		expect(withWife.options.wife).toBe(true);
		expect(figuresOf(withWife)).toEqual(
			figuresFrom(details, {
				...DEFAULT_OPTIONS,
				zakat: true,
				wifeDeduction: true,
			}),
		);
		expect(withWife.zakat?.annual.sen).toBeLessThan(
			without.zakat?.annual.sen ?? 0,
		);
		// false is allowed for anyone: it changes nothing.
		const single = await call({ ...BASIC, zakat: true, wife: false });
		expect(single.options.wife).toBe(false);
	});
});

describe("what every result says about itself", () => {
	it("gives the figures first, then what goes with them, then the working", async () => {
		expect(Object.keys(await call({ ...BASIC, zakat: true }))).toEqual([
			"takeHome",
			"grossSalary",
			"otherPay",
			"totalPay",
			"epf",
			"socso",
			"eis",
			"pcb",
			"totalDeductions",
			"employerCost",
			"employer",
			"warnings",
			"link",
			"assumptions",
			"notAdvice",
			"zakat",
			"rulesYear",
			"requestedYear",
			"options",
			"notes",
			"sources",
			"language",
		]);
	});

	it.each([
		[
			"en",
			[
				"The same salary every month, January to December.",
				"No allowances, overtime or commission, and no bonus.",
				"A private-sector job with one employer.",
				"PCB may turn out lower once your reliefs are counted when you file.",
			],
			"It isn't financial advice",
		],
		[
			"ms",
			[
				"Gaji yang sama setiap bulan, Januari hingga Disember.",
				"Tanpa elaun, bayaran kerja lebih masa, komisen atau bonus.",
				"Pekerjaan sektor swasta dengan seorang majikan.",
				"Cukai anda mungkin lebih rendah selepas pelepasan dituntut dalam borang cukai.",
			],
			"Ini bukan nasihat kewangan",
		],
	])(
		"gives what it assumes and that it isn't advice (%s)",
		async (language, assumptions, notAdvice) => {
			const out = await call({ ...BASIC, language });
			expect(out.assumptions).toEqual(assumptions);
			expect(out.notAdvice).toContain(notAdvice);
		},
	);
});

describe("the link in every result (#239)", () => {
	/** What the Salary page opens from a link: its values, with the page's defaults for the rest. */
	function opened(link: string): { details: Details; options: Options } {
		const hash = link.slice(link.indexOf("#"));
		const read = readLink(hash);
		if (read.kind !== "values") throw new Error(`no values: ${read.kind}`);
		expect(read.notes).toEqual({ unusable: false, askedYear: null });
		const { values } = read;
		if (
			values.salary === null ||
			values.age === null ||
			values.status === null ||
			values.status === "married"
		)
			throw new Error("a required value is missing");
		return {
			details: {
				salary: values.salary,
				otherPay: [],
				age: values.age,
				status: values.status,
				children: values.children ?? 0,
			},
			options: {
				year: (values.year ?? LATEST_YEAR) as Year,
				skbbk: values.skbbk ?? true,
				zakat: values.zakat ?? false,
				wifeDeduction: values.wifeDeduction ?? false,
			},
		};
	}

	it.each<[string, Record<string, unknown>]>([
		["the basic case", BASIC],
		[
			"sen, a published year and SKBBK out",
			{
				gross: "8123.45",
				age: 47,
				status: "divorced-or-widowed",
				kids: 3,
				year: 2025,
				skbbk: false,
			},
		],
		[
			"married with zakat and the wife's deduction",
			{
				gross: 12000,
				age: 41,
				status: "married",
				spouse: "not-working",
				kids: 1,
				zakat: true,
				wife: true,
			},
		],
		["a published year without SKBBK", { ...BASIC, year: 2025 }],
		["a year Petawang doesn't have", { ...BASIC, year: LATEST_YEAR + 1 }],
		[
			"Malay",
			{ ...BASIC, status: "married", spouse: "working", language: "ms" },
		],
	])("opens the same figures on the page: %s", async (_, args) => {
		const out = await call(args);
		const page = args.language === "ms" ? "/go/ms/salary#" : "/go/salary#";
		expect(out.warnings.filter((w) => w.id !== "year-not-available")).toEqual(
			[],
		);
		if (out.link === null) throw new Error("no link");
		expect(out.link.startsWith(`${ORIGIN}${page}`)).toBe(true);
		const { details, options } = opened(out.link);
		expect(options.year).toBe(out.rulesYear);
		// The page keeps the choice for a year without SKBBK, but doesn't apply it.
		expect(options.skbbk && yearFacts(options.year).hasSkbbk).toBe(
			out.options.skbbk,
		);
		expect(options.zakat).toBe(out.options.zakat);
		expect(options.wifeDeduction).toBe(out.options.wife);
		expect(figuresFrom(details, options)).toEqual(figuresOf(out));
	});
});

describe("the full breakdown in Malay (#239)", () => {
	it("gives notes, reasons, the zakat working and sources from the Malay wording", async () => {
		const args = {
			gross: 25000,
			age: 62,
			status: "single",
			zakat: true,
			language: "ms",
		};
		const details: Details = {
			salary: 2500000,
			otherPay: [],
			age: 62,
			status: "single",
			children: 0,
		};
		const options = { ...DEFAULT_OPTIONS, zakat: true };
		const out = await call(args);
		const b = breakdown(details, options);
		expect(out.language).toBe("ms");
		expect(out.epf.basis).toBe(salaryMs.epfBasis(b));
		expect(out.socso.basis).toBe(salaryMs.socsoBasis(b, options));
		expect(out.eis.basis).toBe(salaryMs.eisBasis(b, LATEST_YEAR));
		expect(out.pcb.basis).toBe(salaryMs.pcbBasis(b, LATEST_YEAR));
		expect(out.notes).toEqual(salaryMs.notes(b, options, LATEST_YEAR));
		expect(out.zakat?.heading).toBe("Zakat, untuk makluman");
		expect(out.zakat?.explanation).toBe(salaryMs.BREAKDOWN.zakat.explanation);
		expect(out.sources.map((source) => source.publisher)).toEqual(
			["epf", "perkeso", "lhdn", "ppz"].map((id) =>
				siteMs.sourcePublisher(id as "epf"),
			),
		);
		expect(out.sources[0].publisher).toBe("KWSP");
		expect(out.sources.map((source) => source.title)).toEqual(
			out.sources.map((source) =>
				siteMs.sourceTitle(source.id as "epf", LATEST_YEAR),
			),
		);
		// The figures, codes and links don't change with the language.
		const english = await call({ ...args, language: "en" });
		expect(figuresOf(out)).toEqual(figuresOf(english));
		expect(out.epf.reasons).toEqual(english.epf.reasons);
		expect(out.notes.map((note) => note.id)).toEqual(
			english.notes.map((note) => note.id),
		);
		expect(out.sources.map((source) => source.href)).toEqual(
			english.sources.map((source) => source.href),
		);
		expect(english.sources.map((source) => source.title)).toEqual(
			english.sources.map((source) =>
				siteEn.sourceTitle(source.id as "epf", LATEST_YEAR),
			),
		);
		expect(out.link?.replace("/go/ms/", "/go/")).toBe(english.link);
	});

	it("says why there's no zakat below the nisab in Malay", async () => {
		const out = await call({
			gross: 2000,
			age: 30,
			status: "single",
			zakat: true,
			language: "ms",
		});
		const z = breakdown(
			{ salary: 200000, otherPay: [], age: 30, status: "single", children: 0 },
			{ ...DEFAULT_OPTIONS, zakat: true },
		).zakat;
		if (!z) throw new Error("no zakat");
		expect(z.reasons).toEqual(["below-nisab"]);
		expect(out.zakat?.basis).toBe(
			salaryMs.zakatNoneBasis(z.counted, z.nisab, 2026),
		);
		expect(out.zakat).toEqual({
			...zakatCard(z, salaryMs.BREAKDOWN.zakat, ZAKAT_FOR.ms, {
				basis: salaryMs.zakatNoneBasis(z.counted, z.nisab, 2026),
			}),
			nisabNote: salaryMs.nisabNote(z.nisab, 2026, LATEST_YEAR),
		});
	});

	it("notes a year Petawang doesn't have in Malay", async () => {
		const later = await call({
			...BASIC,
			year: LATEST_YEAR + 1,
			language: "ms",
		});
		expect(later.notes[0]).toEqual({
			id: "calendar",
			title: `Peraturan tahun ${LATEST_YEAR + 1} belum ada dalam Petawang`,
			sentence: `Pecahan ini menggunakan peraturan tahun ${LATEST_YEAR}, jadi slip gaji anda bagi ${LATEST_YEAR + 1} mungkin berbeza.`,
		});
		const earlier = await call({ ...BASIC, year: 2019, language: "ms" });
		expect(earlier.notes[0]).toEqual({
			id: "earlier-year",
			title: toolMs.YEAR_NOTE.earlier(2019, LATEST_YEAR),
		});
		expect(earlier.warnings).toEqual([
			{
				id: "year-not-available",
				text: toolMs.YEAR_NOTE.earlier(2019, LATEST_YEAR),
			},
		]);
		expect(later.warnings).toEqual([
			{
				id: "year-not-available",
				text: `Peraturan tahun ${LATEST_YEAR + 1} belum ada dalam Petawang. Pecahan ini menggunakan peraturan tahun ${LATEST_YEAR}, jadi slip gaji anda bagi ${LATEST_YEAR + 1} mungkin berbeza.`,
			},
		]);
	});

	it("answers in English when no language is asked", async () => {
		const out = await call(BASIC);
		expect(out.language).toBe("en");
		expect(out.link?.startsWith(`${ORIGIN}/go/salary#`)).toBe(true);
		expect(out.epf.basis).toBe(
			salaryEn.epfBasis(breakdown(SINGLE, DEFAULT_OPTIONS)),
		);
	});
});
