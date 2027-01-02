// Tax relief: each year's relief list (#325, spec #305 "Relief list (per-year data)", decision
// #293). The figures (caps, sub-limits, TP1 items, legal references, sources) come from the year
// files Salary reads, docs/research/data/tax-ya<year>.json; nothing here restates one. What this
// adds, per year, is which reliefs the page lists and where (main tile or "Other reliefs", in
// order), which wording each uses (./wording.ts), the kinds each asks for, and where a kind moved
// to in that year. A new year is a new file and a new list below; a new or changed relief is a
// row. Money is whole sen.

import {
	residentBrackets as brackets2025,
	giftDeductions as gifts2025,
	legalSources as legalSources2025,
	rebates as rebates2025,
	reliefSources as reliefSources2025,
	reliefs as reliefs2025,
} from "../../docs/research/data/tax-ya2025.json";
import {
	residentBrackets as brackets2026,
	giftDeductions as gifts2026,
	legalSources as legalSources2026,
	rebates as rebates2026,
	reliefSources as reliefSources2026,
	reliefs as reliefs2026,
} from "../../docs/research/data/tax-ya2026.json";
import {
	residentBrackets as brackets2027,
	giftDeductions as gifts2027,
	legalSources as legalSources2027,
	rebates as rebates2027,
	reliefSources as reliefSources2027,
	reliefs as reliefs2027,
} from "../../docs/research/data/tax-ya2027.json";
import { rm, type Sen } from "../breakdown/money";
import { YEARS, type Year } from "../breakdown/years";
import type { Lang } from "../site/language";
import type { HousePrice, ReliefId } from "./ids";
import type {
	DonationChoiceId,
	HintFacts,
	KindId,
	ReliefWords,
	TextId,
} from "./wording";
import { TAX_WORDS } from "./words";

/**
 * Where the page lists a relief (#293): a main tile, under "Other reliefs", or only on a
 * Commitments line's row (a first home's loan interest, #331), never in the add sheet.
 */
export type Tier = "main" | "other" | "line";

/**
 * How a relief is entered: an amount, a yes or no (a fixed relief), a donation's choice, or from a
 * Commitments line only (#331), with that line's own limit (`firstHomeCap`).
 */
export type Input = "amount" | "yesNo" | "donation" | "line";

export { RELIEF_IDS, type ReliefId } from "./ids";

/** A string in each page language. */
export type Text = { readonly [L in Lang]: string };

/** A kind a relief asks for, with its sub-limit, if it has one of its own. */
export interface Kind {
	id: KindId;
	/** Its sub-limit within the relief's, or null where only the relief's limit applies. */
	cap: Sen | null;
	/** Its full name for the add sheet, with its limit where it has one. */
	name: Text;
	/** A short name, with no limit, for lines that say the limit themselves (Limits used). */
	short: Text;
}

/** One of the donation tile's choices (#293). */
export interface DonationChoice {
	id: DonationChoiceId;
	/** The share of income it's limited to, in basis points (1000 is 10%), or null for no limit. */
	shareOfIncomeBp: number | null;
	legalRef: string;
	name: Text;
}

/** One relief in a year's list. */
export interface Relief {
	id: ReliefId;
	/** The year file's relief its figures come from, or null for donations (its `giftDeductions`). */
	dataId: string | null;
	tier: Tier;
	/** Its place within its tier, from 1. */
	order: number;
	input: Input;
	/** Its limit for the year, or null where it has none of its own (donations). */
	cap: Sen | null;
	/** A second limit it can use once its own is full: voluntary EPF into life insurance's (s.49). */
	overflow: { into: ReliefId; cap: Sen } | null;
	kinds: readonly Kind[];
	choices: readonly DonationChoice[];
	/**
	 * Form TP1's item for it, or null where TP1 has none: donations, which only count when you
	 * file, and a disabled person's relief, which PCB counts without TP1 (`inPcbWithoutTp1`).
	 * Don't read null as "PCB never counts it".
	 */
	tp1Item: string | null;
	/**
	 * True where PCB counts it whether or not TP1 is given: the disabled self and spouse reliefs,
	 * which the employer adds as Du and Su (the year file's `mtd.treatment` "mandatoryAdditional").
	 * A calculation keyed on TP1 mustn't turn these into a refund.
	 */
	inPcbWithoutTp1: boolean;
	legalRef: string;
	name: Text;
	hint: Text;
	note: Text | null;
	/** The yes answer, for a relief entered as yes or no. */
	answer: Text | null;
}

