// Tests only (#316): projections on What you own, on the whole page in one language: each entry at
// the retirement age in today's money, a range on its own published record or one figure at the
// person's own rate (never ringgit of the year on the row, PM316-1), the below-inflation line, a
// scheme's latest declared rate on its own entry and never beside another's, ASNB's Class B question,
// the own rate and "Use the published record", the row's order (value first, PM316-2), and the note
// under the list: what today's money means, no age, EPF's form's age without a salary (CR316-7), or
// the age reached or passed.
// WhatYouOwnScreen.projection.test.tsx runs it in English and .projection.ms.test.tsx in Malay, each
// with every expected word typed from docs/research/what-you-own-copy.md (§5, §8, §10 and §25's
// drafts), never imported from the wording modules. The figures come from ../projections.ts, whose
// arithmetic tests/projection-item.test.ts checks.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { formatRinggit } from "#/design-system";
import { shownAmount } from "#/projection";
import { PROJECTION_MAX } from "#/projection/item";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { clearSimulator, simulatorStorageKey } from "#/simulator/storage";
import { PageLanguage } from "#/site/page-language";
import { inEnglish } from "#/site/test/in-english";
import type { Item, ValueItem } from "../index";
import { ProjectionCell } from "../Projection";
import {
	type EntryProjection,
	entryProjection,
	savedSettings,
} from "../projections";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "../storage";

/** A figure as its cell shows it, and the note that says what it rests on (#525). */
type Shown = [figure: string, basis: string];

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

const norm = (value: string) =>
	value.replace(/\s+/g, " ").replaceAll("⁠", "").trim();
/** A node's text as it reads, each part apart from the next, hidden parts left out. */
const read = (node: Element | null) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const hidden of copy.querySelectorAll('[aria-hidden="true"]'))
		hidden.remove();
	for (const part of copy.querySelectorAll(
		"caption, th, td, span, p, li, div, button, a",
	))
		part.append(" ");
	return norm(copy.textContent ?? "");
};
const named = (text: string) => (name: string) => norm(name) === norm(text);

const kept = () =>
	JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
		version: number;
		items: Record<string, unknown>[];
	} | null;

