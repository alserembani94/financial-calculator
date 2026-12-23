// Tests only (#312): net worth, the split by when money can be used and what's owed, on the whole
// What you own page in one language. WhatYouOwnScreen.net-worth.test.tsx runs it in English and
// .net-worth.ms.test.tsx in Malay, each with every expected word typed from
// docs/research/what-you-own-copy.md (§3, §4, §6) and Commitments' kind names, never imported from
// the wording modules, so a change of words fails here first.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { Line } from "#/commitments";
import { commitmentsStorageKey } from "#/commitments/storage";
import { stubResizableWidth } from "#/design-system/test/width";
import { NO_VALUES } from "#/prefill/link";
import { dropUnsaved, keepUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { describeInEnglish, inEnglish } from "#/site/test/in-english";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface NetWorthWords {
	path: string;
	commitmentsPath: string;
	hero: string;
	heroLine: (own: string, owe: string) => string;
	withoutEpf: string;
	/** The hero's line with a salary saved (copy §3, #313). */
	heroLeft: string;
	negative: string;
	uncounted: (count: number) => string;
	addOn: (count: number) => string;
	splitHeading: string;
	/** The four groups in order, each with its name and note (copy §4). */
	groups: [string, string][];
	/** The bar's text alternative, given each figure as shown. */
	bar: (own: string, figures: [string, string][]) => string;
	oweHeading: string;
	notGiven: string;
	change: string;
	none: string;
	/** Commitments' kind names (its copy), as What you owe names a line with no name of its own. */
	kinds: { house: string; card: string; personal: string; bnpl: string };
	listHeading: string;
	/** "Against your commitments" and "How it's worked out" (copy §8, §22): they move at lg. */
	againstHeading: string;
	workingHeading: string;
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
		"span, p, li, div, h1, h2, h3, a, ul",
	))
		part.append(" ");
	return norm(copy.textContent ?? "");
};
const figure = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`);

const salaryAt = (age: number) =>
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
const own = (items: unknown[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 2, items }),
	);
const owing = (lines: Partial<Line>[]) =>
	JSON.stringify({
		lines: lines.map((line, i) => ({
			id: i + 1,
			name: "",
			enteredIn: "2026-12",
			...line,
		})),
	});
const commitments = (lines: Partial<Line>[]) =>
	localStorage.setItem(commitmentsStorageKey, owing(lines));
/** Another tab's change to storage, as the browser tells this one. */
const fromOtherTab = (key: string | null, value: string | null) =>
	act(() => {
		if (key === null) localStorage.clear();
		else if (value === null) localStorage.removeItem(key);
		else localStorage.setItem(key, value);
		window.dispatchEvent(new StorageEvent("storage", { key }));
	});

/** EPF under 55 by account: RM 45,000.00, RM 9,000.00 and RM 6,000.00. */
const EPF = {
	id: 1,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
	enteredOn: "2026-12-01",
};
/**
 * The worked case: a bank account, PRS, a house and EPF (RM 542,500.50 in all) against a house
 * loan, a card and a personal loan with no amount owed (RM 388,200.00 counted), with rent, which
 * owes nothing.
 */
const ITEMS = [
	EPF,
	{
		id: 2,
		kind: "bank",
		name: "Salary account",
		asAt: "2026-12",
		value: 1_250_050,
	},
	{ id: 3, kind: "prs", name: "", asAt: "2026-12", value: 1_000_000 },
	{ id: 4, kind: "property", name: "", asAt: "2026-12", value: 46_000_000 },
];
const LINES: Partial<Line>[] = [
	{ kind: "house", amount: 185_000, name: "Rumah Kajang", owed: 38_200_000 },
	{ kind: "rent", amount: 150_000 },
	{ kind: "card", amount: 620_000 },
	{ kind: "personal", amount: 42_000 },
];

/** Colours that would read as a signal: errors, success, and the measures' own two (brand.md). */
const SIGNAL =
	/\b(?:bg|text|border|fill|stroke)-(?:\S*(?:red|green|amber|blue|error|success|danger|warning|signal|concern|clear)\S*)/;

export function netWorthCases(W: NetWorthWords) {
	const behaviour = inEnglish(W.path);
	const behaviours = describeInEnglish(W.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		dropUnsaved();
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
		return { router, ...view };
	}
	const hero = () => screen.getByRole("region", { name: W.hero });
	const split = () => screen.queryByRole("region", { name: W.splitHeading });
	const owe = () => screen.getByRole("region", { name: W.oweHeading });
	const sen = (name: string) => figure(name)?.getAttribute("data-sen");

	describe(`${W.path}: net worth, the split and what's owed (#312)`, () => {
		it("shows net worth with how it's made and Without EPF, says by it that a loan isn't counted, and leaves the link to What you owe (#438)", async () => {
			salaryAt(30);
			own(ITEMS);
			commitments(LINES);
			const { container } = await visit();
			expect(read(hero())).toBe(
				norm(
					// Take-home RM 4,268.20 less RM 4,080.00 of commitments a month (#313).
					`${W.hero} RM 154,300.50 ${W.heroLine("RM 542,500.50", "RM 388,200.00")} ${W.withoutEpf} RM 94,300.50 ${W.uncounted(1)} ${W.heroLeft} RM 188.20`,
				),
			);
			expect(sen("net-worth")).toBe("15430050");
			expect(sen("own")).toBe("54250050");
			expect(sen("without-epf")).toBe("9430050");
			// The way to Commitments is under the lines it's about (PM312-1), never on the net worth
			// card; the measures' card has its own, where the ratios aren't shown (#438).
			expect(within(hero()).queryByRole("link")).toBeNull();
			const sections = screen
				.getAllByRole("link", { name: W.addOn(1) })
				.map((link) => link.closest("section"));
			expect(sections).toContain(owe());
			expect(sections).not.toContain(hero());
			// Above zero, no line says so.
			expect(within(hero()).queryByText(W.negative)).toBeNull();
			expect(await axe(container)).toHaveNoViolations();
		});

		it("splits what's owned by when it can be used, EPF by account and PRS 70/30, as a bar with every figure in its text and a legend to read", async () => {
			salaryAt(30);
			own(ITEMS);
			await visit();
			const card = split();
			if (!card) throw new Error("no split");
			const FIGURES: [string, string][] = [
				["RM 18,500.50", "3.41%"],
				["RM 12,000.00", "2.21%"],
				["RM 52,000.00", "9.59%"],
				["RM 460,000.00", "84.79%"],
			];
			const bar = within(card).getByRole("img");
			expect(norm(bar.getAttribute("aria-label") ?? "")).toBe(
				norm(W.bar("RM 542,500.50", FIGURES)),
			);
			// The legend: each group's name, amount and share, then its note, in the bar's order,
			// every row laid out the same (PM312-5).
			expect([...card.querySelectorAll("li")].map((li) => read(li))).toEqual(
				W.groups.map(([name, note], i) =>
					norm(`${name} ${FIGURES[i][0]} ${FIGURES[i][1]} ${note}`),
				),
			);
			expect(read(card).startsWith(norm(W.splitHeading))).toBe(true);
			expect(
				["now", "set", "locked", "things"].map((group) =>
					sen(`group-${group}`),
				),
			).toEqual(["1850050", "1200000", "5200000", "46000000"]);
			// A segment for each group with money in it, sized by its amount.
			expect(
				[...bar.querySelectorAll("[data-group]")].map(
					(segment) => (segment as HTMLElement).style.flexGrow,
				),
			).toEqual(["1850050", "1200000", "5200000", "46000000"]);
		});

		behaviour(
			"splits EPF from 55 as Akaun 55 available now and Akaun Emas locked, and keeps a group with nothing in its legend, with no segment",
			async () => {
				salaryAt(56);
				own([{ ...EPF, epf: { akaun55: 30_000_000, emas: 1_000_000 } }]);
				await visit();
				const card = split();
				if (!card) throw new Error("no split");
				expect(
					["now", "set", "locked", "things"].map((group) =>
						sen(`group-${group}`),
					),
				).toEqual(["30000000", "0", "1000000", "0"]);
				expect(
					[
						...within(card).getByRole("img").querySelectorAll("[data-group]"),
					].map((segment) => segment.getAttribute("data-group")),
				).toEqual(["now", "locked"]);
				expect(card.querySelectorAll("li")).toHaveLength(4);
				// All of it is EPF.
				expect(sen("without-epf")).toBe("0");
			},
		);

		behaviour(
			"splits EPF saved under 55 as the list shows it once the age saved is 55: all three moved into Akaun 55, available now",
			async () => {
				salaryAt(55);
				own([EPF]);
				await visit();
				expect(
					["now", "set", "locked", "things"].map((group) =>
						sen(`group-${group}`),
					),
				).toEqual(["6000000", "0", "0", "0"]);
			},
		);

		it("lists what's owed from Commitments, read only: loans and cards, each with what's owed or that it wasn't given, and the way to add it", async () => {
			commitments(LINES);
			const { container } = await visit();
			const card = owe();
			expect([...card.querySelectorAll("li")].map((li) => read(li))).toEqual([
				norm(`Rumah Kajang ${W.kinds.house} RM 382,000.00`),
				norm(`${W.kinds.card} RM 6,200.00`),
				norm(`${W.kinds.personal} ${W.notGiven}`),
			]);
			expect(sen("owe")).toBe("38820000");
			// Read only: no field, no button, one link to Commitments.
			expect(within(card).queryAllByRole("textbox")).toEqual([]);
			expect(within(card).queryAllByRole("button")).toEqual([]);
			expect(within(card).getAllByRole("link")).toHaveLength(1);
			expect(
				within(card).getByRole("link", { name: W.addOn(1) }),
			).toHaveAttribute("href", W.commitmentsPath);
			// The sentence the link's "it" is about comes just before it (PM312-1).
			expect(read(card).endsWith(norm(`${W.uncounted(1)} ${W.addOn(1)}`))).toBe(
				true,
			);
			expect(await axe(container)).toHaveNoViolations();
		});

		behaviour(
			"counts a BNPL plan's payments left × its amount, with no interest (#446)",
			async () => {
				commitments([
					// 3 × RM 150.00 left every two weeks: RM 450.00 owed.
					{
						kind: "bnpl",
						amount: 15_000,
						paymentsLeft: 3,
						often: "fortnightly",
					},
				]);
				await visit();
				expect(read(owe())).toBe(
					norm(
						`${W.oweHeading} RM 450.00 ${W.kinds.bnpl} RM 450.00 ${W.change}`,
					),
				);
				expect(sen("owe")).toBe("45000");
				// Counted: no "Add it on Commitments" that couldn't be done there.
				expect(within(owe()).getAllByRole("link")).toHaveLength(1);
				expect(
					within(owe()).getByRole("link", { name: W.change }),
				).toHaveAttribute("href", W.commitmentsPath);
			},
		);

		it("says how many loans aren't counted, BNPL with them, and links to change them once every one is counted", async () => {
			commitments([
				{ kind: "personal", amount: 42_000 },
				// Saved with no payments left (#446): nothing to multiply, so no amount owed.
				{ kind: "bnpl", amount: 10_000 },
			]);
			await visit();
			expect(read(owe())).toBe(
				norm(
					`${W.oweHeading} RM 0.00 ${W.kinds.personal} ${W.notGiven} ${W.kinds.bnpl} ${W.notGiven} ${W.uncounted(2)} ${W.addOn(2)}`,
				),
			);
			// None counted: the total beside the heading is still there, at RM 0.00, as the net
			// worth card's "minus what you owe RM 0.00" (CR312-4, QA312-4).
			expect(sen("owe")).toBe("0");
			// Said by the net worth figure too, which it changes (#438).
			expect(read(hero())).toContain(norm(W.uncounted(2)));
			expect(within(hero()).queryByRole("link")).toBeNull();
			expect(
				within(owe()).getByRole("link", { name: W.addOn(2) }),
			).toHaveAttribute("href", W.commitmentsPath);
			// Every one counted: no count, and the card's link changes them.
			dropUnsaved();
			await fromOtherTab(
				commitmentsStorageKey,
				owing([{ kind: "card", amount: 50_000 }]),
			);
			expect(read(owe())).not.toContain(norm(W.uncounted(1)));
			expect(read(hero())).not.toContain(norm(W.uncounted(1)));
			expect(hero().querySelector('[data-note="hero-uncounted"]')).toBeNull();
			expect(figure("owe")?.closest("section")).toBe(owe());
			expect(within(owe()).getAllByRole("link")).toHaveLength(1);
			expect(
				within(owe()).getByRole("link", { name: W.change }),
			).toHaveAttribute("href", W.commitmentsPath);
		});

		it("leaves out a loan past its last month, and with none owing says where they come from", async () => {
			commitments([
				// 3 months from August 2026: ended by December.
				{
					kind: "car",
					amount: 65_000,
					enteredIn: "2026-08",
					monthsLeft: 3,
					owed: 195_000,
				},
				{ kind: "insurance", amount: 20_000 },
			]);
			await visit();
			expect(read(owe())).toBe(norm(`${W.oweHeading} ${W.none}`));
			expect(within(owe()).queryByRole("link")).toBeNull();
			expect(figure("owe")).toBeNull();
			expect(read(hero())).toBe(
				norm(
					`${W.hero} RM 0.00 ${W.heroLine("RM 0.00", "RM 0.00")} ${W.withoutEpf} RM 0.00`,
				),
			);
		});

		it("shows net worth below zero plainly, with its line and no signal colour anywhere in the results", async () => {
			own([{ id: 2, kind: "bank", name: "", asAt: "2026-12", value: 250_000 }]);
			commitments([{ kind: "card", amount: 2_500_000 }]);
			const { container } = await visit();
			expect(read(hero())).toBe(
				norm(
					`${W.hero} -RM 22,500.00 ${W.heroLine("RM 2,500.00", "RM 25,000.00")} ${W.withoutEpf} -RM 22,500.00 ${W.negative}`,
				),
			);
			expect(sen("net-worth")).toBe("-2250000");
			// In the card's own small secondary style, as its other lines (PM312-4).
			const negative = hero().querySelector('[data-note="negative"]');
			expect(negative?.getAttribute("class") ?? "").toBe("");
			expect(negative?.parentElement?.parentElement?.className).toContain(
				"text-small text-content-secondary",
			);
			const results = [hero(), split(), owe()].flatMap((region) =>
				region
					? [region, ...region.querySelectorAll("*")].map(
							(el) => el.getAttribute("class") ?? "",
						)
					: [],
			);
			expect(results.filter((cls) => SIGNAL.test(cls))).toEqual([]);
			// The check sees a signal colour when there is one.
			expect(SIGNAL.test("flex text-signal-concern")).toBe(true);
			expect(SIGNAL.test("bg-red-700")).toBe(true);
			expect(await axe(container)).toHaveNoViolations();
		});

		behaviour(
			"shows no split with nothing owned: EPF not entered, nothing else",
			async () => {
				await visit();
				expect(split()).toBeNull();
				expect(read(owe())).toBe(norm(`${W.oweHeading} ${W.none}`));
			},
		);

		it("owning nothing but owing, says more is owed, with no split (QA312-2)", async () => {
			commitments([{ kind: "card", amount: 1 }]);
			await visit();
			expect(split()).toBeNull();
			expect(read(hero())).toBe(
				norm(
					`${W.hero} -RM 0.01 ${W.heroLine("RM 0.00", "RM 0.01")} ${W.withoutEpf} -RM 0.01 ${W.negative}`,
				),
			);
		});

		behaviour(
			"owning 1 sen, shows the split with all of it in its group (QA312-3)",
			async () => {
				own([{ id: 2, kind: "bank", name: "", asAt: "2026-12", value: 1 }]);
				await visit();
				const card = split();
				if (!card) throw new Error("no split");
				expect(read(card.querySelector('li[data-group="now"]'))).toBe(
					norm(`${W.groups[0][0]} RM 0.01 100.00% ${W.groups[0][1]}`),
				);
				expect(
					[
						...within(card).getByRole("img").querySelectorAll("[data-group]"),
					].map((segment) => segment.getAttribute("data-group")),
				).toEqual(["now"]);
			},
		);

		behaviour(
			"counts a bank account at RM 0 as nothing in what's owned and net worth, beside the rest (#450)",
			async () => {
				own([
					EPF,
					{ id: 2, kind: "bank", name: "Joint", asAt: "2026-12", value: 0 },
					{ id: 3, kind: "prs", name: "", asAt: "2026-12", value: 1_000_000 },
				]);
				await visit();
				expect(
					within(screen.getByRole("region", { name: W.listHeading })).getByText(
						"Joint",
					),
				).toBeInTheDocument();
				// EPF's RM 60,000.00 and PRS's RM 10,000.00; the empty account adds nothing.
				expect(sen("own")).toBe("7000000");
				expect(sen("net-worth")).toBe("7000000");
				expect(sen("without-epf")).toBe("1000000");
			},
		);

		behaviour(
			"splits Your map's one figure from 55 as locked until it's split on the EPF form, then by account (CR312-1)",
			async () => {
				salaryAt(57);
				own([
					{ ...EPF, epf: { akaun55: 10_000_000, emas: 0 }, combined: true },
				]);
				const { unmount } = await visit();
				expect(
					["now", "set", "locked", "things"].map((group) =>
						sen(`group-${group}`),
					),
				).toEqual(["0", "0", "10000000", "0"]);
				unmount();
				// Split on the form: Akaun 55 available now, Akaun Emas locked.
				own([{ ...EPF, epf: { akaun55: 7_000_000, emas: 3_000_000 } }]);
				await visit();
				expect(
					["now", "set", "locked", "things"].map((group) =>
						sen(`group-${group}`),
					),
				).toEqual(["7000000", "0", "3000000", "0"]);
			},
		);

		behaviour(
			"follows Commitments changed in another tab, and all of storage cleared",
			async () => {
				own(ITEMS.slice(1));
				await visit();
				expect(sen("net-worth")).toBe("48250050");
				await fromOtherTab(
					commitmentsStorageKey,
					owing([{ kind: "card", amount: 50_000 }]),
				);
				expect(sen("net-worth")).toBe("48200050");
				expect(read(owe())).toContain(norm(`${W.kinds.card} RM 500.00`));
				// Clear saved details in the other tab removes the record.
				await fromOtherTab(commitmentsStorageKey, null);
				expect(sen("net-worth")).toBe("48250050");
				expect(read(owe())).toBe(norm(`${W.oweHeading} ${W.none}`));
				localStorage.setItem(
					commitmentsStorageKey,
					owing([{ kind: "card", amount: 1 }]),
				);
				own(ITEMS.slice(1));
				await fromOtherTab(salaryStorageKey, null);
				// Another record's change doesn't read Commitments again.
				expect(sen("owe")).toBeUndefined();
				// Lines on screen first, so the clear has something to take away (CR312-2, QA312-1).
				await fromOtherTab(
					commitmentsStorageKey,
					owing([{ kind: "card", amount: 1 }]),
				);
				expect(sen("owe")).toBe("1");
				expect(read(owe())).toContain(norm(`${W.kinds.card} RM 0.01`));
				// All of storage cleared (a `null` key): what's owed goes too, with what's owned.
				await fromOtherTab(null, null);
				expect(sen("owe")).toBeUndefined();
				expect(read(owe())).toBe(norm(`${W.oweHeading} ${W.none}`));
				expect(sen("net-worth")).toBe("0");
			},
		);

		behaviour(
			"shows a link's unsaved lines as every page does, and doesn't swap them for what another tab saves",
			async () => {
				keepUnsaved({
					values: NO_VALUES,
					notes: { unusable: false, askedYear: null },
					details: false,
					commitments: [
						{
							id: 1,
							kind: "card",
							amount: 70_000,
							name: "",
							enteredIn: "2026-12",
						},
					],
				});
				commitments([{ kind: "card", amount: 50_000 }]);
				await visit();
				expect(sen("owe")).toBe("70000");
				await fromOtherTab(
					commitmentsStorageKey,
					owing([{ kind: "card", amount: 90_000 }]),
				);
				expect(sen("owe")).toBe("70000");
			},
		);

		// From lg the card heads the page's result column (#418, spec #415): the column, the card and
		// the split under it ("By when you can use it"), stays in view while it fits the window, so
		// nothing scrolls under the card and none of the column is hidden (#322, WCAG 2.4.11).
		behaviours("the net worth card on a laptop", () => {
			const column = () =>
				hero().closest<HTMLElement>("[data-column='result']");
			const sticks = () => hero().closest("[data-sticks]");
			/** The column's height in the browser, which jsdom doesn't lay out. */
			const tall = (px: number) =>
				vi
					.spyOn(HTMLElement.prototype, "offsetHeight", "get")
					.mockImplementation(function (this: HTMLElement) {
						return this.querySelector?.('[data-figure="net-worth"]') ? px : 0;
					});
			let observed: (() => void)[] = [];
			beforeEach(() => {
				observed = [];
				vi.stubGlobal(
					"ResizeObserver",
					class {
						constructor(callback: () => void) {
							observed.push(callback);
						}
						observe() {}
						disconnect() {}
					},
				);
			});
			afterEach(() => vi.restoreAllMocks());

			it("stays in view from laptop width with the split under it, while it fits the window, and not on a phone", async () => {
				const width = stubResizableWidth(true);
				tall(300);
				own(ITEMS.slice(1));
				await visit();
				expect(column()).toHaveAttribute("data-sticks");
				expect(column()?.className).toMatch(/(^| )lg:sticky( |$)/);
				// One sticky column: the card and the split in it, and nothing else sticks.
				expect(split()?.closest("[data-column='result']")).toBe(column());
				expect(document.querySelectorAll("[data-sticks]")).toHaveLength(1);
				width.resize(false);
				expect(sticks()).toBeNull();
				expect(column()).toBeNull();
				width.resize(true);
				expect(column()).toHaveAttribute("data-sticks");
			});

			it("scrolls with the page when it's taller than the window with 2rem above and below", async () => {
				stubResizableWidth(true);
				vi.stubGlobal("innerHeight", 800);
				const height = tall(800 - 64 + 1);
				own(ITEMS.slice(1));
				await visit();
				expect(column()).not.toHaveAttribute("data-sticks");
				expect(column()?.className).not.toMatch(/sticky/);
				// At the edge it fits: 2rem of 16px above and below.
				height.mockImplementation(function (this: HTMLElement) {
					return this.querySelector?.('[data-figure="net-worth"]')
						? 800 - 64
						: 0;
				});
				act(() => {
					for (const callback of observed) callback();
				});
				expect(column()).toHaveAttribute("data-sticks");
			});

			it("loaded narrow, then widened into a window too short for it, scrolls with the page (QA312-5)", async () => {
				const width = stubResizableWidth(false);
				vi.stubGlobal("innerHeight", 300);
				tall(400);
				own(ITEMS.slice(1));
				await visit();
				expect(sticks()).toBeNull();
				width.resize(true);
				// The fit is watched from the moment it's wide, and it doesn't fit.
				expect(observed.length).toBeGreaterThanOrEqual(1);
				expect(column()).not.toBeNull();
				expect(column()).not.toHaveAttribute("data-sticks");
			});

			it("keeps the list, and the focus in it, when the window crosses lg; the results move", async () => {
				const width = stubResizableWidth(true);
				tall(300);
				own(ITEMS.slice(1));
				await visit();
				const list = screen.getByRole("region", { name: W.listHeading });
				expect(list.closest("[data-column]")).toBe(
					document.querySelector("[data-column='inputs']"),
				);
				const [button] = within(list).getAllByRole("button");
				act(() => button.focus());
				width.resize(false);
				expect(column()).toBeNull();
				expect(button.isConnected).toBe(true);
				expect(button).toHaveFocus();
				width.resize(true);
				expect(column()).not.toBeNull();
				expect(button).toHaveFocus();
			});

			it("keeps How it's worked out open and focused, and a link's focus in Against your commitments, both ways (CR418-1)", async () => {
				const width = stubResizableWidth(true);
				tall(300);
				own(ITEMS.slice(1));
				await visit();
				const working = () =>
					screen.getByRole("button", { name: W.workingHeading });
				act(() => working().click());
				act(() => working().focus());
				expect(working()).toHaveAttribute("aria-expanded", "true");
				width.resize(false);
				expect(column()).toBeNull();
				expect(working()).toHaveAttribute("aria-expanded", "true");
				expect(working()).toHaveFocus();
				width.resize(true);
				expect(
					document.querySelector("[data-column='more']")?.contains(working()),
				).toBe(true);
				expect(working()).toHaveAttribute("aria-expanded", "true");
				expect(working()).toHaveFocus();
				const link = () =>
					within(
						screen.getByRole("region", { name: W.againstHeading }),
					).getAllByRole("link")[0];
				act(() => link().focus());
				width.resize(false);
				expect(link()).toHaveFocus();
				width.resize(true);
				expect(link()).toHaveFocus();
			});

			it("never sticks on a phone, whatever its height", async () => {
				stubResizableWidth(false);
				tall(100);
				own(ITEMS.slice(1));
				await visit();
				expect(sticks()).toBeNull();
				expect(observed).toEqual([]);
			});
		});

		behaviour(
			"names the list and the results apart: what's owned is the list, what's owed its own card",
			async () => {
				await visit();
				expect(
					screen.getByRole("region", { name: W.listHeading }),
				).toBeInTheDocument();
				expect(owe()).toBeInTheDocument();
			},
		);
	});
}
