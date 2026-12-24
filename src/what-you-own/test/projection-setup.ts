// Tests only (#316): projections on What you own, their words, saved items and rows, for
// projection-cases.tsx and rate-cases.tsx.

import { screen, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, vi } from "vitest";
import { formatRinggit } from "#/design-system";
import { norm, read } from "#/design-system/test/text";
import { shownAmount } from "#/projection";
import { clear, salaryStorageKey } from "#/salary/storage";
import { clearSimulator } from "#/simulator/storage";
import { inEnglish } from "#/site/test/in-english";
import { visit as openPage } from "#/site/test/visit";
import type { Item, ValueItem } from "../index";
import { entryProjection, savedSettings } from "../projections";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "../storage";

/** A figure as its cell shows it, and the note that says what it rests on (#525). */
export type Shown = [figure: string, basis: string];

/** The words a language's run expects, typed from the copy. */
export interface ProjectionWords {
	path: string;
	listHeading: string;
	save: string;
	edit: (name: string, value: string) => string;
	/** Kind names, as the list shows them (copy §9). */
	names: Record<"asnb" | "th" | "prs" | "fd" | "epf", string>;
	/** Copy §5 and §25. */
	atRange: (low: string, high: string, basis: string) => Shown;
	atOwn: (amount: string, rate: string) => Shown;
	atDeposit: (amount: string, rate: string) => Shown;
	/** A record's range whose ends round alike: one figure (CR438-1, a draft). */
	atOne: (amount: string, basis: string) => Shown;
	/** Rounded below RM1,000: "less than RM 1,000", on a record or at the person's rate (CR438-1). */
	atLess: (basis: string) => Shown;
	atLessOwn: (rate: string) => Shown;
	/** Past the cap in today's money (§25). */
	beyond: string;
	beyondNote: string;
	basis: {
		asnb: string;
		asnbClassB: string;
		th: string;
		sspn: string;
		bank: string;
		epf: string;
	};
	/** In place of a figure, with no age saved or the retirement age reached (#525). */
	needsAge: string;
	reached: string;
	needsRate: (age: number) => string;
	needsDepositRate: (age: number) => string;
	latest: { asnb: string; th: string; sspn: string };
	/** ASB's latest line on a Class B entry: before zakat (QA316-3). */
	latestClassB: string;
	below: (rate: string, inflation: string) => string;
	belowRecord: (rate: string, inflation: string) => string;
	/** EPF's i-Simpan past its yearly limit, counted up to it (#445). */
	epfYearCap: string;
	epfMinimum: string;
	uses: (age: number) => string;
	/** The link to the Simulator, where the retirement age is set (CR317-8). */
	changeAge: string;
	/** After it: what "in today's money" means (PM316-1). */
	todaysMoney: string;
	noAge: string;
	noAgeLink: string;
	ageReached: (age: number, retire: number) => string;
	/** The age from EPF's form, without one on Salary (CR316-7). */
	ageReachedEpf: (age: number, retire: number) => string;
	epfNoSalary: string;
	/** EPF with i-Invest units entered: they aren't projected (#438, a draft). */
	epfInvest: string;
	/** The form (copy §10.1 to §10.3, §25). */
	ownRate: string;
	ownRateHelp: string;
	ownRateHelpRecord: (basis: string) => string;
	backToRecord: string;
	classB: string;
	classBHelp: string;
	yes: string;
	no: string;
	rateMarket: string;
	rateScheme: string;
}

export const named = (text: string) => (name: string) =>
	norm(name) === norm(text);

export const kept = () =>
	JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
		version: number;
		items: Record<string, unknown>[];
	} | null;

export const BANK: ValueItem = {
	id: 4,
	kind: "bank",
	name: "",
	asAt: "2026-12",
	value: 800_000,
};

/** Each kind's entry as saved, by id: a scheme of each kind, a market item, a deposit and a house. */
export const ITEMS: Item[] = [
	{ id: 1, kind: "asnb", name: "", asAt: "2026-12", value: 2_000_000 },
	{ id: 2, kind: "th", name: "", asAt: "2026-12", value: 1_000_000 },
	{ id: 3, kind: "sspn", name: "", asAt: "2026-12", value: 500_000 },
	BANK,
	{ id: 5, kind: "prs", name: "", asAt: "2026-12", value: 1_500_000 },
	{ id: 6, kind: "fd", name: "", asAt: "2026-12", value: 3_000_000, rate: 385 },
	{ id: 7, kind: "property", name: "", asAt: "2026-12", value: 50_000_000 },
	{
		id: 8,
		kind: "epf",
		name: "",
		asAt: "2026-12",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
		enteredOn: "2026-12-01",
	},
];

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

/**
 * An entry's figures as the page works them out, formatted as shown: today's money and ringgit of
 * 2056, to RM1,000 (#438, as Your map's W1).
 */
export function figures(item: Item, years = 30) {
	const settings = savedSettings();
	const p = entryProjection(item, settings, years);
	if (p?.state !== "projected") throw new Error(`${item.kind} isn't projected`);
	const f = (sen: number) => formatRinggit(shownAmount(sen), { whole: true });
	const { low, median, high } = p.projection;
	return {
		low: f(low.todaysMoney),
		median: f(median.todaysMoney),
		high: f(high.todaysMoney),
		lowYear: f(low.ringgitOfTheYear),
		medianYear: f(median.ringgitOfTheYear),
		highYear: f(high.ringgitOfTheYear),
	};
}

/** The page's own parts in the language of `W`. Call it in a `describe`, which then has its clean-up. */
export function projectionSetup(W: ProjectionWords) {
	const behaviour = inEnglish(W.path);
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
	const list = () => screen.getByRole("region", { name: W.listHeading });
	const rowOf = (kind: string) =>
		list().querySelector(`[data-row][data-kind="${kind}"]`) as HTMLElement;
	const row = (kind: string) => read(rowOf(kind));
	/** A row's figure in its cell, and what it rests on among its notes (#525). */
	const shows = (kind: string, [figure, basis]: Shown) => {
		expect(
			read(rowOf(kind).querySelector('[data-line="projection"]')),
			kind,
		).toBe(norm(figure));
		expect(read(rowOf(kind).querySelector('[data-line="basis"]')), kind).toBe(
			norm(basis),
		);
	};
	const sheet = () => screen.getByRole("dialog");
	async function edit(
		user: ReturnType<typeof userEvent.setup>,
		name: string,
		value: string,
	) {
		await user.click(
			screen.getByRole("button", { name: named(W.edit(name, value)) }),
		);
		return sheet();
	}
	const rateBox = (form: HTMLElement) =>
		within(form).getByRole("textbox", { name: W.ownRate });

	return { behaviour, visit, list, rowOf, row, shows, sheet, edit, rateBox };
}
