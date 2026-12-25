// Each What you own entry at the retirement age (#316; spec #306 stories 61 to 65; decision #278;
// ADR-0003 as amended 2026-12-12): which basis an entry projects on, and its projection, from
// src/projection/item.ts. Figures and codes only; the screen supplies every word.
//
// - EPF: EPF's dividend record (conventional or Syariah, Salary's saved option), on the total of
//   its accounts, with the voluntary contribution a month and, with a salary saved, the EPF
//   contributions from it each year to the retirement age, all 12 months into the accounts, under
//   the latest rules in law, the salary held at today's buying power (ADR-0007's working).
// - ASNB: ASB's record (Class B: after zakat); Tabung Haji, SSPN: their own; a bank account: BNM's
//   average savings rates (src/projection/schemes.ts).
// - A fixed deposit: its own rate (#315), to maturity and then as renewed at the same rate (decision
//   #278, 4): the same rate all the way. Without a rate, it waits for one.
// - Unit trusts, PRS, shares, gold, other investments: only the person's own rate; without one,
//   nothing is projected and no rate is suggested (decision #278, 6).
// - Property, vehicles, other things: not projected.
// The person's own rate replaces any record (decision #278, 7).

import {
	type Details,
	isComplete,
	LATEST_YEAR,
	type Sen,
	type Year,
} from "#/breakdown";
import { EPF_STOPS_AT_AGE } from "#/breakdown/details";
import { epfContributionsAt, type Savings } from "#/projection";
import { DIVIDEND_SCENARIOS, INFLATION_BP } from "#/projection/data";
import {
	epfAdditions,
	type ItemProjection,
	projectItem,
	type Rates,
	RETIREMENT_AGE_DEFAULT,
	yearsTo,
} from "#/projection/item";
import {
	ASNB_CLASS_B_RANGE,
	SCHEME_RECORDS,
	type Scheme,
} from "#/projection/schemes";
import { shownDetails } from "#/salary/shown";
import { loadSimulator } from "#/simulator/storage";
import { countedValue } from "./calculate";
import { pastYearLimit, voluntaryYearCap } from "./epf";
import {
	type EpfItem,
	type Item,
	isEpfItem,
	isMarketKind,
	isRecordKind,
	type Kind,
} from "./index";

/** The published record an entry's range comes from. */
export type RecordName = "epf" | Scheme;

/** What an entry is projected on. */
export type Basis =
	| { basis: "record"; record: RecordName; classB: boolean }
	| { basis: "own"; rate: number }
	| { basis: "deposit"; rate: number };

export type EntryProjection =
	| {
			state: "projected";
			on: Basis;
			projection: ItemProjection;
			/** EPF only: whether contributions from a saved salary are in it. */
			withSalary: boolean;
			/** EPF only: whether its voluntary amount was counted only up to EPF's yearly limit (#445). */
			yearCapped: boolean;
	  }
	/** A market item without the person's rate, or a deposit without its rate: no projection. */
	| { state: "needs-rate" };

/** Where the age projections use comes from: Salary's saved details, or EPF's form without them. */
export type AgeFrom = "salary" | "epf";

/** What every entry's projection shares: from Salary's saved details, and the defaults. */
export interface ProjectionSettings {
	/** The person's age, whole years; null with none saved. */
	age: number | null;
	/** Where `age` comes from; null with none. */
	ageFrom: AgeFrom | null;
	/** 60 until the Simulator changes it (ADR-0011). */
	retirementAge: number;
	/** Basis points: Petawang's average of DOSM's yearly rates, until the Simulator changes it. */
	inflation: number;
	/** EPF's dividend record. */
	savings: Savings;
	/** Salary's saved details, for EPF's contributions; null with none. */
	details: Details | null;
	/** The rules year for EPF's contributions: the latest in law. */
	rulesYear: Year;
}

/**
 * The settings from Salary's saved details: what's saved, never a prefilled link's unsaved details,
 * as What you own keeps what's saved (`savedAge`). The retirement age is the Simulator's as saved
 * (#317; spec #306 story 61), 60 until it's changed there. Inflation stays Petawang's average of
 * DOSM's yearly rates: the Simulator's inflation is a what-if figure, never brought back here
 * (ADR-0011).
 */
export function savedSettings(): ProjectionSettings {
	const { saved } = shownDetails();
	const kept = saved.kind === "empty" ? null : saved.saved;
	const input = kept
		? {
				salary: kept.salary,
				otherPay: kept.otherPay,
				age: kept.age,
				status: kept.status,
				children: kept.children,
			}
		: null;
	const age = kept?.age ?? null;
	return {
		age,
		ageFrom: age === null ? null : "salary",
		retirementAge: loadSimulator().settings.retire ?? RETIREMENT_AGE_DEFAULT,
		inflation: INFLATION_BP,
		savings: kept?.savingsType ?? "conventional",
		details: input && isComplete(input) ? input : null,
		rulesYear: LATEST_YEAR,
	};
}

