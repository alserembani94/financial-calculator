// Tests only (#317): the Simulator's words, saved items and figures, for page-cases.tsx and
// what-if-cases.tsx.

import { screen } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { formatRinggit, type Sen } from "#/design-system";
import { norm, read } from "#/design-system/test/text";
import { shownAmount } from "#/projection";
import { clear, salaryStorageKey } from "#/salary/storage";
import { describeInEnglish, inEnglish } from "#/site/test/in-english";
import { visit as openPage } from "#/site/test/visit";
import type { Item } from "#/what-you-own/index";
import { savedSettings, withEpfAge } from "#/what-you-own/projections";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "#/what-you-own/storage";
import {
	SIMULATOR_DEFAULTS,
	type Simulated,
	type SimulatorSettings,
	simulate,
	type WhatIfs,
} from "../project";
import { clearSimulator, simulatorStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface PageWords {
	path: string;
	heading: string;
	intro: string;
	privacy: string;
	settings: string;
	retire: string;
	retireHelp: (age: number) => string;
	retireError: string;
	raise: string;
	raiseHelp: string;
	raiseNote: string;
	inflation: string;
	inflationHelp: string;
	/** The fold with DOSM's sources (#526). */
	sources: string;
	rules: string;
	at: (age: number) => string;
	range: (low: string, high: string) => string;
	nominal: (amount: string, year: number) => string;
	/** At the cap (#438, drafts): before the figure, and ringgit of the year past it. */
	moreThan: string;
	nominalBeyond: (year: number) => string;
	/** The note under the chart when a figure stops at the cap (§27). */
	beyond: string;
	/** Low, middle and high all at the cap, said once under the chart and in the table (PM438-1). */
	chartBeyond: string;
	/** Rounded below RM1,000 (CR438-1, drafts): before the figure, and ringgit of the year. */
	lessThan: string;
	nominalLess: (year: number) => string;
	count: (n: number, fromSalary: boolean) => string;
	skipped: string;
	fromZero: string;
	fromZeroLink: string;
	chart: (age: number) => string;
	end: (age: number) => string;
	key: string;
	keyAlso: string;
	key55: string;
	keyTiers: string;
	also: string;
	benchmarkSource: string;
	benchmarks: [string, string, string];
	epfAlone: (low: string, high: string) => string;
	yourMap: (low: string, high: string) => string;
	yourMapNone: string;
	notAbove: string;
	before55: (at55: string, at60: string) => string;
	benchmarkOnly60: string;
	above75: string;
	tableCaption: string;
	columns: [string, string, string, string];
	estimate: string;
	noSalary: { title: string; line: string; noAge: string; button: string };
	blocked: string;
	newer: string;
	/** #318: the amount to compare with, what-ifs and what's in it. */
	compare: string;
	compareHelp: string;
	compareError: string;
	compareRemove: string;
	compareLine: (amount: string) => string;
	reached: (age: number) => string;
	notReached: (age: number) => string;
	reachedNow: (age: number) => string;
	yourAmount: string;
	yourAmountAbove: string;
	keyCompare: string;
	keyCompareAbove: string;
	reset: string;
	allOff: string;
	parts: {
		heading: string;
		include: (name: string) => string;
		/** The table's columns (#527). */
		columns: { include: string; now: string; at: (age: number) => string };
		monthly: (amount: string) => string;
		extra: (amount: string) => string;
		/** An entry's middle estimate rounded below RM1,000 (CR438-1), and at the cap (#438). */
		less: string;
		beyond: string;
		/** In the estimate's place, with no rate to project at. */
		noRate: string;
		/** EPF with i-Invest units entered: not projected (#438, What you own's draft). */
		epfInvest: string;
		out: string;
		epfBasis: string;
		bankBasis: string;
		whatIf: (rate: string) => string;
		noRecord: string;
		/** Under the table: the things on What you own, by name (#527). */
		notProjected: (names: string) => string;
		/** On an SSPN entry: what it's usually for (#451). */
		sspn: string;
		edit: string;
		editLabel: (name: string) => string;
		tryOther: string;
		tryOtherLabel: (name: string) => string;
		extraLabel: string;
		rateLabel: string;
		note: string;
		extraError: (most: string) => string;
		rateError: (min: string, max: string) => string;
		/** What you own's line for EPF Konvensional below 2.50% (§25). */
		epfMinimum: string;
		/** What you own's line for voluntary contributions past EPF's yearly limit (§19). */
		yearLimit: (yearly: string) => string;
		/** What you own's line for voluntary contributions counted only up to that limit (#445). */
		epfYearCap: string;
		names: { epf: string; bank: string; house: string; unitTrust: string };
	};
	/** Words a goal-seeking or signalling line would use (ADR-0011): none may be on the page. */
	forbidden: RegExp;
	/** The Malay run: the English strings from the wording modules found in a text (none, it expects). */
	englishIn?: (text: string) => string[];
}

export const named = (text: string) => (name: string) =>
	norm(name) === norm(text);

/** A field's description as it reads, spaces made plain. */
export const described = (element: HTMLElement) =>
	norm(
		(element.getAttribute("aria-describedby") ?? "")
			.split(" ")
			.map((id) => document.getElementById(id)?.textContent ?? "")
			.join(" "),
	);

export const EPF: Item = {
	id: 8,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
	enteredOn: "2026-12-01",
};

export const BANK: Item = {
	id: 4,
	kind: "bank",
	name: "",
	asAt: "2026-12",
	value: 800_000,
};

export const HOUSE: Item = {
	id: 7,
	kind: "property",
	name: "",
	asAt: "2026-12",
	value: 50_000_000,
};

export const own = (items: readonly Item[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 5, items }),
	);