/** A year's list, and where a kind entered in another year counts in this one. */
export interface YearReliefs {
	year: Year;
	reliefs: readonly Relief[];
	/** Where the year's figures come from, from the year file: the law first, then LHDN's and MOF's documents. */
	sources: readonly string[];
	/**
	 * A kind that moved to another relief in this year (e.g. a course moving from lifestyle to
	 * education), by kind id: an entry made under the old relief counts under the new one.
	 */
	kindMoves: Readonly<Partial<Record<KindId, ReliefId>>>;
}

// --- The year files -------------------------------------------------------------------------

interface RawRelief {
	id: string;
	capRm: number | null;
	subCaps: { id: string; capRm: number | null }[];
	mtd: { treatment: string; tp1Item: string | null };
	legalRef: string;
	validUntilYa?: number;
	/** LINDUNG 24 Jam's own limit, beside the SOCSO and EIS relief's, from 2027. */
	nonEmploymentInjury?: { capRm: number };
}

interface RawGifts {
	sharedCap: {
		rateOfAggregateIncome: number;
		appliesTo: string[];
		legalRef: string;
	};
	uncapped: string[];
}

interface RawBracket {
	fromExclusive: number;
	rate: number;
	taxAtLowerBound: number;
}

/** The year file's own rebate (s.6A(2)(a)): its amount, and the chargeable income it applies up to. */
interface RawRebates {
	individual: { amountRm: number };
	chargeableIncomeThresholdRm: number;
}

interface YearFile {
	reliefs: RawRelief[];
	brackets: RawBracket[];
	rebates: RawRebates;
	gifts: RawGifts;
	/** The spouse rebate's amount, in ringgit (s.6A(2)(b), (c)). */
	spouseRebateRm: number;
	/** The chargeable income the RM400 rebates stop above, in ringgit (s.6A(2)). */
	rebateThresholdRm: number;
	/** The law: the Act, and the Finance Act that changed it. */
	legalSources: string[];
	/** LHDN's and MOF's documents for the year's reliefs. */
	reliefSources: string[];
}

const FILES: Record<Year, YearFile> = {
	2025: {
		reliefs: reliefs2025,
		brackets: brackets2025,
		rebates: rebates2025,
		gifts: gifts2025,
		spouseRebateRm: rebates2025.spouse.amountRm,
		rebateThresholdRm: rebates2025.chargeableIncomeThresholdRm,
		legalSources: legalSources2025,
		reliefSources: reliefSources2025,
	},
	2026: {
		reliefs: reliefs2026,
		brackets: brackets2026,
		rebates: rebates2026,
		gifts: gifts2026,
		spouseRebateRm: rebates2026.spouse.amountRm,
		rebateThresholdRm: rebates2026.chargeableIncomeThresholdRm,
		legalSources: legalSources2026,
		reliefSources: reliefSources2026,
	},
	2027: {
		reliefs: reliefs2027,
		brackets: brackets2027,
		rebates: rebates2027,
		gifts: gifts2027,
		spouseRebateRm: rebates2027.spouse.amountRm,
		rebateThresholdRm: rebates2027.chargeableIncomeThresholdRm,
		legalSources: legalSources2027,
		reliefSources: reliefSources2027,
	},
};

/** A year file's relief, by id. Exported for the build test. */
export function fileRelief(year: Year, id: string): RawRelief | undefined {
	return FILES[year].reliefs.find((r) => r.id === id);
}

/** One row of a year's resident tax rates, from the year file, in sen and basis points. */
export interface TaxBracket {
	/** The row's lower bound, exclusive. */
	above: Sen;
	rateBp: number;
	taxAtLowerBound: Sen;
}

