/// <reference path="./json-pick.d.ts" />
// Loads the research data files (docs/research/data) and shapes them into per-year config.
// The data files are the source; nothing here restates a table. They're bundled at build time,
// by named import so only the keys used here ship (not the files' notes, sources or provenance).

import {
	bands as eisBands,
	wageCeilingRm as eisCeilingRm,
} from "../../docs/research/data/eis-2025.json";
import { rows as partARows } from "../../docs/research/data/epf-third-schedule-2025-10-partA.json";
import { rows as partERows } from "../../docs/research/data/epf-third-schedule-2025-10-partE.json";
import {
	table1 as pcb2025Table,
	taxFreeAllowances as taxFree2025,
} from "../../docs/research/data/pcb-spec-2025.json";
import {
	table1 as pcb2026Table,
	taxFreeAllowances as taxFree2026,
} from "../../docs/research/data/pcb-spec-2026.json";
import {
	table1 as pcb2027Table,
	taxFreeAllowances as taxFree2027,
} from "../../docs/research/data/pcb-spec-2027.json";
import {
	bands as socso2025Bands,
	wageCeiling as socso2025Ceiling,
} from "../../docs/research/data/socso-act4-2025.json";
import { wageCeiling as socso2026Ceiling } from "../../docs/research/data/socso-act4-2026.json";
// Phase 1 only: phases 2 and 3 start in 2028 and 2031, so they stay out of the bundle.
import {
	bands as socso2026Phase1Bands,
	effectiveFrom as socso2026Phase1From,
} from "../../docs/research/data/socso-act4-2026.json?pick=phases.0";
// The day the opt-out from LINDUNG 24 Jam closed for local employees: the 2026 period that has it.
import { optOutWindowCloses as lindungOptOutCloses } from "../../docs/research/data/socso-config.json?pick=years.2026.periods.2.nonEmploymentInjury.keyDates";
import { historicalNisabRM } from "../../docs/research/data/zakat-wp.json";
import { rm, type Sen } from "./money";

import type { Year } from "./years";

export { isYear, LATEST_YEAR, YEARS, type Year } from "./years";

/** One EPF Third Schedule row, in sen: [from, to, employer, employee]. */
export interface EpfRow {
	from: Sen;
	to: Sen;
	employer: Sen;
	employee: Sen;
}

function epfRows(rows: (number | null)[][]): EpfRow[] {
	return rows.map(([from, to, employer, employee]) => ({
		from: rm(from ?? 0),
		to: rm(to ?? 0),
		employer: rm(employer ?? 0),
		employee: rm(employee ?? 0),
	}));
}

export const EPF_PART_A = epfRows(partARows as (number | null)[][]);
export const EPF_PART_E = epfRows(partERows as (number | null)[][]);

export interface SocsoBand {
	above: Sen;
	upTo: Sen | null;
	assumedWage: Sen;
	first: Record<string, number>;
	second: Record<string, number>;
}

interface RawSocsoBand {
	wageAbove: number | null;
	wageUpTo: number | null;
	assumedMonthlyWage: number;
	firstCategory: Record<string, number>;
	secondCategory: Record<string, number>;
}

function socsoBands(bands: RawSocsoBand[]): SocsoBand[] {
	return bands.map((b) => ({
		above: rm(b.wageAbove ?? 0),
		upTo: b.wageUpTo === null ? null : rm(b.wageUpTo),
		assumedWage: rm(b.assumedMonthlyWage),
		first: b.firstCategory,
		second: b.secondCategory,
	}));
}

export const SOCSO_2025 = socsoBands(socso2025Bands as RawSocsoBand[]);
// Phase 1 of LINDUNG 24 Jam (SKBBK), which runs to 31 May 2028. Under N1 it applies to all of 2026.
export const SOCSO_2026 = socsoBands(socso2026Phase1Bands as RawSocsoBand[]);
/** The day LINDUNG 24 Jam (SKBBK) began, as YYYY-MM-DD: Phase 1's start. */
export const LINDUNG_24_JAM_FROM: string = socso2026Phase1From;
/** The last day local employees could opt out of LINDUNG 24 Jam, as YYYY-MM-DD. */
export const LINDUNG_24_JAM_OPT_OUT_CLOSED: string = lindungOptOutCloses;

export interface EisBand {
	above: Sen;
	upTo: Sen | null;
	assumedWage: Sen;
	employee: Sen;
	employer: Sen;
}

