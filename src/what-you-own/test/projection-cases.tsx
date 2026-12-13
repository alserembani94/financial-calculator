// Tests only (#316): projections on What you own, on the whole page in one language: each entry at
// the retirement age in today's money, a range on its own published record or one figure at the
// person's own rate, the same in ringgit of that year, the below-inflation line, a scheme's latest
// declared rate on its own entry and never beside another's, ASNB's Class B question, the own rate
// and "Use the published record", and the note under the list with no age or with the age reached.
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
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import type { Item } from "../index";
import { entryProjection, savedSettings } from "../projections";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface ProjectionWords {
	path: string;
	listHeading: string;
	save: string;
	edit: (name: string, value: string) => string;
	/** Kind names, as the list shows them (copy §9). */
	names: Record<"asnb" | "th" | "prs" | "fd" | "epf", string>;
	/** Copy §5 and §25. */
	atRange: (age: number, low: string, high: string, basis: string) => string;
	atOwn: (age: number, amount: string, rate: string) => string;
	atDeposit: (age: number, amount: string, rate: string) => string;
	nominalRange: (year: number, low: string, high: string) => string;
	nominal: (year: number, amount: string) => string;
	basis: {
		asnb: string;
		asnbClassB: string;
		th: string;
		sspn: string;
		bank: string;
		epf: string;
	};
	needsRate: (age: number) => string;
	needsDepositRate: (age: number) => string;
	latest: { asnb: string; th: string; sspn: string };
	below: (rate: string, inflation: string) => string;
	belowRecord: (rate: string, inflation: string) => string;
	epfMinimum: string;
	uses: (age: number) => string;
	noAge: string;
	noAgeLink: string;
	ageReached: (age: number, retire: number) => string;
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
	for (const part of copy.querySelectorAll("span, p, li, div, button, a"))
		part.append(" ");
	return norm(copy.textContent ?? "");
};
const named = (text: string) => (name: string) => norm(name) === norm(text);

const kept = () =>
	JSON.parse(localStorage.getItem(whatYouOwnStorageKey) ?? "null") as {
		version: number;
		items: Record<string, unknown>[];
	} | null;

/** Each kind's entry as saved, by id: a scheme of each kind, a market item, a deposit and a house. */
const ITEMS: Item[] = [
	{ id: 1, kind: "asnb", name: "", asAt: "2026-12", value: 2_000_000 },
	{ id: 2, kind: "th", name: "", asAt: "2026-12", value: 1_000_000 },
	{ id: 3, kind: "sspn", name: "", asAt: "2026-12", value: 500_000 },
	{ id: 4, kind: "bank", name: "", asAt: "2026-12", value: 800_000 },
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

/** An entry's figures as the page works them out, formatted: today's money and ringgit of 2056. */
function figures(item: Item, years = 30) {
	const settings = savedSettings();
	const p = entryProjection(item, settings, years);
	if (p?.state !== "projected") throw new Error(`${item.kind} isn't projected`);
	const f = formatRinggit;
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
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		clear();
		clearWhatYouOwn();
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
		list().querySelector(`li[data-kind="${kind}"]`) as HTMLElement;
	const row = (kind: string) => read(rowOf(kind));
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
				expect(row(kind), kind).toContain(
					norm(W.atRange(60, f.low, f.high, basis)),
				);
				expect(row(kind), kind).toContain(
					norm(W.nominalRange(2056, f.lowYear, f.highYear)),
				);
			}
			// EPF on its dividend record, with the salary's contributions.
			const epf = figures({ ...ITEMS[7] });
			expect(row("epf")).toContain("60");
			expect(
				rowOf("epf").querySelector('[data-line="projection"]'),
			).not.toBeNull();
			expect(epf.low).not.toBe(epf.high);
			// Bank savings: even the record's highest is below inflation.
			expect(row("bank")).toContain(norm(W.belowRecord("1.04%", "1.77%")));
			expect(row("th")).not.toContain(norm(W.belowRecord("3.50%", "1.77%")));
			// The note under the list names the retirement age.
			expect(read(note())).toBe(norm(W.uses(60)));
			expect(await axe(container)).toHaveNoViolations();
		});

		it("a deposit at its own rate, a market item waiting for one, and nothing for a house", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const fd = figures(ITEMS[5]);
			expect(row("fd")).toContain(norm(W.atDeposit(60, fd.median, "3.85%")));
			expect(row("fd")).toContain(norm(W.nominal(2056, fd.medianYear)));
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
			const rows = within(list()).getAllByRole("listitem");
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
			expect(row("asnb")).toContain(
				norm(W.atRange(60, f.low, f.high, W.basis.asnbClassB)),
			);
		});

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
			expect(read(form)).toContain(norm(W.below("1.00%", "1.77%")));
			await user.click(within(form).getByRole("button", { name: W.save }));
			await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
			expect(kept()?.items[1]).toMatchObject({ kind: "th", ownRate: 100 });
			const f = figures({ ...ITEMS[1], ownRate: 100 } as Item);
			expect(row("th")).toContain(norm(W.atOwn(60, f.median, "1.00%")));
			expect(row("th")).toContain(norm(W.nominal(2056, f.medianYear)));
			expect(row("th")).toContain(norm(W.below("1.00%", "1.77%")));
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
			expect(row("prs")).toContain(norm(W.atOwn(60, f.median, "-3.00%")));
		});

		it("a scheme's own rate is 0.00% to 50.00%", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			const user = userEvent.setup();
			const form = await edit(user, W.names.th, "RM 10,000.00");
			await user.type(rateBox(form), "51");
			await user.click(within(form).getByRole("button", { name: W.save }));
			expect(rateBox(form)).toHaveAccessibleDescription(
				expect.stringContaining(W.rateScheme),
			);
		});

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

		it("without an age saved, says projections need one and links Salary's form; nothing is projected", async () => {
			own(ITEMS);
			const { container } = await visit();
			expect(read(note())).toBe(norm(`${W.noAge} ${W.noAgeLink}`));
			expect(
				within(note() as HTMLElement).getByRole("link", { name: W.noAgeLink }),
			).toHaveAttribute("href", expect.stringMatching(/\/salary#edit$/));
			expect(list().querySelector('[data-line="projection"]')).toBeNull();
			expect(list().querySelector('[data-line="needs-rate"]')).toBeNull();
			// A scheme's declared rate is a fact about it, shown all the same.
			expect(row("asnb")).toContain(norm(W.latest.asnb));
			expect(await axe(container)).toHaveNoViolations();
		});

		it("with the age saved at the retirement age, says nothing is projected", async () => {
			saveSalary(60);
			own(ITEMS);
			await visit();
			expect(read(note())).toBe(norm(W.ageReached(60, 60)));
			expect(list().querySelector('[data-line="projection"]')).toBeNull();
		});
	});
}