/**
 * A year's resident tax rates, before the RM400 rebates (s.6A(2)): for "How this is worked out"
 * (#329), which shows the tax at the year's rates and the rebates apart. The tax itself is Salary's
 * `annualTax()`, whose PCB table has the rebate inside.
 */
export const taxBrackets = (year: Year): TaxBracket[] =>
	FILES[year].brackets.map((b) => ({
		above: rm(b.fromExclusive),
		rateBp: Math.round(b.rate * 10_000),
		taxAtLowerBound: rm(b.taxAtLowerBound),
	}));

/**
 * The year's spouse rebate (s.6A(2)(b), (c)): RM400 at chargeable income of RM35,000 or less,
 * where a deduction under s.47(1) or (2) is allowed, alimony's included (the year file's
 * `rebates.spouse`, confirmed in tax-relief-lhdn-check.md). Salary's PCB table has it for a spouse
 * at home only; an alimony payer's shows only in the year's tax (CR328-3).
 */
export const spouseRebate = (year: Year): Sen => rm(FILES[year].spouseRebateRm);

/** The chargeable income the RM400 rebates stop above (s.6A(2)): RM35,000 in each year. */
export const rebateThreshold = (year: Year): Sen =>
	rm(FILES[year].rebateThresholdRm);

/**
 * A year's own rebate (ITA s.6A(2)(a)), from the year file: its amount, and the chargeable income
 * it applies up to, inclusive. "How tax relief works" (#334) names both, and works its example near
 * that line out from them. The tax itself is Salary's `annualTax()`, whose PCB table has it inside.
 */
export const selfRebate = (year: Year): { amount: Sen; upTo: Sen } => ({
	amount: rm(FILES[year].rebates.individual.amountRm),
	upTo: rm(FILES[year].rebates.chargeableIncomeThresholdRm),
});

// --- Each year's list -----------------------------------------------------------------------

/** One row of a year's list: which relief, from which of the file's, and how it's worded. */
interface Row {
	id: ReliefId;
	/** The file's relief id; null for donations. */
	from: string | null;
	text: TextId;
	input?: Input;
	kinds?: readonly KindId[];
	/** The file's relief whose limit it can also use (voluntary EPF). */
	overflowInto?: ReliefId;
}

const MEDICAL_KINDS: readonly KindId[] = [
	"seriousDisease",
	"fertility",
	"vaccination",
	"dental",
	"checkupMentalHealthTests",
	"learningDisabilityChild",
];
const PARENTS_KINDS: readonly KindId[] = [
	"parentsCare",
	"parentsFullCheckupVaccination",
];
const COURSE_KINDS: readonly KindId[] = [
	"courseLawTechnical",
	"coursePostgraduate",
	"upskilling",
];

/** A first home's loan interest (#331): asked on a house loan's row, never in the add sheet. */
const FIRST_HOME: Row = {
	id: "firstHomeLoanInterest",
	from: "firstHomeLoanInterest",
	text: "firstHomeLoanInterest",
	input: "line",
};

/** What a year's page lists: its main tiles, "Other reliefs", and those on a Commitments line. */
interface Rows {
	main: readonly Row[];
	other: readonly Row[];
	line: readonly Row[];
}

