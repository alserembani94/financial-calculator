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

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { formatRinggit, type Sen } from "#/design-system";
import { projection, shownAmount } from "#/projection";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import type { Item } from "#/what-you-own/index";
import { savedSettings, withEpfAge } from "#/what-you-own/projections";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "#/what-you-own/storage";
import {
	SIMULATOR_DEFAULTS,
	type Simulated,
	type SimulatorSettings,
	simulate,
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
	rules: string;
	at: (age: number) => string;
	range: (low: string, high: string) => string;
	nominal: (amount: string, year: number) => string;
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
	/** The Malay run: the English strings from the wording modules found in a text (none, it expects). */
	englishIn?: (text: string) => string[];
}

const norm = (value: string) =>
	value.replace(/\s+/g, " ").replaceAll("⁠", "").trim();
/** A node's text as it reads, each part apart from the next, hidden parts left out. */
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	for (const part of copy.querySelectorAll(
		"span, p, li, div, button, a, dt, dd, th, td, h2, h3",
	))
		part.append(" ");
	return norm(copy.textContent ?? "");
};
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
function expected(settings: Partial<SimulatorSettings> = {}): Simulated {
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
	);
	if (result.state !== "projected") throw new Error(result.state);
	return result;
}
/** An amount as the page shows a projection: to RM1,000, whole ringgit (Your map's W1). */
const f = (sen: Sen) => formatRinggit(shownAmount(sen), { whole: true });

export function pageCases(W: PageWords) {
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

	async function visit() {
		const router = getRouter(createMemoryHistory({ initialEntries: [W.path] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1, name: W.heading });
		await act(async () => {});
		return view;
	}
	const field = (label: string) =>
		screen.getByRole("textbox", { name: named(label) });
	const page = () => read(document.querySelector("main"));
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
			expect(read(settings)).toContain(norm(W.rules));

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
			expect(read(card)).toContain(norm(W.benchmarkSource));
			for (const name of W.benchmarks) expect(read(card)).toContain(name);
			const epf = r.epf;
			if (!epf) throw new Error("no EPF");
			expect(read(card)).toContain(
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
			expect(read(card)).toContain(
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
			const table = within(card).getByRole("table", { name: W.tableCaption });
			const headers = within(table)
				.getAllByRole("columnheader")
				.map((th) => norm(th.textContent ?? ""));
			expect(headers).toEqual(W.columns);
			const ages = within(table)
				.getAllByRole("rowheader")
				.map((th) => th.textContent);
			expect(ages).toEqual(["30", "35", "40", "45", "50", "55", "60"]);
			expect(
				card
					.querySelector('[data-figure="60-median"]')
					?.getAttribute("data-sen"),
			).toBe(String(shownAmount(r.at.median)));
			expect(within(card).getAllByRole("table")).toHaveLength(1);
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
			const later = r.epf?.later;
			if (!later) throw new Error("no EPF at 55 and 60");
			expect(read(card)).toContain(
				norm(W.before55(f(later.at55), f(later.at60))),
			);
			// Only what was changed is kept: inflation follows its default (CR317-4).
			expect(kept()).toEqual({ version: 1, retire: 50 });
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

		it("a saved retirement age the person has reached: the message, never a silent change", async () => {
			saveSalary(62);
			own([BANK]);
			keepSettings({ version: 1, retire: 60 });
			await visit();
			expect(page()).toContain(norm(W.notAbove));
			expect(field(W.retire)).toHaveValue("60");
			expect(kept()).toMatchObject({ retire: 60 });
		});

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
			const card = screen.getByRole("region", { name: W.chart(60) });
			// Your map has no figure without EPF savings: the tiers' basis, with no figure.
			expect(read(card)).toContain(norm(W.yourMapNone));
			// The salary increase now changes EPF, so it shows.
			expect(field(W.raise)).toBeTruthy();
			if (W.englishIn) expect(W.englishIn(read(document.body))).toEqual([]);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("reads the saved settings back, and a newer build's record is read-only with the note", async () => {
			saveSalary();
			own([EPF]);
			keepSettings({ version: 2, retire: 58, raise: 300, inflation: 250 });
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
			expect(kept()).toMatchObject({ version: 2, retire: 58 });
		});

		it("the note on buying power shows only while the rise is below inflation (RE317-3)", async () => {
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
		});

		it("follows Clear saved details in another tab", async () => {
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
}