const BANK: ValueItem = {
	id: 4,
	kind: "bank",
	name: "",
	asAt: "2026-12",
	value: 800_000,
};
/** Each kind's entry as saved, by id: a scheme of each kind, a market item, a deposit and a house. */
const ITEMS: Item[] = [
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

/**
 * An entry's figures as the page works them out, formatted as shown: today's money and ringgit of
 * 2056, to RM1,000 (#438, as Your map's W1).
 */
function figures(item: Item, years = 30) {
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

export function projectionCases(W: ProjectionWords) {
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

	async function visit() {
		const router = getRouter(createMemoryHistory({ initialEntries: [W.path] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		await act(async () => {});
		return view;
	}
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
	const note = () => document.querySelector('[data-note="projections"]');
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

	describe(`${W.path}: projections (#316)`, () => {
		it("shows each scheme at 60 in today's money, a range on its own record, with ringgit of that year", async () => {
			saveSalary();
			own(ITEMS);
			const { container } = await visit();
			const [asnb, th, sspn, bank] = ITEMS.slice(0, 4).map((item) =>
				figures(item),
			);
			for (const [kind, f, basis] of [
				["asnb", asnb, W.basis.asnb],
				["th", th, W.basis.th],
				["sspn", sspn, W.basis.sspn],
				["bank", bank, W.basis.bank],
			] as const) {
				if (!f) throw new Error(kind);
				// BNM's record is narrow: RM 8,000 rounds to one figure at both ends (CR438-1).
				shows(
					kind,
					f.low === f.high
						? W.atOne(f.low, basis)
						: W.atRange(f.low, f.high, basis),
				);
				expect(f.low === f.high, kind).toBe(kind === "bank");
				// Ringgit of the year isn't on the row (PM316-1).
				expect(row(kind), kind).not.toContain(f.lowYear);
				expect(row(kind), kind).not.toContain("2056");
			}
			// One figure typed by hand, not worked out with the page's own code.
			shows("bank", W.atOne("RM 6,000", W.basis.bank));
			// EPF on its dividend record, with the salary's contributions.
			const epf = figures({ ...ITEMS[7] });
			expect(
				rowOf("epf").querySelector('[data-line="projection"]'),
			).not.toBeNull();
			expect(epf.low).not.toBe(epf.high);
			// Bank savings: even the record's highest is below inflation.
			// Inflation shows to one decimal, as on Your map (CR316-5).
			expect(row("bank")).toContain(norm(W.belowRecord("1.04%", "1.8%")));
			expect(row("th")).not.toContain(norm(W.belowRecord("3.50%", "1.8%")));
			// The note under the list names the retirement age and says what today's money means.
			expect(read(note())).toBe(
				norm(`${W.uses(60)} ${W.todaysMoney} ${W.changeAge}`),
			);
			expect(await axe(container)).toHaveNoViolations();
		});

		behaviour(
			"an empty bank account reads less than RM 1,000 at 60, as one figure, and doesn't say it falls (#450, PM450-2; CR438-1)",
			async () => {
				saveSalary();
				const empty: Item = { ...BANK, value: 0 };
				own([empty]);
				await visit();
				const f = figures(empty);
				expect([f.low, f.high, f.lowYear, f.highYear]).toEqual(
					Array(4).fill("RM\u00a00"),
				);
				shows("bank", W.atLess(W.basis.bank));
				expect(row("bank")).not.toContain(
					norm(W.atRange(f.low, f.high, W.basis.bank)[0]),
				);
				expect(rowOf("bank").querySelector('[data-line="below"]')).toBeNull();
				expect(row("bank")).not.toContain(norm(W.belowRecord("1.04%", "1.8%")));
			},
		);

		it("a deposit at its own rate, a market item waiting for one, and nothing for a house", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const fd = figures(ITEMS[5]);
			shows("fd", W.atDeposit(fd.median, "3.85%"));
			expect(row("fd")).not.toContain(fd.medianYear);
			expect(row("prs")).toContain(norm(W.needsRate(60)));
			expect(
				rowOf("property").querySelector('[data-line^="projection"]'),
			).toBeNull();
			expect(row("property")).not.toContain("60");
			own([{ ...ITEMS[5], rate: undefined } as Item]);
			window.dispatchEvent(
				new StorageEvent("storage", { key: whatYouOwnStorageKey }),
			);
			await waitFor(() =>
				expect(row("fd")).toContain(norm(W.needsDepositRate(60))),
			);
		});

		it("shows a scheme's latest declared rate on its own entry, never beside another scheme's", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			expect(row("asnb")).toContain(norm(W.latest.asnb));
			expect(row("th")).toContain(norm(W.latest.th));
			expect(row("sspn")).toContain(norm(W.latest.sspn));
			const rows = list().querySelectorAll("[data-row]");
			for (const li of rows) {
				const kind = li.getAttribute("data-kind");
				const latest = li.querySelectorAll('[data-line="latest"]');
				// At most one declared rate a row, and only the row's own scheme's.
				expect(latest.length, String(kind)).toBeLessThanOrEqual(1);
				for (const line of latest)
					expect(line.getAttribute("data-scheme")).toBe(kind);
				const text = read(li);
				const others = Object.entries(W.latest).filter(([k]) => k !== kind);
				for (const [, other] of others)
					expect(text, `${kind} row`).not.toContain(norm(other));
				// One rate basis on a row: never two schemes' records named together.
				const bases = Object.values(W.basis).filter((b) =>
					text.includes(norm(b)),
				);
				expect(bases.length, `${kind} row`).toBeLessThanOrEqual(1);
			}
			// Each declared rate shows once on the whole page.
			const page = read(document.body);
			for (const line of Object.values(W.latest))
				expect(page.split(norm(line)).length - 1).toBe(1);
			// No declared rate for bank savings: BNM's average isn't a declaration.
			expect(rowOf("bank").querySelector('[data-line="latest"]')).toBeNull();
		});

		it("asks ASNB's Class B question; yes uses the record after zakat", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const user = userEvent.setup();
			const form = await edit(user, W.names.asnb, "RM 20,000.00");
			const group = within(form).getByRole("radiogroup", { name: W.classB });
			expect(group).toHaveAccessibleDescription(W.classBHelp);
			expect(within(group).getByRole("radio", { name: W.no })).toBeChecked();
			expect(rateBox(form)).toHaveAccessibleDescription(
				W.ownRateHelpRecord(W.basis.asnb),
			);
			await user.click(within(group).getByRole("radio", { name: W.yes }));
			expect(rateBox(form)).toHaveAccessibleDescription(
				W.ownRateHelpRecord(W.basis.asnbClassB),
			);
			expect(await axe(form)).toHaveNoViolations();
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[0]).toMatchObject({ kind: "asnb", classB: true });
			const f = figures({ ...ITEMS[0], classB: true } as Item);
			shows("asnb", W.atRange(f.low, f.high, W.basis.asnbClassB));
			// The declared rate is ASB's full one: on a Class B entry it says so (QA316-3).
			expect(row("asnb")).toContain(norm(W.latestClassB));
			expect(row("asnb")).not.toContain(norm(W.latest.asnb));
		});

		behaviour(
			"opens an entry's form from the Simulator's \"Edit on What you own\" (#edit-5, #318), and the hash goes",
			async () => {
				saveSalary();
				own(ITEMS);
				const router = getRouter(
					createMemoryHistory({ initialEntries: [`${W.path}#edit-5`] }),
				);
				await act(() => router.load());
				const view = render(<RouterProvider router={router} />);
				await screen.findByRole("heading", { level: 1 });
				await waitFor(() => expect(sheet()).toBeTruthy());
				expect(rateBox(sheet())).toBeTruthy();
				expect(within(sheet()).getByDisplayValue("RM 15,000.00")).toBeTruthy();
				await waitFor(() => expect(router.history.location.hash).toBe(""));
				// Nothing here opened it: on close, focus goes to that entry's Edit (CR318-3).
				const user = userEvent.setup();
				await user.keyboard("{Escape}");
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await waitFor(() =>
					expect(document.getElementById("own-5-edit")).toHaveFocus(),
				);
				view.unmount();
				// And after Save.
				const again = getRouter(
					createMemoryHistory({ initialEntries: [`${W.path}#edit-5`] }),
				);
				await act(() => again.load());
				const saved = render(<RouterProvider router={again} />);
				await waitFor(() => expect(sheet()).toBeTruthy());
				await user.click(within(sheet()).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				await waitFor(() =>
					expect(document.getElementById("own-5-edit")).toHaveFocus(),
				);
				saved.unmount();
				// An entry that isn't on the list: nothing opens, and the hash goes too.
				const other = getRouter(
					createMemoryHistory({ initialEntries: [`${W.path}#edit-99`] }),
				);
				await act(() => other.load());
				render(<RouterProvider router={other} />);
				await screen.findByRole("heading", { level: 1 });
				await waitFor(() => expect(other.history.location.hash).toBe(""));
				expect(screen.queryByRole("dialog")).toBeNull();
			},
		);

		it("takes the person's own rate in place of the record, and goes back with 'Use the published record'", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const user = userEvent.setup();
			let form = await edit(user, W.names.th, "RM 10,000.00");
			expect(
				within(form).queryByRole("button", { name: W.backToRecord }),
			).toBeNull();
			await user.type(rateBox(form), "1");
			// A positive rate below inflation says so, under the field.
			expect(read(form)).toContain(norm(W.below("1.00%", "1.8%")));
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[1]).toMatchObject({ kind: "th", ownRate: 100 });
			const f = figures({ ...ITEMS[1], ownRate: 100 } as Item);
			shows("th", W.atOwn(f.median, "1.00%"));
			expect(row("th")).not.toContain(f.medianYear);
			expect(row("th")).toContain(norm(W.below("1.00%", "1.8%")));
			expect(row("th")).not.toContain(norm(W.basis.th));
			// Back to the published record.
			form = await edit(user, W.names.th, "RM 10,000.00");
			await user.click(
				within(form).getByRole("button", { name: W.backToRecord }),
			);
			expect(rateBox(form)).toHaveValue("");
			expect(rateBox(form)).toHaveFocus();
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[1]).not.toHaveProperty("ownRate");
			expect(row("th")).toContain(norm(W.basis.th));
		});

		it("a market item: no rate suggested; its own rate may be below zero, within -50% to 50%", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const user = userEvent.setup();
			const form = await edit(user, W.names.prs, "RM 15,000.00");
			expect(rateBox(form)).toHaveAccessibleDescription(W.ownRateHelp);
			expect(rateBox(form)).toHaveValue("");
			expect(
				within(form).queryByRole("button", { name: W.backToRecord }),
			).toBeNull();
			await user.type(rateBox(form), "-60");
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(rateBox(form)).toHaveAccessibleDescription(
				expect.stringContaining(W.rateMarket),
			);
			expect(rateBox(form)).toHaveFocus();
			await user.clear(rateBox(form));
			await user.type(rateBox(form), "-3");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			const f = figures({ ...ITEMS[4], ownRate: -300 } as Item);
			shows("prs", W.atOwn(f.median, "-3.00%"));
		});

		it("a scheme's own rate is 0.00% to 15.00% (#444)", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const user = userEvent.setup();
			const form = await edit(user, W.names.th, "RM 10,000.00");
			await user.type(rateBox(form), "15.01");
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(rateBox(form)).toHaveAccessibleDescription(
				expect.stringContaining(W.rateScheme),
			);
			expect(kept()?.items[1]).not.toHaveProperty("ownRate");
			await user.clear(rateBox(form));
			await user.type(rateBox(form), "15");
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[1]).toMatchObject({ kind: "th", ownRate: 1500 });
		});

		behaviour(
			"a market item's own rate may go past 15.00%, up to 50.00% (#444)",
			async () => {
				saveSalary();
				own(ITEMS);
				await visit();
				const user = userEvent.setup();
				const form = await edit(user, W.names.prs, "RM 15,000.00");
				await user.type(rateBox(form), "50");
				await user.click(within(form).getByRole("button", { name: W.save }));
				await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
				expect(kept()?.items[4]).toMatchObject({ kind: "prs", ownRate: 5000 });
			},
		);

		behaviour(
			"a minus sign on a scheme's own rate shows the error, not the old value (QA316-1)",
			async () => {
				saveSalary();
				own([{ ...ITEMS[1], ownRate: 150 } as Item]);
				await visit();
				const user = userEvent.setup();
				const form = await edit(user, W.names.th, "RM 10,000.00");
				await user.clear(rateBox(form));
				await user.type(rateBox(form), "-2");
				await user.click(within(form).getByRole("button", { name: W.save }));
				expect(screen.getByRole("dialog")).toBe(form);
				expect(rateBox(form)).toHaveAccessibleDescription(
					expect.stringContaining(W.rateScheme),
				);
				expect(rateBox(form)).toHaveAttribute("aria-invalid", "true");
				expect(rateBox(form)).toHaveFocus();
				expect(kept()?.items[0]).toMatchObject({ ownRate: 150 });
			},
		);

		it("EPF's own rate below 2.50% on Konvensional savings says the legal minimum", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const user = userEvent.setup();
			await user.click(
				screen.getByRole("button", {
					name: named(W.edit(W.names.epf, "RM 54,000.00")),
				}),
			);
			const form = sheet();
			await user.type(rateBox(form), "2");
			expect(read(form)).toContain(norm(W.epfMinimum));
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(row("epf")).toContain(norm(W.epfMinimum));
			const f = figures({ ...ITEMS[7], ownRate: 200 } as Item);
			expect(f.low).toBe(f.high);
			expect(
				rowOf("epf").querySelector('[data-line="projection"]'),
			).toHaveAttribute("data-basis", "own");
		});

		it("EPF's i-Simpan past its yearly limit is counted up to it, and its row says so; i-Topup's isn't (#445)", async () => {
			saveSalary();
			const simpan = { ...ITEMS[7], monthly: 1_000_000, route: "simpan" };
			own([simpan as Item]);
			const view = await visit();
			expect(row("epf")).toContain(norm(W.epfYearCap));
			// Kept as entered: the entry itself isn't changed or blocked.
			expect(kept()?.items[0]).toMatchObject({ monthly: 1_000_000 });
			view.unmount();
			own([{ ...simpan, route: "topup" } as Item]);
			await visit();
			expect(row("epf")).not.toContain(norm(W.epfYearCap));
			expect(list().querySelector('[data-line="epf-year-cap"]')).toBeNull();
		});

		it("without an age saved, says projections need one and links Salary's form; nothing is projected", async () => {
			own(ITEMS);
			const { container } = await visit();
			expect(read(note())).toBe(norm(`${W.noAge} ${W.noAgeLink}`));
			expect(row("asnb")).toContain(norm(W.needsAge));
			expect(
				within(note() as HTMLElement).getByRole("link", { name: W.noAgeLink }),
			).toHaveAttribute("href", expect.stringMatching(/\/salary#edit$/));
			expect(list().querySelector('[data-line="projection"]')).toBeNull();
			expect(list().querySelector('[data-line="needs-rate"]')).toBeNull();
			// A scheme's declared rate is a fact about it, shown all the same.
			expect(row("asnb")).toContain(norm(W.latest.asnb));
			expect(await axe(container)).toHaveNoViolations();
		});

		it("with the age saved at the retirement age, or past it, says nothing is projected", async () => {
			saveSalary(60);
			own(ITEMS);
			const view = await visit();
			expect(read(note())).toBe(norm(`${W.ageReached(60, 60)} ${W.changeAge}`));
			expect(row("asnb")).toContain(norm(W.reached));
			expect(list().querySelector('[data-line="projection"]')).toBeNull();
			view.unmount();
			saveSalary(65);
			await visit();
			expect(read(note())).toBe(norm(`${W.ageReached(65, 60)} ${W.changeAge}`));
		});

		it("without a salary saved, uses the age given in EPF's form: what doesn't need a salary projects, and EPF says what it leaves out (CR316-7)", async () => {
			const epf = { ...ITEMS[7], age: 37 } as Item;
			own([...ITEMS.slice(0, 7), epf]);
			const { container } = await visit();
			expect(read(note())).toBe(
				norm(`${W.uses(60)} ${W.todaysMoney} ${W.changeAge}`),
			);
			const asnb = figures(ITEMS[0], 23);
			shows("asnb", W.atRange(asnb.low, asnb.high, W.basis.asnb));
			expect(
				rowOf("epf").querySelector('[data-line="projection"]'),
			).not.toBeNull();
			expect(row("epf")).toContain(norm(W.epfNoSalary));
			expect(await axe(container)).toHaveNoViolations();
		});

		it("projects to the Simulator's retirement age, says where it's set, and follows another tab's change (CR317-7, CR317-8)", async () => {
			saveSalary();
			own(ITEMS);
			localStorage.setItem(
				simulatorStorageKey,
				JSON.stringify({ version: 1, retire: 65 }),
			);
			await visit();
			const at65 = figures(ITEMS[0], 35);
			expect(read(note())).toBe(
				norm(`${W.uses(65)} ${W.todaysMoney} ${W.changeAge}`),
			);
			shows("asnb", W.atRange(at65.low, at65.high, W.basis.asnb));
			expect(
				within(note() as HTMLElement).getByRole("link", { name: W.changeAge }),
			).toHaveAttribute("href", W.path.replace("what-you-own", "simulator"));

			// Another tab sets 50 on the Simulator: the figures follow.
			localStorage.setItem(
				simulatorStorageKey,
				JSON.stringify({ version: 1, retire: 50 }),
			);
			act(() => {
				window.dispatchEvent(
					new StorageEvent("storage", { key: simulatorStorageKey }),
				);
			});
			await waitFor(() =>
				expect(read(note())).toBe(
					norm(`${W.uses(50)} ${W.todaysMoney} ${W.changeAge}`),
				),
			);
			const at50 = figures(ITEMS[0], 20);
			shows("asnb", W.atRange(at50.low, at50.high, W.basis.asnb));

			// A retirement age at the person's age: nothing projected, and where to change it.
			localStorage.setItem(
				simulatorStorageKey,
				JSON.stringify({ version: 1, retire: 30 }),
			);
			act(() => {
				window.dispatchEvent(
					new StorageEvent("storage", { key: simulatorStorageKey }),
				);
			});
			await waitFor(() =>
				expect(read(note())).toBe(
					norm(`${W.ageReached(30, 30)} ${W.changeAge}`),
				),
			);
			expect(list().querySelector('[data-line="projection"]')).toBeNull();

			// Cleared (Clear saved details, or no record): back to 60.
			localStorage.removeItem(simulatorStorageKey);
			act(() => {
				window.dispatchEvent(
					new StorageEvent("storage", { key: simulatorStorageKey }),
				);
			});
			await waitFor(() =>
				expect(read(note())).toBe(
					norm(`${W.uses(60)} ${W.todaysMoney} ${W.changeAge}`),
				),
			);
		});

		behaviour(
			"a newer build's Simulator record: its retirement age is read all the same",
			async () => {
				saveSalary();
				own(ITEMS);
				localStorage.setItem(
					simulatorStorageKey,
					JSON.stringify({ version: 2, retire: 58, compare: 1 }),
				);
				await visit();
				expect(read(note())).toBe(
					norm(`${W.uses(58)} ${W.todaysMoney} ${W.changeAge}`),
				);
			},
		);

		it("EPF's form's age at 60 or past it says it's that age, not Salary's", async () => {
			own([{ ...ITEMS[7], age: 61 } as Item]);
			await visit();
			expect(read(note())).toBe(
				norm(`${W.ageReachedEpf(61, 60)} ${W.changeAge}`),
			);
		});

		behaviour(
			"heads each figure with its column and its item for screen readers; things have what's left after the loan (#525)",
			async () => {
				saveSalary();
				own(ITEMS);
				await visit();
				/** A figure's headers, as its cell names them. */
				const headers = (kind: string, selector: string) =>
					(rowOf(kind).querySelector(selector)?.closest("td")?.headers ?? "")
						.split(" ")
						.map((id) => read(document.getElementById(id)));
				const money = ["Money and schemes", W.names.asnb];
				expect(headers("asnb", "[data-as-at]")).toEqual(["As at", ...money]);
				expect(headers("asnb", '[data-figure="value"]')).toEqual([
					"Now",
					...money,
				]);
				expect(headers("asnb", '[data-line="projection"]')).toEqual([
					"At 60, in today's money",
					...money,
				]);
				expect(headers("property", '[data-line="no-loan"]')).toEqual([
					"Yours after the loan",
					"Things",
					"Property",
				]);
			},
		);

		it("says i-Invest units aren't in EPF's projection, only when they're entered (#438)", async () => {
			saveSalary();
			own([
				{ ...ITEMS[7], invest: { value: 1_000_000, asAt: "2026-11" } } as Item,
			]);
			const { container, unmount } = await visit();
			const line = rowOf("epf").querySelector('[data-line="epf-invest"]');
			expect(read(line)).toBe(norm(W.epfInvest));
			// After the line that says what the figure rests on.
			expect(line?.previousElementSibling).toHaveAttribute(
				"data-line",
				"basis",
			);
			expect(await axe(container)).toHaveNoViolations();
			unmount();
			own([ITEMS[7]]);
			await visit();
			expect(
				rowOf("epf").querySelector('[data-line="projection"]'),
			).not.toBeNull();
			expect(row("epf")).not.toContain(norm(W.epfInvest));
		});

		behaviour(
			"shows projected figures to RM1,000, and the values typed to the sen (#438)",
			async () => {
				saveSalary();
				// RM 20,000.55 typed: the row keeps its sen; the projection has none.
				own([{ ...ITEMS[0], value: 2_000_055 } as Item]);
				await visit();
				const line = rowOf("asnb").querySelector('[data-line="projection"]');
				expect(read(line)).not.toMatch(/\.\d\d\b/);
				expect(read(line)).toMatch(/RM\s[\d,]+,000 /);
				expect(Number(line?.getAttribute("data-low")) % 100_000).toBe(0);
				expect(Number(line?.getAttribute("data-high")) % 100_000).toBe(0);
				expect(row("asnb")).toContain("RM 20,000.55");
			},
		);

		it("at RM 1 trillion in today's money, says more than it, with no range (#438, CR316-1)", async () => {
			saveSalary();
			// PRS: a market item keeps rates up to 50% (#444); a scheme stops at 15%.
			const big = {
				id: 1,
				kind: "prs",
				name: "",
				asAt: "2026-12",
				value: 10_000_000_000,
				ownRate: 5000,
			} as Item;
			own([big]);
			await visit();
			const line = rowOf("prs").querySelector('[data-line="projection"]');
			expect(read(line)).toBe(norm(W.beyond));
			expect(read(line)).not.toContain(".00");
			expect(read(rowOf("prs").querySelector('[data-line="beyond"]'))).toBe(
				norm(W.beyondNote),
			);
		});

		it("a figure that rounds below RM1,000 reads less than RM 1,000, never RM 0 (CR438-1)", async () => {
			saveSalary(30);
			// RM 400 in a bank account at BNM's record: under RM 500 at 60 in today's money, both ends.
			const bank = { ...ITEMS[3], value: 40_000 } as Item;
			// RM 300 at the person's own 1.00% a year, a year from 60.
			const asnb = { ...ITEMS[0], value: 30_000, ownRate: 100 } as Item;
			own([bank]);
			const view = await visit();
			expect(figures(bank).low).toBe(figures(bank).high);
			expect(figures(bank).high).toBe("RM\u00a00");
			shows("bank", W.atLess(W.basis.bank));
			expect(row("bank")).not.toMatch(/RM 0\b/);
			view.unmount();
			localStorage.clear();
			saveSalary(59);
			own([asnb]);
			await visit();
			expect(figures(asnb, 1).median).toBe("RM\u00a00");
			shows("asnb", W.atLessOwn("1.00%"));
			expect(row("asnb")).not.toMatch(/RM 0\b/);
		});

		behaviour(
			"a range whose ends round to the same RM1,000 shows one figure (CR438-1)",
			async () => {
				saveSalary(59);
				const th = ITEMS[1];
				own([th]);
				await visit();
				const f = figures(th, 1);
				expect(f.low).toBe(f.high);
				shows("th", W.atOne(f.median, W.basis.th));
				expect(row("th")).not.toContain(
					norm(W.atRange(f.low, f.high, W.basis.th)[0]),
				);
			},
		);

		behaviour(
			"only the high estimate at the cap: the middle figure alone, not 'more than' (CR438-2)",
			() => {
				const outcome = (todaysMoney: number) => ({
					rate: 0,
					todaysMoney,
					ringgitOfTheYear: todaysMoney,
					beyondToday: todaysMoney >= PROJECTION_MAX,
					beyondNominal: todaysMoney >= PROJECTION_MAX,
				});
				const entry = (median: number): EntryProjection => ({
					state: "projected",
					on: { basis: "record", record: "asnb", classB: false },
					projection: {
						years: 40,
						inflation: 180,
						basis: "record",
						low: outcome(Math.min(median, 400_000_000_000)),
						median: outcome(median),
						high: outcome(PROJECTION_MAX),
						belowInflation: false,
					},
					withSalary: false,
					yearCapped: false,
				});
				const lines = (median: number) =>
					render(
						<PageLanguage lang={W.path.startsWith("/ms") ? "ms" : "en"}>
							<ProjectionCell
								item={ITEMS[0]}
								entry={entry(median)}
								settings={{ ...savedSettings(), retirementAge: 60 }}
								years={40}
							/>
						</PageLanguage>,
					);
				const view = lines(500_000_000_000);
				const line = view.container.querySelector('[data-line="projection"]');
				expect(read(line)).toBe(
					norm(W.atOne("RM 5,000,000,000", W.basis.asnb)[0]),
				);
				expect(line?.getAttribute("data-high")).toBe("500000000000");
				view.unmount();
				// The middle at the cap too: more than it.
				const capped = lines(PROJECTION_MAX);
				expect(
					read(capped.container.querySelector('[data-line="projection"]')),
				).toBe(norm(W.beyond));
			},
		);

		behaviour(
			"past RM 1 trillion only in ringgit of the year, still shows today's money (CR316-1)",
			async () => {
				saveSalary(37);
				const big = {
					id: 1,
					kind: "prs",
					name: "",
					asAt: "2026-12",
					value: 10_000_000_000,
					ownRate: 5000,
				} as Item;
				own([big]);
				await visit();
				const f = figures(big, 23);
				// RM 749,625,142,441.15, to RM1,000.
				expect(f.median).toBe("RM\u00a0749,625,142,000");
				shows("prs", W.atOwn(f.median, "50.00%"));
				expect(row("prs")).not.toContain(norm(W.beyond));
			},
		);
	});
}