const ROWS_2026: Rows = {
	main: [
		{ id: "medical", from: "medical", text: "medical", kinds: MEDICAL_KINDS },
		{
			id: "parentsMedical",
			from: "parentsMedical",
			text: "parentsMedical",
			kinds: PARENTS_KINDS,
		},
		{
			id: "educationSelf",
			from: "educationSelf",
			text: "educationSelf",
			kinds: COURSE_KINDS,
		},
		{ id: "lifestyle", from: "lifestyle", text: "lifestyle" },
		{ id: "sports", from: "sports", text: "sports" },
		{ id: "childcare", from: "childcare", text: "childcareWithCareCentres" },
		{
			id: "lifeInsurance",
			from: "lifeInsurance",
			text: "lifeInsuranceWithChild",
		},
		{
			id: "educationMedicalInsurance",
			from: "educationMedicalInsurance",
			text: "educationMedicalInsurance",
		},
		{ id: "sspn", from: "sspn", text: "sspn" },
		{
			id: "prsDeferredAnnuity",
			from: "prsDeferredAnnuity",
			text: "prsDeferredAnnuity",
		},
		{
			id: "voluntaryEpf",
			from: "epf",
			text: "voluntaryEpf",
			overflowInto: "lifeInsurance",
		},
		{ id: "donations", from: null, text: "donations", input: "donation" },
	],
	other: [
		{
			id: "disabledSelf",
			from: "disabledSelf",
			text: "disabledSelf",
			input: "yesNo",
		},
		{
			id: "disabledSpouse",
			from: "disabledSpouse",
			text: "disabledSpouse",
			input: "yesNo",
		},
		{
			id: "supportingEquipment",
			from: "supportingEquipment",
			text: "supportingEquipment",
		},
		{ id: "breastfeeding", from: "breastfeeding", text: "breastfeeding" },
		{
			id: "evChargingCompost",
			from: "evChargingCompost",
			text: "evCompostGrinderCctv",
		},
		{
			id: "tourismAdmission",
			from: "tourismAdmission",
			text: "tourismAdmission",
		},
		{ id: "alimony", from: "spouse", text: "alimony" },
	],
	line: [FIRST_HOME],
};

/**
 * The year before's rows with what a Finance Act changed: a new row in place of the old one, or
 * null for a relief it ended.
 */
const withChanges = (
	rows: readonly Row[],
	changes: Partial<Record<ReliefId, Row | null>>,
): Row[] =>
	rows.flatMap((row) => {
		const change = changes[row.id];
		return change === undefined ? [row] : change === null ? [] : [change];
	});

/**
 * Each year's main tiles (12), "Other reliefs", in the page's order (#293), and the reliefs asked
 * only on a Commitments line (#331).
 */
const ROWS: Record<Year, Rows> = {
	2025: {
		main: [
			{ id: "medical", from: "medical", text: "medical", kinds: MEDICAL_KINDS },
			{
				id: "parentsMedical",
				from: "parentsMedical",
				text: "parentsMedical",
				kinds: PARENTS_KINDS,
			},
			{
				id: "educationSelf",
				from: "educationSelf",
				text: "educationSelf",
				kinds: COURSE_KINDS,
			},
			{ id: "lifestyle", from: "lifestyle", text: "lifestyle" },
			{ id: "sports", from: "sports", text: "sports" },
			{ id: "childcare", from: "childcare", text: "childcareTaskaTadika" },
			{
				id: "lifeInsurance",
				from: "lifeInsurance",
				text: "lifeInsuranceSelfSpouse",
			},
			{
				id: "educationMedicalInsurance",
				from: "educationMedicalInsurance",
				text: "educationMedicalInsurance",
			},
			{ id: "sspn", from: "sspn", text: "sspn" },
			{
				id: "prsDeferredAnnuity",
				from: "prsDeferredAnnuity",
				text: "prsDeferredAnnuity",
			},
			{
				id: "voluntaryEpf",
				from: "epf",
				text: "voluntaryEpf",
				overflowInto: "lifeInsurance",
			},
			{ id: "donations", from: null, text: "donations", input: "donation" },
		],
		other: [
			{
				id: "disabledSelf",
				from: "disabledSelf",
				text: "disabledSelf",
				input: "yesNo",
			},
			{
				id: "disabledSpouse",
				from: "disabledSpouse",
				text: "disabledSpouse",
				input: "yesNo",
			},
			{
				id: "supportingEquipment",
				from: "supportingEquipment",
				text: "supportingEquipment",
			},
			{ id: "breastfeeding", from: "breastfeeding", text: "breastfeeding" },
			{ id: "evChargingCompost", from: "evChargingCompost", text: "evCompost" },
			{ id: "alimony", from: "spouse", text: "alimony" },
		],
		line: [FIRST_HOME],
	},
	2026: ROWS_2026,
	// The Finance Act 2026 (Act 890), s.6.
	2027: {
		main: withChanges(ROWS_2026.main, {
			medical: {
				id: "medical",
				from: "medical",
				text: "healthCosts",
				kinds: [...MEDICAL_KINDS, "postnatalCare", "breastfeedingEquipment"],
			},
			educationSelf: {
				id: "educationSelf",
				from: "educationSelf",
				text: "educationWithClasses",
				kinds: ["recognisedCourse", "upskilling", "otherCourses"],
			},
			lifestyle: {
				id: "lifestyle",
				from: "lifestyle",
				text: "lifestyleWithPets",
			},
			sports: {
				id: "sports",
				from: "sports",
				text: "sportsWithShoes",
				kinds: ["sportsActivities", "sportsShoes"],
			},
		}),
		// Breastfeeding equipment is now a kind of health cost.
		other: withChanges(ROWS_2026.other, { breastfeeding: null }),
		line: ROWS_2026.line,
	},
};

