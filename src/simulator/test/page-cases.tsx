// Tests only (#317): the Simulator, on the whole page in one language: the settings with their help
// and DOSM's dated references, the total at the retirement age in today's money with its range and
// ringgit of that year and what it adds up, the chart with EPF's own dotted line and the table by
// age, EPF's benchmarks only at 60, as marks beside EPF's line and set against Your map's figure (the
// reason line otherwise), EPF at 55 and 60 when retiring earlier, contributions stopping at 75, the
// age that isn't above the retirement age, the no-salary and no-age prompts, EPF from the salary
// alone, and the settings kept on the device (only those changed; a newer build's record with its
// own note). Nothing to project, which a saved salary no longer reaches, is ../project.test.ts's. SimulatorScreen.test.tsx runs it in English and .ms.test.tsx in Malay, each with every
// expected word typed from docs/research/what-you-own-copy.md (§11, §12 and §27's drafts), never
// imported from the wording modules. The figures come from ../project.ts, whose arithmetic
// ../project.test.ts checks.

import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { formatRinggit, type Sen } from "#/design-system";
import { norm, read } from "#/design-system/test/text";
import { arrive, dropUnsaved, readUnsaved } from "#/prefill/unsaved";
import { projection, shownAmount } from "#/projection";
import { PROJECTION_MAX } from "#/projection/item";
import { shownDetails } from "#/salary/shown";
import { clear, salaryStorageKey } from "#/salary/storage";
import { describeInEnglish, inEnglish } from "#/site/test/in-english";
import { visit as openPage } from "#/site/test/visit";
import type { Item } from "#/what-you-own/index";
import { savedSettings, withEpfAge } from "#/what-you-own/projections";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "#/what-you-own/storage";
import { MEDIAN_WAGE } from "../data";
import {
	reachedAt,
	SIMULATOR_DEFAULTS,
	type Simulated,
	type SimulatorSettings,
	simulate,
	type WhatIfs,
} from "../project";
import { clearSimulator, simulatorStorageKey } from "../storage";
import { allowedOut } from "./guards";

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

const named = (text: string) => (name: string) => norm(name) === norm(text);
/** A field's description as it reads, spaces made plain. */
const described = (element: HTMLElement) =>
	norm(
		(element.getAttribute("aria-describedby") ?? "")
			.split(" ")
			.map((id) => document.getElementById(id)?.textContent ?? "")
			.join(" "),
	);

const EPF: Item = {
	id: 8,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 0 },
	enteredOn: "2026-12-01",
};
const BANK: Item = {
	id: 4,
	kind: "bank",
	name: "",
	asAt: "2026-12",
	value: 800_000,
};
/** ASB at the most an entry takes, RM 100,000,000.00, for the cap (#438). */
const BIG: Item = {
	id: 1,
	kind: "asnb",
	name: "",
	asAt: "2026-12",
	value: 10_000_000_000,
};
const HOUSE: Item = {
	id: 7,
	kind: "property",
	name: "",
	asAt: "2026-12",
	value: 50_000_000,
};
const own = (items: readonly Item[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 5, items }),
	);
/** RM 5,000.00 a month, single, at `age`. */
const saveSalary = (age = 30) =>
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
const keepSettings = (settings: Record<string, unknown>) =>
	localStorage.setItem(simulatorStorageKey, JSON.stringify(settings));
const kept = () =>
	JSON.parse(localStorage.getItem(simulatorStorageKey) ?? "null") as Record<
		string,
		unknown
	> | null;