/**
 * Without an age saved on Salary, the age EPF's form was given (story 27; decision #280, 12:
 * "items that don't depend on salary still project"; CR316-7). With no salary saved there are no
 * salary contributions, so EPF's row says so (`withSalary` false). Salary's age always wins.
 */
export function withEpfAge(
	settings: ProjectionSettings,
	items: readonly Item[],
): ProjectionSettings {
	if (settings.age !== null) return settings;
	const typed = items.find(isEpfItem)?.age;
	return typed === undefined || !Number.isInteger(typed)
		? settings
		: { ...settings, age: typed, ageFrom: "epf" };
}

/** The years to the retirement age, or null: no age saved, or it has reached the retirement age. */
export const projectionYears = (settings: ProjectionSettings) =>
	yearsTo(settings.age, settings.retirementAge);

/** Whether an entry of this kind is ever projected: not property, vehicles or other things. */
export const isProjectable = (kind: Kind) =>
	isRecordKind(kind) || isMarketKind(kind) || kind === "fd";

/** The basis an entry projects on, or null when it waits for a rate (or is never projected). */
export function basisOf(item: Item): Basis | null {
	if (item.kind === "fd")
		return "rate" in item && item.rate !== undefined
			? { basis: "deposit", rate: item.rate }
			: null;
	const own = "ownRate" in item ? item.ownRate : undefined;
	if (own !== undefined && isProjectable(item.kind))
		return { basis: "own", rate: own };
	if (!isRecordKind(item.kind)) return null;
	return {
		basis: "record",
		record: item.kind,
		classB: item.kind === "asnb" && "classB" in item && item.classB === true,
	};
}

/** The range a record gives, for the settings' EPF savings and an ASNB entry's Class B. */
export function rangeFor(
	record: RecordName,
	classB: boolean,
	savings: Savings,
) {
	if (record === "epf") return DIVIDEND_SCENARIOS[savings];
	if (record === "asnb" && classB) return ASNB_CLASS_B_RANGE;
	return SCHEME_RECORDS[record].range;
}

/**
 * EPF's contributions from the saved salary, each year from the person's age to the retirement
 * age: employee and employer, all 12 months, in today's money. None without a salary saved.
 */
export function epfYearly(
	settings: ProjectionSettings,
	years: number,
): Sen[] | null {
	const { details, age, rulesYear } = settings;
	if (details === null || age === null) return null;
	return Array.from({ length: years }, (_, i) => {
		const { employee, employer } = epfContributionsAt(
			details,
			age + i,
			rulesYear,
			12,
		);
		return employee + employer;
	});
}

/**
 * One entry at the retirement age, or null when it's never projected (things). `years` comes from
 * `projectionYears`; `yearly` is EPF's from `epfYearly`, worked out once for the page.
 */
export function entryProjection(
	item: Item,
	settings: ProjectionSettings,
	years: number,
	yearly: readonly Sen[] | null = null,
): EntryProjection | null {
	if (!isProjectable(item.kind)) return null;
	const on = basisOf(item);
	if (on === null) return { state: "needs-rate" };
	const rates: Rates =
		on.basis === "record"
			? {
					basis: "record",
					range: rangeFor(on.record, on.classB, settings.savings),
				}
			: { basis: "own", rate: on.rate };
	const epf: EpfItem | null = isEpfItem(item) ? item : null;
	const monthly = epf?.monthly ?? 0;
	const age = settings.age ?? 0;
	// Any route but i-Topup counts up to EPF's yearly limit; the entry is never blocked (#445).
	const route = epf?.route;
	return {
		state: "projected",
		on,
		projection: projectItem({
			now: countedValue(item),
			// EPF's voluntary amount goes in through its years, so it stops at 75 (CR317-1).
			yearly: epf
				? epfAdditions(yearly, monthly, age, years, voluntaryYearCap(route))
				: [],
			rates,
			years,
			inflation: settings.inflation,
		}),
		withSalary: epf !== null && yearly !== null,
		yearCapped:
			epf !== null && pastYearLimit(monthly, route) && age < EPF_STOPS_AT_AGE,
	};
}

/** Each entry's projection, and what they share (#316). */
export interface ProjectionPlan {
	settings: ProjectionSettings;
	/** Whole years to the retirement age, or null: no age saved, or it's reached. */
	years: number | null;
	/** By item id: null for things, or with no years. */
	entries: ReadonlyMap<number, EntryProjection | null>;
}

/**
 * Works out every entry's projection once, EPF's salary contributions once too: What you own's
 * page, and Your map's EPF tile for What you own's EPF figure (CR421-5), so the two can't drift.
 */
export function projectionPlan(
	items: readonly Item[],
	saved: ProjectionSettings,
): ProjectionPlan {
	// Without Salary's age, EPF's form's (CR316-7).
	const settings = withEpfAge(saved, items);
	const years = projectionYears(settings);
	const yearly = years === null ? null : epfYearly(settings, years);
	return {
		settings,
		years,
		entries: new Map(
			items.map((item) => [
				item.id,
				years === null ? null : entryProjection(item, settings, years, yearly),
			]),
		),
	};
}