export const EIS_BANDS: EisBand[] = eisBands.map((b) => ({
	above: rm(b.wageExceedsRm),
	upTo: b.wageNotExceedsRm === null ? null : rm(b.wageNotExceedsRm),
	assumedWage: rm(b.assumedMonthlyWageRm),
	employee: b.employeeSen,
	employer: b.employerSen,
}));

export interface TaxRow {
	M: Sen;
	rateBp: number;
	B: { 1: Sen; 2: Sen; 3: Sen };
}

interface RawTaxRow {
	M: number;
	R: number;
	B: { category1: number; category2: number; category3: number };
}

function taxRows(rows: RawTaxRow[]): TaxRow[] {
	return rows.map((r) => ({
		M: rm(r.M),
		rateBp: Math.round(r.R * 10000),
		B: { 1: rm(r.B.category1), 2: rm(r.B.category2), 3: rm(r.B.category3) },
	}));
}

export const PCB_TABLE_1 = {
	2025: taxRows(pcb2025Table as RawTaxRow[]),
	2026: taxRows(pcb2026Table as RawTaxRow[]),
	2027: taxRows(pcb2027Table as RawTaxRow[]),
};

// Published nisab per haul year (the object also holds a "$comment" string).
const nisab = historicalNisabRM as unknown as Record<string, number>;

export interface YearConfig {
	year: Year;
	epfWageFloor: Sen;
	epfRelief: Sen;
	selfRelief: Sen;
	spouseRelief: Sen;
	childRelief: Sen;
	socso: SocsoBand[];
	/** Whether this year's SOCSO table includes LINDUNG 24 Jam (SKBBK). */
	hasSkbbk: boolean;
	/** SOCSO stops rising above this wage. */
	socsoCeiling: Sen;
	/** EIS stops rising above this wage. */
	eisCeiling: Sen;
	taxTable: TaxRow[];
	/** What a month's allowance can be before any of it is taxed: LHDN's yearly limits ÷ 12. */
	taxFreeMonthly: { travel: Sen; childcare: Sen };
	zakatNisab: Sen;
	/**
	 * The year PPZ announced that nisab for. PPZ announces a year's around February, and its own
	 * calculator keeps the last one until then, so early in a year it's the year before's.
	 */
	nisabFrom: Year;
	zakatSelf: Sen;
	zakatWife: Sen;
	zakatChild: Sen;
}

const taxFreeMonthly = (file: {
	travelAnnualRm: number;
	childcareAnnualRm: number;
}) => ({
	travel: rm(file.travelAnnualRm) / 12,
	childcare: rm(file.childcareAnnualRm) / 12,
});

const BASE = {
	epfWageFloor: rm(1700),
	epfRelief: rm(4000),
	selfRelief: rm(9000),
	spouseRelief: rm(4000),
	childRelief: rm(2000),
	zakatSelf: rm(12000),
	zakatWife: rm(5000),
	zakatChild: rm(2000),
};

export const CONFIG: Readonly<Record<Year, Readonly<YearConfig>>> =
	Object.freeze({
		2025: Object.freeze({
			year: 2025,
			...BASE,
			socso: SOCSO_2025,
			hasSkbbk: false,
			socsoCeiling: rm(socso2025Ceiling),
			eisCeiling: rm(eisCeilingRm),
			taxTable: PCB_TABLE_1[2025],
			taxFreeMonthly: taxFreeMonthly(taxFree2025),
			zakatNisab: rm(nisab["2025"]),
			nisabFrom: 2025,
		}),
		2026: Object.freeze({
			year: 2026,
			...BASE,
			socso: SOCSO_2026,
			hasSkbbk: true,
			socsoCeiling: rm(socso2026Ceiling),
			eisCeiling: rm(eisCeilingRm),
			taxTable: PCB_TABLE_1[2026],
			taxFreeMonthly: taxFreeMonthly(taxFree2026),
			zakatNisab: rm(nisab["2026"]),
			nisabFrom: 2026,
		}),
		// The Finance Act 2026 (Act 890) and LHDN's 2027 PCB table. EPF, SOCSO and EIS are 2026's.
		2027: Object.freeze({
			year: 2027,
			...BASE,
			selfRelief: rm(12000),
			socso: SOCSO_2026,
			hasSkbbk: true,
			socsoCeiling: rm(socso2026Ceiling),
			eisCeiling: rm(eisCeilingRm),
			taxTable: PCB_TABLE_1[2027],
			taxFreeMonthly: taxFreeMonthly(taxFree2027),
			zakatNisab: rm(nisab["2027"]),
			nisabFrom: 2026,
		}),
	});