/** RM 5,000.00 a month, single, at `age`. */
export const saveSalary = (age = 30) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500_000,
			age,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-12-01",
		}),
	);

export const keepSettings = (settings: Record<string, unknown>) =>
	localStorage.setItem(simulatorStorageKey, JSON.stringify(settings));

export const kept = () =>
	JSON.parse(localStorage.getItem(simulatorStorageKey) ?? "null") as Record<
		string,
		unknown
	> | null;

/** The page's figures, worked out as it works them. */
export function expected(
	settings: Partial<SimulatorSettings> = {},
	whatIfs: WhatIfs = {},
): Simulated {
	const base = savedSettings();
	const items =
		(
			JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "{}") as {
				items?: Item[];
			}
		).items ?? [];
	const person = withEpfAge(base, items);
	const result = simulate(
		{
			items,
			age: person.age,
			details: person.details,
			savings: person.savings,
			rulesYear: person.rulesYear,
			year: 2026,
		},
		{ ...SIMULATOR_DEFAULTS, ...settings },
		whatIfs,
	);
	if (result.state !== "projected") throw new Error(result.state);
	return result;
}

/** An amount as the page shows a projection: to RM1,000, whole ringgit (Your map's W1). */
export const f = (sen: Sen) => formatRinggit(shownAmount(sen), { whole: true });

/** The page's own parts in the language of `W`. Call it in a `describe`, which then has its clean-up. */
export function pageSetup(W: PageWords) {
	const behaviour = inEnglish(W.path);
	const behaviours = describeInEnglish(W.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		clear();
		clearWhatYouOwn();
		clearSimulator();
		localStorage.clear();
	});
	const visit = () => openPage(W.path);
	const field = (label: string) =>
		screen.getByRole("textbox", { name: named(label) });
	const page = () => read(document.querySelector("main"));
	/** The card with the figures by age, on its own since #526. */
	const byAge = () => screen.getByRole("region", { name: W.tableCaption });
	const result = () =>
		document.querySelector('[data-result="projected"]') as HTMLElement | null;

	return { behaviour, behaviours, visit, field, page, byAge, result };
}