/**
 * Kinds that moved to another relief, by the year they moved in. None so far: 2027's new kinds
 * are entered afresh, as each year keeps its own entries.
 */
const KIND_MOVES: Record<Year, Partial<Record<KindId, ReliefId>>> = {
	2025: {},
	2026: {},
	2027: {},
};

// --- Building it ----------------------------------------------------------------------------

const inEach = (pick: (lang: Lang) => string): Text => ({
	en: pick("en"),
	ms: pick("ms"),
});

/** A string, or a function of the given facts, in each language. */
function say<A extends unknown[]>(
	pick: (lang: Lang) => string | ((...args: A) => string) | undefined,
	...args: A
): Text | null {
	if (pick("en") === undefined) return null;
	return inEach((lang) => {
		const words = pick(lang);
		if (words === undefined) throw new Error(`No ${lang} words`);
		return typeof words === "function" ? words(...args) : words;
	});
}

function need<T>(value: T | null | undefined, what: string): T {
	if (value === null || value === undefined) throw new Error(what);
	return value;
}

/** The ITA section a gift line names: "s.44(6) approved institution or fund" is "s.44(6)". */
const section = (line: string) => line.split(" ")[0];

function donationChoices(gifts: RawGifts): DonationChoice[] {
	const shared = gifts.sharedCap;
	const bp = Math.round(shared.rateOfAggregateIncome * 10_000);
	return [
		{
			id: "approvedBody",
			shareOfIncomeBp: bp,
			legalRef: `ITA ${shared.appliesTo.map(section).join(", ")}; ${shared.legalRef}`,
			name: inEach((lang) =>
				TAX_WORDS[lang].DONATION_CHOICES.approvedBody(bp / 100),
			),
		},
		{
			id: "government",
			shareOfIncomeBp: null,
			legalRef: `ITA ${section(need(gifts.uncapped[0], "No uncapped gift"))}`,
			name: inEach((lang) => TAX_WORDS[lang].DONATION_CHOICES.government),
		},
	];
}