/** The page's figures, worked out as it works them. */
function expected(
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
const f = (sen: Sen) => formatRinggit(shownAmount(sen), { whole: true });

export function pageCases(W: PageWords) {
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

	describe(`${W.path}: the Simulator (#317)`, () => {
		it("shows the settings, the total at 60 with its range, the chart, EPF's benchmarks and the table by age", async () => {
			saveSalary();
			own([EPF, BANK, HOUSE]);
			const { container } = await visit();
			const r = expected();
			expect(page()).toContain(norm(W.intro));
			expect(page()).toContain(norm(W.privacy));

			const settings = screen.getByRole("region", { name: W.settings });
			expect(field(W.retire)).toHaveValue("60");
			expect(described(field(W.retire))).toBe(norm(W.retireHelp(30)));
			// The rise starts at the inflation rate (owner, 2026-12-14), so no buying-power note.
			expect(field(W.raise)).toHaveValue("1.77%");
			expect(described(field(W.raise))).toBe(norm(W.raiseHelp));
			expect(read(settings)).not.toContain(norm(W.raiseNote));
			expect(field(W.inflation)).toHaveValue("1.77%");
			expect(described(field(W.inflation))).toBe(norm(W.inflationHelp));
			// With the estimate line under the chart, whose assumptions they are (#526).
			expect(read(result())).toContain(norm(`${W.rules} ${W.estimate}`));
			// What's in it straight after the chart, at every width (#526).
			expect(
				within(screen.getByRole("main"))
					.getAllByRole("heading", { level: 2 })
					.map((heading) => norm(heading.textContent)),
			).toEqual(
				[
					W.settings,
					W.at(60),
					W.chart(60),
					W.parts.heading,
					W.benchmarkSource,
					W.tableCaption,
				].map(norm),
			);

			const figure = screen.getByRole("region", { name: W.at(60) });
			expect(
				figure.querySelector('[data-figure="total"]')?.getAttribute("data-sen"),
			).toBe(String(shownAmount(r.at.median)));
			expect(read(figure)).toContain(norm(f(r.at.median)));
			expect(read(figure)).toContain(norm(W.range(f(r.at.low), f(r.at.high))));
			expect(read(figure)).toContain(
				norm(W.nominal(f(r.ringgitOfTheYear.median), 2056)),
			);
			// What the total adds up: EPF and the bank account; the house isn't projected (PM317-4).
			expect(read(figure)).toContain(norm(`${W.count(2, false)} ${W.skipped}`));

			const card = screen.getByRole("region", { name: W.chart(60) });
			expect(within(card).getByRole("img", { name: W.chart(60) })).toBeTruthy();
			// The axis is drawn for sight only; its words are the chart's.
			expect(norm(card.textContent ?? "")).toContain(norm(W.end(60)));
			for (const key of [W.key, W.keyAlso, W.key55, W.keyTiers])
				expect(read(card)).toContain(norm(key));
			const benchmarks = screen.getByRole("region", {
				name: W.benchmarkSource,
			});
			for (const name of W.benchmarks) expect(read(benchmarks)).toContain(name);
			const epf = r.epf;
			if (!epf) throw new Error("no EPF");
			expect(read(benchmarks)).toContain(
				norm(W.epfAlone(f(epf.at.low), f(epf.at.high))),
			);
			// EPF on its own is its own dotted line, and the tiers are short marks at 60 beside it,
			// their labels in a column of their own, never across the total (PM317-1, QA317-2).
			expect(card.querySelector('[data-line="also"]')).not.toBeNull();
			expect(card.querySelectorAll("[data-tier-mark]")).toHaveLength(3);
			expect(
				card.querySelectorAll("[data-tier-gutter] [data-tier-label]"),
			).toHaveLength(3);
			expect(read(card)).toContain(norm(`${W.also} ${f(epf.path[30] ?? 0)}`));
			// What the tiers are set against: Your map's EPF retirement savings, as Your map shows it.
			const map = projection(
				{ salary: 500_000, age: 30, status: "single", children: 0 },
				4_500_000,
				{ savings: "conventional", year: 2026 },
			);
			if (map.reason !== null) throw new Error(map.reason);
			const basic = map.tiers.basic.amount;
			const mapF = (sen: Sen) =>
				formatRinggit(shownAmount(sen, basic), { whole: true });
			expect(read(benchmarks)).toContain(
				norm(
					W.yourMap(
						mapF(map.scenarios.low.todaysMoney),
						mapF(map.scenarios.high.todaysMoney),
					),
				),
			);
			expect(read(card)).not.toContain(norm(W.benchmarkOnly60));
			expect(read(card)).toContain(norm(W.estimate));

			// The table by age: now, every fifth age, 55 and the retirement age; no hidden twin.
			const table = within(byAge()).getByRole("table", {
				name: W.tableCaption,
			});
			const headers = within(table)
				.getAllByRole("columnheader")
				.map((th) => norm(th.textContent ?? ""));
			expect(headers).toEqual(W.columns);
			const ages = within(table)
				.getAllByRole("rowheader")
				.map((th) => th.textContent);
			expect(ages).toEqual(["30", "35", "40", "45", "50", "55", "60"]);
			expect(
				byAge()
					.querySelector('[data-figure="60-median"]')
					?.getAttribute("data-sen"),
			).toBe(String(shownAmount(r.at.median)));
			expect(within(byAge()).getAllByRole("table")).toHaveLength(1);
			// No signal colour anywhere on the result.
			expect(container.querySelector("[data-tone]")).toBeNull();
			if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("retiring at 50: no benchmark, the reason line, and EPF at 55 and 60; saved on the device", async () => {
			saveSalary();
			own([EPF, BANK]);
			await visit();
			const user = userEvent.setup();
			await user.clear(field(W.retire));
			// A half-typed "5" isn't above the age: it isn't kept (CR317-11).
			await user.type(field(W.retire), "5");
			expect(kept()).toBeNull();
			await user.type(field(W.retire), "0");
			const r = expected({ retire: 50 });
			await waitFor(() =>
				expect(screen.getByRole("region", { name: W.at(50) })).toBeTruthy(),
			);
			const card = screen.getByRole("region", { name: W.chart(50) });
			expect(read(card)).not.toContain(norm(W.benchmarkSource));
			expect(card.querySelector("[data-benchmarks]")).toBeNull();
			expect(read(card)).toContain(norm(W.benchmarkOnly60));
			expect(read(card)).not.toContain(norm(W.key55));
			const later = r.epf?.later;
			if (!later) throw new Error("no EPF at 55 and 60");
			expect(read(card)).toContain(
				norm(W.before55(f(later.at55), f(later.at60))),
			);
			// Only what was changed is kept: inflation follows its default (CR317-4). Nothing
			// version 2 added, so version 1, which a #317 build still writes (CR318-8).
			expect(kept()).toEqual({ version: 1, retire: 50 });
		});

		it("at RM 1 trillion: the figure reads 'more than' it, with no range and no ringgit of the year (#438)", async () => {
			saveSalary();
			// RM 100,000,000.00 at 50% a year for 30 years: past the cap in every scenario.
			// PRS: a market item keeps rates up to 50% (#444); a scheme stops at 15%.
			own([{ ...BIG, kind: "prs", ownRate: 5_000 } as Item]);
			const { container } = await visit();
			const r = expected();
			expect(r.at.median).toBe(PROJECTION_MAX);
			const figure = screen.getByRole("region", { name: W.at(60) });
			const total = figure.querySelector('[data-figure="total"]');
			// Said as one piece: "More than RM 1,000,000,000,000".
			expect(read(total)).toBe(norm(`${W.moreThan} RM 1,000,000,000,000`));
			expect(figure.querySelector('[data-figure="range"]')).toBeNull();
			expect(figure.querySelector('[data-figure="nominal"]')).toBeNull();
			expect(read(figure)).not.toContain(
				norm(W.range("RM 1,000,000,000,000", "RM 1,000,000,000,000")),
			);
			const card = screen.getByRole("region", { name: W.chart(60) });
			expect(read(card)).toContain(norm(W.beyond));
			// Under the chart and in the table, said once, not as three identical figures (PM438-1,
			// QA438-2).
			const reading = card.querySelector(
				'[data-slot="reading"][data-figure="beyond"]',
			);
			expect(read(reading)).toBe(norm(W.chartBeyond));
			expect(
				card.querySelector('[data-slot="reading"][data-figure="high"]'),
			).toBeNull();
			expect(read(byAge().querySelector("td[colspan='3']"))).toBe(
				norm(W.chartBeyond),
			);
			const across = byAge().querySelectorAll('[data-figure="60-across"]');
			expect(across.length).toBe(2);
			for (const cell of across) expect(read(cell)).toBe(norm(W.chartBeyond));
			expect(byAge().querySelector('[data-figure="60-high"]')).toBeNull();
			// The first age is as typed, never at the cap.
			expect(byAge().querySelector('[data-figure="30-high"]')).not.toBeNull();
			expect(
				screen.getByRole("slider").getAttribute("aria-valuetext"),
			).toContain("1,000,000,000,000");
			expect(
				screen
					.getByRole("slider")
					.getAttribute("aria-valuetext")
					?.split("1,000,000,000,000").length,
			).toBe(2);
			// Its entry in What's in it says the same.
			const part = document.querySelector('[data-row="1"] [data-line="at"]');
			expect(read(part)).toBe(norm(W.parts.beyond));
			expect(await axe(container)).toHaveNoViolations();
		});

		behaviour(
			"DOSM's sources are one press away in the settings, the prices' with its checked date (#526)",
			async () => {
				saveSalary();
				own([BANK]);
				await visit();
				const settings = screen.getByRole("region", { name: W.settings });
				expect(within(settings).queryAllByRole("link")).toHaveLength(0);
				await userEvent
					.setup()
					.click(within(settings).getByRole("button", { name: W.sources }));
				const links = within(settings).getAllByRole("link");
				expect(links.map((link) => link.getAttribute("href"))).toEqual([
					expect.stringContaining("dosm.gov.my"),
					expect.stringMatching(/^https:/),
				]);
				expect(read(settings)).toContain(MEDIAN_WAGE.year.toString());
				expect(read(settings)).toMatch(/Checked \d{1,2} \w+ 20\d\d/);
			},
		);

		behaviour(
			"with only the high estimate at RM 1 trillion: the middle figure, no range, ringgit of the year (#438)",
			async () => {
				// 18, retiring at 100, no inflation: ASB's highest rate passes the cap, its median doesn't.
				saveSalary(18);
				own(
					Array.from({ length: 50 }, (_, i) => ({ ...BIG, id: i + 1 }) as Item),
				);
				keepSettings({ version: 1, retire: 100, inflation: 0 });
				await visit();
				const r = expected({ retire: 100, inflation: 0 });
				expect(r.at.high).toBe(PROJECTION_MAX);
				expect(r.at.median).toBeLessThan(PROJECTION_MAX);
				const figure = screen.getByRole("region", { name: W.at(100) });
				expect(read(figure.querySelector('[data-figure="total"]'))).toBe(
					norm(f(r.at.median)),
				);
				expect(read(figure)).not.toContain(norm(W.moreThan));
				expect(figure.querySelector('[data-figure="range"]')).toBeNull();
				expect(read(figure)).toContain(
					norm(W.nominal(f(r.ringgitOfTheYear.median), 2026 + 82)),
				);
			},
		);

		it("past RM 1 trillion only in ringgit of the year: today's figure and range, and 'more than' in ringgit of the year (#438)", async () => {
			saveSalary();
			own([
				{ ...BIG, kind: "prs", value: 6_000_000_000, ownRate: 2_000 } as Item,
			]);
			keepSettings({ version: 1, retire: 90, inflation: 2_000 });
			await visit();
			const r = expected({ retire: 90, inflation: 2_000 });
			expect(r.at.high).toBeLessThan(PROJECTION_MAX);
			expect(r.ringgitOfTheYear.median).toBe(PROJECTION_MAX);
			const figure = screen.getByRole("region", { name: W.at(90) });
			expect(read(figure.querySelector('[data-figure="total"]'))).toBe(
				norm(f(r.at.median)),
			);
			expect(read(figure)).toContain(norm(W.range(f(r.at.low), f(r.at.high))));
			expect(read(figure)).toContain(norm(W.nominalBeyond(2026 + 60)));
		});

		it("below RM1,000: 'less than RM 1,000', never RM 0, and no range whose ends round alike (CR438-1)", async () => {
			// RM 300 in a bank account, a year from 60.
			saveSalary(59);
			own([{ ...BANK, value: 30_000 } as Item]);
			await visit();
			const user = userEvent.setup();
			const part = document.querySelector('[data-row="4"] [data-line="at"]');
			expect(read(part)).toBe(norm(W.parts.less));
			// EPF from the salary out of the total: the bank account alone.
			await user.click(
				screen.getByRole("checkbox", {
					name: W.parts.include(W.parts.names.epf),
				}),
			);
			const figure = screen.getByRole("region", { name: W.at(60) });
			await waitFor(() =>
				expect(read(figure.querySelector('[data-figure="total"]'))).toBe(
					norm(`${W.lessThan} RM 1,000`),
				),
			);
			expect(figure.querySelector('[data-figure="range"]')).toBeNull();
			expect(read(figure)).toContain(norm(W.nominalLess(2027)));
			expect(read(figure)).not.toMatch(/RM 0\b/);
		});

		it("says i-Invest units aren't projected on EPF's entry, only when they're entered (#438)", async () => {
			saveSalary();
			own([{ ...EPF, invest: { value: 1_000_000, asAt: "2026-11" } } as Item]);
			const { unmount } = await visit();
			const line = document.querySelector(
				'[data-row="epf"] [data-line="epf-invest"]',
			);
			expect(read(line)).toBe(norm(W.parts.epfInvest));
			unmount();
			own([EPF]);
			await visit();
			expect(document.querySelector('[data-row="epf"]')).not.toBeNull();
			expect(document.querySelector('[data-line="epf-invest"]')).toBeNull();
		});

		it("retiring past 75: EPF contributions stop at 75, with the line", async () => {
			saveSalary();
			own([EPF]);
			keepSettings({ version: 1, retire: 80 });
			await visit();
			expect(field(W.retire)).toHaveValue("80");
			const card = screen.getByRole("region", { name: W.chart(80) });
			expect(read(card)).toContain(norm(W.above75));
			expect(read(card)).toContain(norm(W.benchmarkOnly60));
		});

		it("a retirement age not above the age: the message and no projection, and it's kept as typed", async () => {
			saveSalary(45);
			own([EPF, BANK]);
			await visit();
			const user = userEvent.setup();
			await user.clear(field(W.retire));
			await user.type(field(W.retire), "45");
			// Not above the age: kept once the field is left (CR317-11).
			expect(kept()).toBeNull();
			await user.tab();
			await waitFor(() => expect(page()).toContain(norm(W.notAbove)));
			expect(result()).toBeNull();
			expect(screen.queryByRole("img", { name: W.chart(45) })).toBeNull();
			expect(screen.queryByRole("region", { name: W.at(45) })).toBeNull();
			expect(kept()).toMatchObject({ retire: 45 });
			// Never changed for the person: a saved age the person has reached stays as it is.
			clearSimulator();
		});

		behaviour(
			"a saved retirement age the person has reached: the message, never a silent change",
			async () => {
				saveSalary(62);
				own([BANK]);
				keepSettings({ version: 1, retire: 60 });
				await visit();
				expect(page()).toContain(norm(W.notAbove));
				expect(field(W.retire)).toHaveValue("60");
				expect(kept()).toMatchObject({ retire: 60 });
			},
		);

		it("a retirement age past 100 shows its error and isn't saved", async () => {
			saveSalary();
			own([EPF]);
			await visit();
			const user = userEvent.setup();
			await user.clear(field(W.retire));
			await user.type(field(W.retire), "101");
			await user.tab();
			await waitFor(() =>
				expect(field(W.retire)).toHaveAttribute("aria-invalid", "true"),
			);
			expect(page()).toContain(norm(W.retireError));
			// Nothing on the way was above the age (1, 10), so nothing is kept (CR317-11).
			expect(kept()).toBeNull();
		});

		behaviour(
			"a minus typed stays as typed: a retirement age of -60 shows its error and isn't saved (#436)",
			async () => {
				saveSalary();
				own([EPF]);
				await visit();
				const user = userEvent.setup();
				await user.clear(field(W.retire));
				await user.type(field(W.retire), "-60");
				await user.tab();
				await waitFor(() =>
					expect(field(W.retire)).toHaveAttribute("aria-invalid", "true"),
				);
				expect(field(W.retire)).toHaveValue("-60");
				expect(page()).toContain(norm(W.retireError));
				expect(kept()).toBeNull();
			},
		);

		it("without a salary: the prompt, no salary increase, and what doesn't depend on salary still projects", async () => {
			own([{ ...EPF, age: 40 } as Item, BANK]);
			const { container } = await visit();
			const prompt = screen.getByRole("region", { name: W.noSalary.title });
			expect(read(prompt)).toContain(norm(W.noSalary.line));
			expect(
				within(prompt).getByRole("link", { name: W.noSalary.button }),
			).toBeTruthy();
			expect(screen.queryByRole("textbox", { name: W.raise })).toBeNull();
			expect(described(field(W.retire))).toBe(norm(W.retireHelp(40)));
			expect(screen.getByRole("region", { name: W.at(60) })).toBeTruthy();
			if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("with no age anywhere: only the prompt, which says nothing shows yet (QA317-1)", async () => {
			own([BANK]);
			await visit();
			const prompt = screen.getByRole("region", { name: W.noSalary.title });
			expect(read(prompt)).toContain(norm(W.noSalary.noAge));
			expect(read(prompt)).not.toContain(norm(W.noSalary.line));
			expect(screen.queryByRole("region", { name: W.settings })).toBeNull();
			expect(result()).toBeNull();
		});

		it("a salary and no EPF on What you own: EPF from RM 0, said so, with a link to add it (PM317-3)", async () => {
			saveSalary();
			own([BANK, HOUSE]);
			const { container } = await visit();
			const r = expected();
			expect(r.epf?.fromZero).toBe(true);
			const figure = screen.getByRole("region", { name: W.at(60) });
			expect(read(figure)).toContain(norm(`${W.count(1, true)} ${W.skipped}`));
			expect(read(figure)).toContain(norm(W.fromZero));
			expect(
				within(figure).getByRole("link", { name: W.fromZeroLink }),
			).toHaveAttribute("href", W.path.replace("simulator", "what-you-own"));
			// Your map has no figure without EPF savings: the tiers' basis, with no figure.
			expect(
				read(screen.getByRole("region", { name: W.benchmarkSource })),
			).toContain(norm(W.yourMapNone));
			// The salary increase now changes EPF, so it shows.
			expect(field(W.raise)).toBeTruthy();
			if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("reads the saved settings back, and a newer build's record is read-only with the note", async () => {
			saveSalary();
			own([EPF]);
			keepSettings({ version: 3, retire: 58, raise: 300, inflation: 250 });
			await visit();
			expect(field(W.retire)).toHaveValue("58");
			expect(field(W.raise)).toHaveValue("3.00%");
			expect(field(W.inflation)).toHaveValue("2.50%");
			// Its own note, in the settings card: the browser is saving, this build won't write over
			// a newer record (QA317-3).
			const settings = screen.getByRole("region", { name: W.settings });
			expect(read(settings)).toContain(norm(W.newer));
			expect(page()).not.toContain(norm(W.blocked));
			const user = userEvent.setup();
			await user.clear(field(W.retire));
			await user.type(field(W.retire), "59");
			await waitFor(() =>
				expect(screen.getByRole("region", { name: W.at(59) })).toBeTruthy(),
			);
			expect(kept()).toMatchObject({ version: 3, retire: 58 });
		});

		behaviour(
			"the note on buying power shows only while the rise is below inflation (RE317-3)",
			async () => {
				saveSalary();
				own([EPF]);
				keepSettings({ version: 1, raise: 250, inflation: 250 });
				const { unmount } = await visit();
				const settings = screen.getByRole("region", { name: W.settings });
				expect(read(settings)).not.toContain(norm(W.raiseNote));
				unmount();
				keepSettings({ version: 1, raise: 0 });
				await visit();
				const below = screen.getByRole("region", { name: W.settings });
				expect(read(below)).toContain(norm(W.raiseNote));
			},
		);

		behaviour("follows Clear saved details in another tab", async () => {
			saveSalary();
			own([EPF]);
			keepSettings({ version: 1, retire: 58 });
			await visit();
			expect(field(W.retire)).toHaveValue("58");
			localStorage.removeItem(simulatorStorageKey);
			act(() => {
				window.dispatchEvent(
					new StorageEvent("storage", { key: simulatorStorageKey }),
				);
			});
			await waitFor(() => expect(field(W.retire)).toHaveValue("60"));
		});
	});

	describe(`${W.path}: what's in it, what-ifs and the amount to compare with (#318)`, () => {
		const UNIT: Item = {
			id: 9,
			kind: "unittrust",
			name: "",
			asAt: "2026-12",
			units: "100",
			price: "2",
		} as Item;
		const list = () => screen.getByRole("region", { name: W.parts.heading });
		const row = (key: string) =>
			list().querySelector(`[data-row="${key}"]`) as HTMLElement;
		const box = (name: string) =>
			screen.getByRole("checkbox", { name: named(W.parts.include(name)) });
		const total = () =>
			Number(
				document
					.querySelector('[data-figure="total"]')
					?.getAttribute("data-sen"),
			);
		/** Everything kept on the device, both storages, as text. */
		const everything = () =>
			JSON.stringify([
				Object.entries(localStorage).sort(),
				Object.entries(sessionStorage).sort(),
			]);

		it("an SSPN entry stays in the total, its box on, with a line on what it's usually for; no other entry has it (#451)", async () => {
			saveSalary();
			const SSPN = {
				id: 5,
				kind: "sspn",
				name: "",
				asAt: "2026-12",
				value: 500_000,
			} as Item;
			own([EPF, BANK, SSPN]);
			await visit();
			const sspn = row("5");
			expect(within(sspn).getByRole("checkbox")).toBeChecked();
			expect(read(sspn)).toContain(norm(W.parts.sspn));
			expect(sspn.querySelector('[data-line="sspn"]')?.textContent).toBe(
				W.parts.sspn,
			);
			expect(list().querySelectorAll('[data-line="sspn"]')).toHaveLength(1);
			expect(read(row("epf"))).not.toContain(norm(W.parts.sspn));
			expect(read(row("4"))).not.toContain(norm(W.parts.sspn));
		});

		it("shows each entry's box, value now, estimate and basis in a table, names the things under it, and links to What you own once", async () => {
			saveSalary();
			own([
				{ ...EPF, monthly: 50_000, route: "topup" } as Item,
				BANK,
				HOUSE,
				UNIT,
			]);
			const { container } = await visit();
			const r = expected();
			// What you own's order. The unit trust has no rate, so its box is off and can't be ticked.
			expect(
				[...list().querySelectorAll("[data-row]")].map((part) =>
					part.getAttribute("data-row"),
				),
			).toEqual(["epf", "4", "9"]);
			expect(box(W.parts.names.epf)).toBeChecked();
			expect(box(W.parts.names.bank)).toBeChecked();
			expect(box(W.parts.names.unitTrust)).not.toBeChecked();
			expect(box(W.parts.names.unitTrust)).toBeDisabled();
			for (const name of [
				W.parts.columns.include,
				W.parts.columns.now,
				W.parts.columns.at(60),
			])
				expect(within(list()).getByRole("columnheader", { name })).toBeTruthy();

			const epfRow = read(row("epf"));
			expect(epfRow).toContain(norm(formatRinggit(5_400_000)));
			expect(epfRow).toContain(norm(W.parts.monthly(formatRinggit(50_000))));
			expect(epfRow).toContain(norm(W.parts.epfBasis));
			const epfAt = r.parts.find((part) => part.key === "epf")?.at;
			if (!epfAt) throw new Error("no EPF");
			expect(read(row("epf").querySelector('[data-line="at"]'))).toBe(
				norm(f(epfAt.median)),
			);
			expect(read(row("4"))).toContain(norm(W.parts.bankBasis));
			expect(read(row("9"))).toContain(norm(W.parts.noRate));
			expect(read(row("9"))).toContain(norm(W.parts.noRecord));
			expect(read(list())).toContain(
				norm(W.parts.notProjected(W.parts.names.house)),
			);
			// One link for the list, and the unit trust's own, to its form, as that's where its rate goes.
			const whatYouOwn = W.path.replace("simulator", "what-you-own");
			expect(
				within(list())
					.getAllByRole("link")
					.map((link) => [
						link.getAttribute("aria-label") ?? link.textContent,
						link.getAttribute("href"),
					]),
			).toEqual([
				[W.parts.editLabel(W.parts.names.unitTrust), `${whatYouOwn}#edit-9`],
				[W.parts.edit, whatYouOwn],
			]);
			// What-ifs for each entry that can project.
			// Each named with its entry, beginning with what it shows (CR318-5).
			expect(
				within(row("4")).getByRole("button", {
					name: W.parts.tryOtherLabel(W.parts.names.bank),
				}),
			).toHaveTextContent(W.parts.tryOther);
			const names = within(list())
				.getAllByRole("button", {
					name: (name) => name.startsWith(W.parts.tryOther),
				})
				.map((button) => button.getAttribute("aria-label"));
			expect(names).toHaveLength(3);
			expect(new Set(names).size).toBe(3);
			// The amount to compare with, empty, with its help.
			expect(field(W.compare)).toHaveValue("");
			expect(described(field(W.compare))).toBe(norm(W.compareHelp));
			if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("an unticked entry leaves the total and the chart, is kept on the device, and comes back when ticked", async () => {
			saveSalary();
			own([EPF, BANK, HOUSE]);
			await visit();
			const user = userEvent.setup();
			const all = expected();
			// Its name ticks it too, as well as the box (#527).
			await user.click(within(row("4")).getByText(W.parts.names.bank));
			const noBank = expected({ off: [4] });
			expect(noBank.at.median).toBeLessThan(all.at.median);
			await waitFor(() => expect(total()).toBe(shownAmount(noBank.at.median)));
			expect(
				byAge()
					.querySelector('[data-figure="60-median"]')
					?.getAttribute("data-sen"),
			).toBe(String(shownAmount(noBank.at.median)));
			expect(read(row("4"))).toContain(norm(W.parts.out));
			expect(kept()).toEqual({ version: 2, off: [4] });

			// EPF's box off: its dotted line and its benchmarks go with it.
			await user.click(box(W.parts.names.epf));
			await waitFor(() =>
				expect(
					screen
						.getByRole("region", { name: W.chart(60) })
						.querySelector('[data-line="also"]'),
				).toBeNull(),
			);
			expect(document.querySelector("[data-benchmarks]")).toBeNull();
			expect(kept()).toEqual({ version: 2, off: [4, "epf"] });
			// EPF out: the rule at 55 and its key line go too (QA318-6).
			expect(
				screen
					.getByRole("region", { name: W.chart(60) })
					.querySelector("[data-mark]"),
			).toBeNull();
			expect(page()).not.toContain(norm(W.key55));

			// Both back on: the total as before, and nothing kept.
			await user.click(box(W.parts.names.epf));
			await user.click(box(W.parts.names.bank));
			await waitFor(() => expect(total()).toBe(shownAmount(all.at.median)));
			expect(page()).toContain(norm(W.key55));
			expect(kept()).toEqual({ version: 1 });
		});

		it("every box off: the line in the result's place, with the list still there", async () => {
			saveSalary();
			own([EPF]);
			keepSettings({ version: 2, off: ["epf"] });
			await visit();
			expect(result()).toBeNull();
			expect(page()).toContain(norm(W.allOff));
			expect(box(W.parts.names.epf)).not.toBeChecked();
		});

		it("what-ifs change the figures here only: never written to storage, and one button goes back to What you own's figures", async () => {
			saveSalary();
			own([EPF, BANK, HOUSE, UNIT]);
			await visit();
			const user = userEvent.setup();
			const before = everything();
			const asOwn = expected();

			await user.click(
				within(row("4")).getByRole("button", {
					name: W.parts.tryOtherLabel(W.parts.names.bank),
				}),
			);
			expect(read(row("4"))).toContain(norm(W.parts.note));
			await user.type(
				within(row("4")).getByRole("textbox", { name: W.parts.extraLabel }),
				"500",
			);
			await user.type(
				within(row("4")).getByRole("textbox", { name: W.parts.rateLabel }),
				"4",
			);
			await user.tab();
			const tried = expected({}, { "4": { extra: 50_000, rate: 400 } });
			await waitFor(() => expect(total()).toBe(shownAmount(tried.at.median)));
			expect(read(row("4"))).toContain(norm(W.parts.whatIf("4.00%")));
			expect(read(row("4"))).toContain(
				norm(W.parts.extra(formatRinggit(50_000))),
			);
			// A rate typed for the unit trust projects it here (#284, 7): it gets its box.
			await user.click(
				within(row("9")).getByRole("button", {
					name: W.parts.tryOtherLabel(W.parts.names.unitTrust),
				}),
			);
			await user.type(
				within(row("9")).getByRole("textbox", { name: W.parts.rateLabel }),
				"5",
			);
			await user.tab();
			await waitFor(() => expect(box(W.parts.names.unitTrust)).toBeChecked());
			// Nothing kept anywhere: localStorage and sessionStorage are as they were.
			expect(everything()).toBe(before);
			expect(kept()).toBeNull();

			// Too much a month: the error, and the last figure that passed stays.
			const extra = within(row("4")).getByRole("textbox", {
				name: W.parts.extraLabel,
			});
			await user.clear(extra);
			await user.type(extra, "100001");
			await user.tab();
			await waitFor(() =>
				expect(extra).toHaveAttribute("aria-invalid", "true"),
			);
			expect(read(row("4"))).toContain(
				norm(W.parts.extraError(formatRinggit(10_000_000))),
			);

			// "Go back" heads What's in it, where the what-ifs are typed (QA318-1).
			const reset = within(list()).getByRole("button", { name: W.reset });
			expect(
				reset.compareDocumentPosition(
					list().querySelector("[data-row]") as Element,
				) & Node.DOCUMENT_POSITION_FOLLOWING,
			).toBeTruthy();
			expect(
				within(screen.getByRole("region", { name: W.settings })).queryByRole(
					"button",
					{ name: W.reset },
				),
			).toBeNull();
			await user.click(reset);
			await waitFor(() => expect(total()).toBe(shownAmount(asOwn.at.median)));
			expect(screen.queryByRole("button", { name: W.reset })).toBeNull();
			expect(
				screen.getByRole("heading", { level: 2, name: W.parts.heading }),
			).toHaveFocus();
			expect(read(row("4"))).toContain(norm(W.parts.bankBasis));
			expect(read(row("9"))).toContain(norm(W.parts.noRecord));
			expect(everything()).toBe(before);
		});

		it("a what-if rate: a deposit or scheme takes 0.00% to 15.00%, a market item -50.00% to 50.00% (#444)", async () => {
			saveSalary();
			own([BANK, UNIT]);
			await visit();
			const user = userEvent.setup();
			const tryRate = async (key: string, name: string, typed: string) => {
				await user.click(
					within(row(key)).getByRole("button", {
						name: W.parts.tryOtherLabel(name),
					}),
				);
				const field = within(row(key)).getByRole("textbox", {
					name: W.parts.rateLabel,
				});
				await user.type(field, typed);
				await user.tab();
				return field;
			};
			const bank = await tryRate("4", W.parts.names.bank, "15.01");
			await waitFor(() => expect(bank).toHaveAttribute("aria-invalid", "true"));
			expect(read(row("4"))).toContain(
				norm(W.parts.rateError("0.00%", "15.00%")),
			);
			await user.clear(bank);
			await user.type(bank, "15");
			await user.tab();
			await waitFor(() => expect(bank).not.toHaveAttribute("aria-invalid"));
			expect(read(row("4"))).toContain(norm(W.parts.whatIf("15.00%")));

			const unit = await tryRate("9", W.parts.names.unitTrust, "50");
			await waitFor(() => expect(box(W.parts.names.unitTrust)).toBeChecked());
			expect(unit).not.toHaveAttribute("aria-invalid");
			expect(read(row("9"))).toContain(norm(W.parts.whatIf("50.00%")));
			await user.clear(unit);
			await user.type(unit, "50.01");
			await user.tab();
			await waitFor(() => expect(unit).toHaveAttribute("aria-invalid", "true"));
			expect(read(row("9"))).toContain(
				norm(W.parts.rateError("-50.00%", "50.00%")),
			);
		});

		it("the amount to compare with: marked on the chart, the age it's reached or not, announced, kept, and removable; no signal and no goal-seeking", async () => {
			saveSalary();
			own([EPF, BANK]);
			const { container } = await visit();
			const user = userEvent.setup();
			const r = expected();
			// An amount the middle scenario reaches before 60, worked from the total unrounded
			// (QA318-2): the first age from which it stays at or above it (CR318-1).
			const target = Math.round(r.path[20].median / 100) * 100;
			const age = reachedAt(r.path, target) ?? 0;
			expect(age).toBeGreaterThan(30);
			expect(age).toBeLessThan(60);
			await user.type(field(W.compare), String(target / 100));
			await user.tab();
			await waitFor(() =>
				expect(kept()).toEqual({ version: 2, compare: target }),
			);
			const line = norm(
				`${W.compareLine(formatRinggit(target))} ${W.reached(age)}`,
			);
			const figure = screen.getByRole("region", { name: W.at(60) });
			expect(read(figure)).toContain(line);
			// Typing the amount leaves the figure as it was: the line is announced on its own,
			// politely, once it settles (CR318-2).
			await waitFor(
				() =>
					expect(
						norm(document.querySelector("[data-announce]")?.textContent ?? ""),
					).toBe(line),
				{ timeout: 3_000 },
			);
			const card = screen.getByRole("region", { name: W.chart(60) });
			expect(card.querySelector("[data-compare-line]")).not.toBeNull();
			expect(
				norm(card.querySelector("[data-compare-label]")?.textContent ?? ""),
			).toBe(W.yourAmount);
			expect(read(card)).toContain(norm(W.keyCompare));
			// No signal colour, and nothing that works out what would reach it.
			expect(container.querySelector("[data-tone]")).toBeNull();
			// A colour class, prefixed or not (`dark:`, `@md:`), read after its last variant
			// (CR318-6). A field's own invalid state (`data-invalid:`) is the field's, not a signal.
			const signals = [...container.querySelectorAll("main [class]")]
				.flatMap((el) => (el.getAttribute("class") ?? "").split(/\s+/))
				.filter((token) => !/(?:^|:)[\w-]*invalid[\w-]*:/.test(token))
				.map((token) => token.slice(token.lastIndexOf(":") + 1))
				.filter((utility) =>
					/signal|negative|positive|warning|caution/.test(utility),
				);
			expect(signals).toEqual([]);
			expect(allowedOut(page())).not.toMatch(W.forbidden);
			if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();

			// Past what the middle scenario reaches: not reached by 60.
			await user.clear(field(W.compare));
			await user.type(field(W.compare), "10000000");
			await user.tab();
			await waitFor(() =>
				expect(read(screen.getByRole("region", { name: W.at(60) }))).toContain(
					norm(W.notReached(60)),
				),
			);
			expect(allowedOut(page())).not.toMatch(W.forbidden);

			// Past its limit: the error, and the last amount that passed while typing stays
			// (RM 10,000,000.00, on the way to it).
			await user.clear(field(W.compare));
			await user.type(field(W.compare), "100000001");
			await user.tab();
			await waitFor(() =>
				expect(field(W.compare)).toHaveAttribute("aria-invalid", "true"),
			);
			expect(page()).toContain(norm(W.compareError));
			expect(kept()).toEqual({ version: 2, compare: 1_000_000_000 });

			await user.click(screen.getByRole("button", { name: W.compareRemove }));
			await waitFor(() => expect(kept()).toEqual({ version: 1 }));
			expect(field(W.compare)).toHaveValue("");
			expect(field(W.compare)).toHaveFocus();
			expect(document.querySelector("[data-compare-line]")).toBeNull();
			expect(document.querySelector('[data-line="compare"]')).toBeNull();
		});

		behaviour(
			"an amount to compare with of -50,000 keeps its minus, shows its error and isn't saved (#436)",
			async () => {
				saveSalary();
				own([EPF, BANK]);
				await visit();
				const user = userEvent.setup();
				await user.type(field(W.compare), "-50000");
				await user.tab();
				await waitFor(() =>
					expect(field(W.compare)).toHaveAttribute("aria-invalid", "true"),
				);
				expect(field(W.compare)).toHaveValue(formatRinggit(-5_000_000));
				expect(page()).toContain(norm(W.compareError));
				expect(kept()).toBeNull();
			},
		);

		it("an amount already reached now, and staying there: said so, not 'reached at 30' (CR318-1)", async () => {
			saveSalary();
			own([EPF, BANK]);
			keepSettings({ version: 2, compare: 1_000_000 });
			await visit();
			expect(read(screen.getByRole("region", { name: W.at(60) }))).toContain(
				norm(`${W.compareLine(formatRinggit(1_000_000))} ${W.reachedNow(60)}`),
			);
		});

		it("an amount far above the projection: named at the top of the chart, with no line, so the projection keeps its height (CR318-9)", async () => {
			saveSalary();
			own([EPF, BANK]);
			keepSettings({ version: 2, compare: 10_000_000_000 });
			await visit();
			const card = screen.getByRole("region", { name: W.chart(60) });
			expect(card.querySelector("[data-compare-line]")).toBeNull();
			expect(
				norm(card.querySelector("[data-compare-label]")?.textContent ?? ""),
			).toBe(W.yourAmountAbove);
			expect(read(card)).toContain(norm(W.keyCompareAbove));
			expect(read(card)).not.toContain(norm(W.keyCompare));
			expect(read(screen.getByRole("region", { name: W.at(60) }))).toContain(
				norm(W.notReached(60)),
			);
		});

		it("EPF's what-ifs: below 2.50% the legal minimum's line; the extra kept within the voluntary limit, and past EPF's yearly limit counted up to it, with one line (QA318-5, QA318-7, #445)", async () => {
			saveSalary();
			own([{ ...EPF, monthly: 50_000, route: "simpan" } as Item, BANK]);
			const { container } = await visit();
			const user = userEvent.setup();
			await user.click(
				within(row("epf")).getByRole("button", {
					name: W.parts.tryOtherLabel(W.parts.names.epf),
				}),
			);
			const rate = within(row("epf")).getByRole("textbox", {
				name: W.parts.rateLabel,
			});
			await user.type(rate, "2");
			await user.tab();
			await waitFor(() =>
				expect(read(row("epf"))).toContain(norm(W.parts.epfMinimum)),
			);
			await user.clear(rate);
			await user.type(rate, "2.5");
			await user.tab();
			await waitFor(() =>
				expect(read(row("epf"))).not.toContain(norm(W.parts.epfMinimum)),
			);
			// RM 500.00 a month already: RM 99,500.00 more at most, with its own error.
			const extra = within(row("epf")).getByRole("textbox", {
				name: W.parts.extraLabel,
			});
			await user.type(extra, "99501");
			await user.tab();
			await waitFor(() =>
				expect(extra).toHaveAttribute("aria-invalid", "true"),
			);
			expect(read(row("epf"))).toContain(
				norm(W.parts.extraError(formatRinggit(9_950_000))),
			);
			await user.clear(extra);
			await user.type(extra, "9000");
			await user.tab();
			// RM 9,500.00 a month in all: RM 114,000.00 a year, past EPF's yearly limit. The projection
			// counts up to it and says so, in place of the year-limit line: one line per limit (#445).
			await waitFor(() =>
				expect(read(row("epf"))).toContain(norm(W.parts.epfYearCap)),
			);
			expect(read(row("epf"))).not.toContain(
				norm(W.parts.yearLimit(formatRinggit(11_400_000))),
			);
			expect(extra).not.toHaveAttribute("aria-invalid", "true");
			expect(allowedOut(page())).not.toMatch(W.forbidden);
			if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});
	});

	behaviours(`${W.path}: EPF's i-Simpan and its yearly limit (#445)`, () => {
		const row = (key: string) =>
			screen
				.getByRole("region", { name: W.parts.heading })
				.querySelector(`[data-row="${key}"]`) as HTMLElement;
		it("counts i-Simpan up to EPF's yearly limit, with What you own's line, also when a what-if extra takes it past", async () => {
			saveSalary();
			own([{ ...EPF, monthly: 800_000, route: "simpan" } as Item]);
			await visit();
			// RM 96,000.00 a year: within the limit, no line.
			expect(read(row("epf"))).not.toContain(norm(W.parts.epfYearCap));
			const user = userEvent.setup();
			await user.click(
				within(row("epf")).getByRole("button", {
					name: W.parts.tryOtherLabel(W.parts.names.epf),
				}),
			);
			const extra = within(row("epf")).getByRole("textbox", {
				name: W.parts.extraLabel,
			});
			await user.type(extra, "500");
			await user.tab();
			// RM 102,000.00 a year with the extra: counted up to RM 100,000.00, with one line about it.
			await waitFor(() =>
				expect(read(row("epf"))).toContain(norm(W.parts.epfYearCap)),
			);
			expect(read(row("epf"))).not.toContain(
				norm(W.parts.yearLimit(formatRinggit(10_200_000))),
			);
		});

		// A what-if extra typed into EPF's row; the figure at the retirement age, in sen, and the row.
		const withExtra = async (route: "topup" | undefined, extra: string) => {
			own([route ? ({ ...EPF, monthly: 100_000, route } as Item) : EPF]);
			const view = await visit();
			const user = userEvent.setup();
			await user.click(
				within(row("epf")).getByRole("button", {
					name: W.parts.tryOtherLabel(W.parts.names.epf),
				}),
			);
			await user.type(
				within(row("epf")).getByRole("textbox", { name: W.parts.extraLabel }),
				extra,
			);
			await user.tab();
			await waitFor(() =>
				expect(read(row("epf"))).toContain(
					norm(formatRinggit(Number(extra) * 100)),
				),
			);
			const at = () =>
				Number(
					row("epf")
						.querySelector('[data-line="at"]')
						?.getAttribute("data-sen"),
				);
			const result = { sen: at(), text: read(row("epf")) };
			view.unmount();
			return result;
		};

		it("with no voluntary amount, so no route, a what-if extra counts towards the limit: counted up to it, the figure with it (CR445-1)", async () => {
			saveSalary();
			// RM 120,000.00 and RM 108,000.00 a year both count as RM 100,000.00.
			const tenK = await withExtra(undefined, "10000");
			const nineK = await withExtra(undefined, "9000");
			expect(tenK.text).toContain(norm(W.parts.epfYearCap));
			expect(tenK.sen).toBe(nineK.sen);
			expect(tenK.sen).toBeGreaterThan(0);
			// RM 96,000.00 a year is within it, counted in full: less than the limit's figure.
			const eightK = await withExtra(undefined, "8000");
			expect(eightK.text).not.toContain(norm(W.parts.epfYearCap));
			expect(eightK.sen).toBeLessThan(tenK.sen);
			// By i-Topup (RM 1,000.00 a month entered), the extra counts as entered, past the limit.
			const topup = await withExtra("topup", "10000");
			expect(topup.text).not.toContain(norm(W.parts.epfYearCap));
			expect(topup.sen).toBeGreaterThan(tenK.sen);
		});

		it("from 75, when nothing voluntary is projected, an extra past the limit has the year-limit line only", async () => {
			saveSalary(75);
			keepSettings({ version: 1, retire: 80 });
			const past = await withExtra(undefined, "10000");
			expect(past.text).not.toContain(norm(W.parts.epfYearCap));
			expect(past.text).toContain(
				norm(W.parts.yearLimit(formatRinggit(12_000_000))),
			);
		});

		it("says nothing for i-Topup, which doesn't count towards the limit, and is projected as entered", async () => {
			const atSen = async (monthly: number, route: "simpan" | "topup") => {
				saveSalary();
				own([{ ...EPF, monthly, route } as Item]);
				const view = await visit();
				const sen = Number(
					row("epf")
						.querySelector('[data-line="at"]')
						?.getAttribute("data-sen"),
				);
				const text = read(row("epf"));
				view.unmount();
				return { sen, text };
			};
			const topup = await atSen(1_000_000, "topup");
			expect(topup.text).not.toContain(norm(W.parts.epfYearCap));
			// RM 120,000.00 and RM 108,000.00 a year by i-Simpan both count as RM 100,000.00.
			const simpan = await atSen(1_000_000, "simpan");
			expect(simpan.sen).toBe((await atSen(900_000, "simpan")).sen);
			expect(simpan.sen).toBeGreaterThan(0);
			expect(topup.sen).toBeGreaterThan(simpan.sen);
		});
	});

	behaviours(`${W.path}: while a prefilled link's list shows (#320)`, () => {
		afterEach(() => {
			dropUnsaved();
			sessionStorage.clear();
		});
		const box = (name: string) =>
			screen.getByRole("checkbox", { name: named(W.parts.include(name)) });

		it("a setting changed keeps the saved entries' boxes off, so Discard shows them as they were (CR320-1)", async () => {
			saveSalary();
			own([EPF, BANK]);
			keepSettings({ version: 2, off: [4] });
			arrive("#own=bank:9000", shownDetails().saved);
			await visit();
			const user = userEvent.setup();
			await user.clear(field(W.retire));
			await user.type(field(W.retire), "58");
			await waitFor(() => expect(kept()).toMatchObject({ retire: 58 }));
			expect(kept()?.off).toEqual([4]);
			// Discard: the saved list shows again, its bank still left out.
			dropUnsaved();
			expect(kept()).toEqual({ version: 2, retire: 58, off: [4] });
		});

		it("a link's entry left out is held in the tab, never saved: an entry given its id later starts included (CR320-2)", async () => {
			saveSalary();
			own([EPF, BANK]);
			arrive("#own=bank:9000", shownDetails().saved);
			expect(readUnsaved()?.own?.items?.map((item) => item.id)).toEqual([9]);
			const view = await visit();
			await userEvent.setup().click(box(W.parts.names.bank));
			await waitFor(() => expect(readUnsaved()?.ownOff).toEqual([9]));
			expect(box(W.parts.names.bank)).not.toBeChecked();
			expect(kept()).toBeNull();
			view.unmount();
			// The tab closes; What you own gives id 9 to the next entry saved.
			sessionStorage.clear();
			dropUnsaved();
			own([EPF, BANK, { ...BANK, id: 9, value: 100_000 } as Item]);
			await visit();
			for (const each of within(
				screen.getByRole("region", { name: W.parts.heading }),
			).getAllByRole("checkbox"))
				expect(each).toBeChecked();
			expect(kept()).toBeNull();
		});
	});
}