function build(year: Year): YearReliefs {
	const file = FILES[year];
	const relief = (row: Row, tier: Tier, order: number): Relief => {
		const raw =
			row.from === null
				? null
				: need(
						fileRelief(year, row.from),
						`${row.from} isn't in ${year}'s file`,
					);
		const cap = raw?.capRm == null ? null : rm(raw.capRm);
		const overflow = row.overflowInto
			? {
					into: row.overflowInto,
					cap: rm(
						need(
							fileRelief(year, row.overflowInto)?.capRm,
							`${row.overflowInto} has no cap in ${year}`,
						),
					),
				}
			: null;
		const facts: HintFacts = {
			year,
			cap: cap ?? 0,
			overflowCap: overflow?.cap ?? 0,
		};
		const kinds = (row.kinds ?? []).map((id): Kind => {
			const sub = raw?.subCaps.find((s) => s.id === id);
			const kindCap = sub?.capRm == null ? null : rm(sub.capRm);
			return {
				id,
				cap: kindCap,
				name: inEach((lang) => {
					const words = TAX_WORDS[lang].KINDS[id].name;
					return typeof words === "function"
						? words(need(kindCap, `${id} says a limit but has none in ${year}`))
						: words;
				}),
				short: inEach((lang) => TAX_WORDS[lang].KINDS[id].short),
			};
		});
		const gifts = row.from === null ? file.gifts : null;
		const text = (lang: Lang): ReliefWords => TAX_WORDS[lang].RELIEFS[row.text];
		return {
			id: row.id,
			dataId: row.from,
			tier,
			order,
			input: row.input ?? "amount",
			cap,
			overflow,
			kinds,
			choices: gifts ? donationChoices(gifts) : [],
			tp1Item: raw?.mtd.tp1Item ?? null,
			inPcbWithoutTp1: raw?.mtd.treatment === "mandatoryAdditional",
			legalRef: raw
				? raw.legalRef
				: `ITA ${section(need(gifts?.sharedCap.appliesTo[0], "No gift section"))}`,
			name: inEach((lang) => text(lang).name),
			hint: need(
				say((lang) => text(lang).hint, facts),
				`${row.text} has no hint`,
			),
			note: say((lang) => text(lang).note),
			answer: say((lang) => text(lang).answer),
		};
	};
	const rows = ROWS[year];
	return {
		year,
		reliefs: [
			...rows.main.map((row, i) => relief(row, "main", i + 1)),
			...rows.other.map((row, i) => relief(row, "other", i + 1)),
			...rows.line.map((row, i) => relief(row, "line", i + 1)),
		],
		sources: [...file.legalSources, ...file.reliefSources],
		kindMoves: KIND_MOVES[year],
	};
}

/** Each offered year's relief list, main tiles first, each tier in the page's order. */
export const RELIEF_LISTS: Readonly<Record<Year, YearReliefs>> = Object.freeze(
	Object.fromEntries(YEARS.map((year) => [year, build(year)])) as Record<
		Year,
		YearReliefs
	>,
);

/** The reliefs the page lists for a year. */
export const reliefsFor = (year: Year): readonly Relief[] =>
	RELIEF_LISTS[year].reliefs;

/** A year's relief by id, or undefined where it isn't a relief that year. */
export const reliefFor = (year: Year, id: ReliefId): Relief | undefined =>
	RELIEF_LISTS[year].reliefs.find((r) => r.id === id);

/** Where a year's figures come from (the year file's sources, the law first), for the page's sources. */
export const sourcesFor = (year: Year): readonly string[] =>
	RELIEF_LISTS[year].sources;

// --- A first home's loan interest (#331) -----------------------------------------------------

/** The year file's sub-limit for each price band with a relief (s.46B(2)(a)). */
const PRICE_SUB_CAPS: Record<Exclude<HousePrice, "high">, string> = {
	low: "homeUpTo500k",
	mid: "home500kTo750k",
};

/**
 * A first home's loan interest limit for a year by the price in the sale and purchase agreement,
 * from the year file: RM7,000 up to RM500,000, RM5,000 for RM500,001 to RM750,000; null above
 * RM750,000, which has no relief, or in a year with no such relief.
 */
export function firstHomeCap(year: Year, price: HousePrice): Sen | null {
	if (price === "high" || !reliefFor(year, "firstHomeLoanInterest"))
		return null;
	const sub = fileRelief(year, "firstHomeLoanInterest")?.subCaps.find(
		(s) => s.id === PRICE_SUB_CAPS[price],
	);
	return sub?.capRm == null ? null : rm(sub.capRm);
}

/**
 * The first day a first home's sale and purchase agreement can be signed for the relief, by year:
 * 1 January 2025. A constant here, checked against ITA s.46B(1): the year file has the date only
 * in the relief's free-text `note`, with nothing structured to read (CR331-3). The window's end
 * isn't shown (copy §6.3).
 */
export const FIRST_HOME_SIGNED_FROM: Record<Year, string> = {
	2025: "2025-01-01",
	2026: "2025-01-01",
	2027: "2025-01-01",
};
