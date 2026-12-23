// Tests only (#420): Your map's Safety buffer and What you owe tiles on the whole page in one
// language. MapScreen.tiles.test.tsx runs it in English and .tiles.ms.test.tsx in Malay, each with
// every expected word typed from spec #415, decisions #403 and #405 and What you own's copy, never
// imported from the wording modules, so a change of words fails here first. Every figure is checked
// against What you own's own page, rendered from the same storage in the same tab (the Net worth
// tile's are in ./net-worth-cases.tsx).

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { Line } from "#/commitments";
import { commitmentsStorageKey } from "#/commitments/storage";
import { dropUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";

/** The words a language's run expects, typed from the copy. */
export interface MapTileWords {
	/** The language's address prefix: "" or "/ms". */
	prefix: string;
	buffer: {
		title: string;
		/** The figure's unit. */
		unit: string;
		covers: (months: string) => string;
		/** What you own's working: "Available now {RM} ÷ commitments {RM} a month." */
		working: (available: string, commitments: string) => string;
		cells: (months: string) => string;
		cellsPast: (months: string) => string;
		cellsEnd: string;
		addCommitments: string;
		noCommitments: string;
		/** In place of `covers` with nothing available now (PM420-6). */
		nothingNow: string;
	};
	owe: {
		title: string;
		from: (count: number) => string;
		none: string;
		uncounted: (count: number) => string;
		kinds: string;
		/** Commitments' kind names. */
		house: string;
		card: string;
		car: string;
		prompt: string;
	};
	see: { commitments: string; whatYouOwn: string };
}

const norm = (value: string) =>
	value.replace(/\s+/g, " ").replaceAll("\u2060", "").trim();
/** A node's text as it reads, each part apart from the next. */
const read = (node: Element | null | undefined) => {
	if (!node) return "";
	const copy = node.cloneNode(true) as Element;
	for (const part of copy.querySelectorAll("p, li, div, h2, a, span"))
		part.append(" ");
	return norm(copy.textContent ?? "");
};

const salary = (more: Record<string, unknown> = {}) =>
	localStorage.setItem(
		salaryStorageKey,
		JSON.stringify({
			salary: 500_000,
			age: 30,
			status: "single",
			children: 0,
			skbbk: true,
			zakat: false,
			wifeDeduction: false,
			savedOn: "2026-12-01",
			...more,
		}),
	);
const own = (items: Record<string, unknown>[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({
			version: 5,
			items: items.map((item, i) => ({
				id: i + 1,
				name: "",
				asAt: "2026-12",
				...item,
			})),
		}),
	);
const commitments = (lines: Partial<Line>[]) =>
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: lines.map((line, i) => ({
				id: i + 1,
				name: "",
				enteredIn: "2026-12",
				...line,
			})),
		}),
	);

/**
 * Available now (What you own's group, copy §4): a bank account of RM 5,000.00 and EPF's Akaun
 * Fleksibel of RM 6,000.00, RM 11,000.00 in all. Not available now: a fixed deposit and SSPN (set
 * purposes), PRS (set purposes and locked), EPF's Persaraan and Sejahtera and its i-Invest units
 * (locked, set) and a house (property): RM 1,000,000.00 more, none of it counted.
 */
const OWNED = [
	{ kind: "bank", value: 500_000 },
	{
		kind: "epf",
		epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
		invest: { value: 2_000_000, asAt: "2026-12" },
		enteredOn: "2026-12-01",
	},
	{ kind: "fd", value: 1_000_000 },
	{ kind: "sspn", value: 300_000 },
	{ kind: "prs", value: 700_000 },
	{ kind: "property", value: 90_600_000 },
];
/** RM 4,400.00 a month: RM 11,000.00 covers 2.5 months of it. */
const COMMITTED: Partial<Line>[] = [
	{ kind: "car", amount: 290_000 },
	{ kind: "rent", amount: 150_000 },
];
/**
 * A house loan with RM 100,000.00 owed, a second one with RM 50,000.00, a card of RM 6,200.00
 * (RM 156,200.00 owed); a personal loan with no amount owed, not counted; rent, which owes
 * nothing; and a car loan whose last month was November, owing nothing more.
 */
const OWING: Partial<Line>[] = [
	{ kind: "house", amount: 185_000, owed: 10_000_000 },
	{ kind: "card", amount: 620_000 },
	{ kind: "house", amount: 90_000, owed: 5_000_000 },
	{ kind: "personal", amount: 42_000 },
	{ kind: "rent", amount: 150_000 },
	{
		kind: "car",
		amount: 90_000,
		owed: 5_000_000,
		monthsLeft: 2,
		enteredIn: "2026-10",
	},
];

export function mapTileCases(W: MapTileWords) {
	const behaviour = inEnglish(`${W.prefix}/map`);
	const path = `${W.prefix}/map`;
	const tile = (id: string) =>
		document.querySelector<HTMLElement>(`[data-tile="${id}"]`);
	const variant = (id: string) =>
		tile(id)
			?.querySelector("[data-tile-variant]")
			?.getAttribute("data-tile-variant");
	const figure = (id: string, name: string) =>
		tile(id)?.querySelector<HTMLElement>(`[data-figure="${name}"]`) ?? null;
	const link = (id: string) =>
		within(tile(id) as HTMLElement).getByRole("link");

	async function visit(at: string) {
		const router = getRouter(createMemoryHistory({ initialEntries: [at] }));
		await act(() => router.load());
		const view = render(<RouterProvider router={router} />);
		await screen.findByRole("heading", { level: 1 });
		return view;
	}
	/** What you own's own figures, from the same storage and tab, in place of what's rendered. */
	async function onWhatYouOwn() {
		cleanup();
		const { unmount } = await visit(`${W.prefix}/what-you-own`);
		const at = (name: string, attribute: string) =>
			document
				.querySelector(`main [data-figure="${name}"]`)
				?.getAttribute(attribute) ?? null;
		const shown = {
			tenths: at("months", "data-tenths"),
			commitments: at("commitments", "data-sen"),
			owe: at("owe", "data-sen"),
		};
		unmount();
		return shown;
	}

	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-07T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
		clear();
		dropUnsaved();
		localStorage.clear();
		sessionStorage.clear();
	});

	describe("Your map: the Safety buffer tile (#420, stories 23 to 27, decision #403)", () => {
		it("months of commitments What you own's available now covers, to one decimal, as What you own gives them, with the month cells", async () => {
			salary();
			own(OWNED);
			commitments(COMMITTED);
			const expected = await onWhatYouOwn();
			expect(expected).toMatchObject({ tenths: "25", commitments: "440000" });
			await visit(path);
			expect(variant("buffer")).toBe("plain");
			expect(figure("buffer", "months")?.getAttribute("data-tenths")).toBe(
				expected.tenths,
			);
			const available = figure("buffer", "available");
			expect(available?.getAttribute("data-commitments")).toBe(
				expected.commitments,
			);
			// Only the available-now group: RM 11,000.00 of RM 1,011,000.00 owned.
			expect(available?.getAttribute("data-sen")).toBe("1100000");
			expect(read(tile("buffer"))).toBe(
				`${W.buffer.title} 2.5 ${W.buffer.unit} ${W.buffer.covers("2.5")} ${W.buffer.working("RM 11,000.00", "RM 4,400.00")} ${W.buffer.cellsEnd} ${W.see.whatYouOwn} →`,
			);
			const picture = tile("buffer")?.querySelector(
				'[data-picture="months"]',
			) as HTMLElement;
			// From tile-sm (16rem) only: no picture in a small tile.
			expect(picture.className).toContain("hidden");
			expect(picture.className).toContain("@tile-sm/tile:block");
			expect(
				norm(
					picture.querySelector('[role="img"]')?.getAttribute("aria-label") ??
						"",
				),
			).toBe(W.buffer.cells("2.5"));
			expect(
				[...picture.querySelectorAll<HTMLElement>("[data-cell]")].map(
					(cell) => cell.dataset.fill,
				),
			).toEqual(["1", "1", "0.5", ...Array(9).fill("0")]);
			expect(link("buffer")).toHaveAttribute(
				"href",
				`${W.prefix}/what-you-own`,
			);
			expect(link("buffer")).toHaveAccessibleDescription(W.see.whatYouOwn);
			// Months only: no band, signal, target or AKPK line (#403, 3).
			const words = read(tile("buffer"));
			expect(words).not.toMatch(/AKPK|3 to 6|3 hingga 6|enough|cukup baik/i);
			expect(tile("buffer")?.querySelector('[data-slot="signal"]')).toBeNull();
			expect(await axe(tile("buffer") as HTMLElement)).toHaveNoViolations();
		});

		behaviour(
			"a line still running this month that ends in a few months counts, as What you own counts it this month (QA420-1)",
			async () => {
				salary();
				own(OWNED);
				// RM 4,400.00 and a personal loan of RM 600.00 with 3 months left from December: it runs
				// in December, January and February, so it counts this month (RM 5,000.00 a month).
				commitments([
					...COMMITTED,
					{
						kind: "personal",
						amount: 60_000,
						monthsLeft: 3,
						enteredIn: "2026-12",
					},
				]);
				const expected = await onWhatYouOwn();
				expect(expected).toMatchObject({ tenths: "22", commitments: "500000" });
				await visit(path);
				expect(figure("buffer", "months")?.getAttribute("data-tenths")).toBe(
					expected.tenths,
				);
				expect(
					figure("buffer", "available")?.getAttribute("data-commitments"),
				).toBe(expected.commitments);
				expect(read(tile("buffer"))).toContain(W.buffer.covers("2.2"));
			},
		);

		it("a little available now, under a twentieth of a month, is 0.0 months and still covers some: the covers line, not nothing (PM420-6)", async () => {
			salary();
			own([{ kind: "bank", value: 10_000 }]);
			commitments(COMMITTED);
			await visit(path);
			expect(figure("buffer", "months")?.getAttribute("data-tenths")).toBe("0");
			expect(read(tile("buffer"))).toContain(W.buffer.covers("0.0"));
			expect(read(tile("buffer"))).not.toContain(W.buffer.nothingNow);
		});

		it("past 12 months: every cell full, and the text alternative says there's more", async () => {
			salary();
			own([{ kind: "bank", value: 6_730_000 }]);
			commitments([{ kind: "car", amount: 440_000 }]);
			await visit(path);
			// RM 67,300.00 ÷ RM 4,400.00 = 15.295…: 15.3 months.
			expect(figure("buffer", "months")?.getAttribute("data-tenths")).toBe(
				"153",
			);
			expect(read(tile("buffer"))).toContain(W.buffer.covers("15.3"));
			const cells = tile("buffer")?.querySelector('[role="img"]');
			expect(norm(cells?.getAttribute("aria-label") ?? "")).toBe(
				W.buffer.cellsPast("15.3"),
			);
			expect(
				[...(cells?.querySelectorAll<HTMLElement>("[data-cell]") ?? [])].every(
					(cell) => cell.dataset.fill === "1",
				),
			).toBe(true);
			expect((await onWhatYouOwn()).tenths).toBe("153");
		});

		behaviour(
			"exactly 12 months fills every cell, and isn't said to be more",
			async () => {
				salary();
				own([{ kind: "bank", value: 5_280_000 }]);
				commitments([{ kind: "car", amount: 440_000 }]);
				await visit(path);
				expect(figure("buffer", "months")?.getAttribute("data-tenths")).toBe(
					"120",
				);
				const cells = tile("buffer")?.querySelector('[role="img"]');
				expect(norm(cells?.getAttribute("aria-label") ?? "")).toBe(
					W.buffer.cells("12.0"),
				);
				expect(cells?.querySelectorAll('[data-fill="1"]')).toHaveLength(12);
			},
		);

		behaviour(
			"from 60, EPF's Akaun Emas is available now too, as What you own reads it by the saved age",
			async () => {
				salary({ age: 61 });
				own([
					{
						kind: "epf",
						epf: { akaun55: 1_000_000, emas: 100_000 },
						enteredOn: "2026-12-01",
					},
				]);
				commitments([{ kind: "car", amount: 440_000 }]);
				const expected = await onWhatYouOwn();
				cleanup();
				await visit(path);
				// RM 11,000.00 ÷ RM 4,400.00: Akaun 55 and Akaun Emas both.
				expect(figure("buffer", "available")?.getAttribute("data-sen")).toBe(
					"1100000",
				);
				expect(figure("buffer", "months")?.getAttribute("data-tenths")).toBe(
					expected.tenths,
				);
				expect(expected.tenths).toBe("25");
			},
		);

		behaviour(
			"a link's What you own list while it shows, unsaved (#320): the figure What you own gives in the same tab",
			async () => {
				salary();
				own([{ kind: "bank", value: 100_000 }]);
				commitments([{ kind: "car", amount: 440_000 }]);
				await visit(`${path}#own=bank:11000`);
				const shown = figure("buffer", "months")?.getAttribute("data-tenths");
				expect(shown).toBe("25");
				expect((await onWhatYouOwn()).tenths).toBe(shown);
			},
		);

		it("nothing available now is 0 months: only things that aren't, or nothing on What you own at all", async () => {
			for (const items of [[{ kind: "property", value: 46_000_000 }], []]) {
				salary();
				if (items.length > 0) own(items);
				commitments(COMMITTED);
				const { unmount } = await visit(path);
				expect(figure("buffer", "months")?.getAttribute("data-tenths")).toBe(
					"0",
				);
				expect(read(tile("buffer"))).toBe(
					`${W.buffer.title} 0.0 ${W.buffer.unit} ${W.buffer.nothingNow} ${W.buffer.working("RM 0.00", "RM 4,400.00")} ${W.buffer.cellsEnd} ${W.see.whatYouOwn} →`,
				);
				expect(
					tile("buffer")?.querySelectorAll('[data-cell][data-fill="0"]'),
				).toHaveLength(12);
				unmount();
				localStorage.clear();
			}
		});

		it("no Commitments saved: a prompt to add them, leading to Commitments, whatever What you own holds", async () => {
			for (const setUp of [
				() => salary(),
				() => {
					salary();
					own(OWNED);
				},
				() => own(OWNED),
			]) {
				setUp();
				const { unmount } = await visit(path);
				expect(variant("buffer")).toBe("prompt");
				expect(read(tile("buffer"))).toBe(
					`${W.buffer.title} ${W.buffer.addCommitments} ${W.see.commitments} →`,
				);
				expect(figure("buffer", "months")).toBeNull();
				expect(link("buffer")).toHaveAttribute(
					"href",
					`${W.prefix}/commitments`,
				);
				unmount();
				localStorage.clear();
			}
		});

		it("Commitments saved with nothing counting this month: no commitments to cover, never a division by zero", async () => {
			for (const lines of [
				[],
				// A loan whose last month was November.
				[{ kind: "car", amount: 90_000, monthsLeft: 2, enteredIn: "2026-10" }],
			] as Partial<Line>[][]) {
				salary();
				own(OWNED);
				commitments(lines);
				const { unmount } = await visit(path);
				expect(variant("buffer")).toBe("plain");
				expect(read(tile("buffer"))).toBe(
					`${W.buffer.title} ${W.buffer.noCommitments} ${W.see.whatYouOwn} →`,
				);
				expect(figure("buffer", "months")).toBeNull();
				expect(read(tile("buffer"))).not.toMatch(/∞|Infinity|NaN/);
				unmount();
				// What you own has no months either.
				expect((await onWhatYouOwn()).tenths).toBeNull();
				localStorage.clear();
			}
		});

		behaviour(
			"Salary's zakat counts with commitments, as Commitments and What you own count it",
			async () => {
				salary({ zakat: true });
				own(OWNED);
				commitments([]);
				const expected = await onWhatYouOwn();
				expect(expected.tenths).not.toBeNull();
				await visit(path);
				expect(figure("buffer", "months")?.getAttribute("data-tenths")).toBe(
					expected.tenths,
				);
				expect(
					figure("buffer", "available")?.getAttribute("data-commitments"),
				).toBe(expected.commitments);
			},
		);

		behaviour(
			"a link's commitments while they show, unsaved (#229): the figure What you own gives in the same tab",
			async () => {
				salary();
				own(OWNED);
				await visit(`${path}#loan=car:4400`);
				const shown = figure("buffer", "months")?.getAttribute("data-tenths");
				expect(shown).toBe("25");
				expect(variant("buffer")).toBe("plain");
				expect((await onWhatYouOwn()).tenths).toBe(shown);
			},
		);
	});

	describe("Your map: the What you owe tile (#420, story 33)", () => {
		it("what's still owed on Commitments' loans and cards, as What you own counts it, from how many, the ones left out, and loans by kind", async () => {
			salary();
			commitments(OWING);
			own([{ kind: "bank", value: 100_000 }]);
			const expected = await onWhatYouOwn();
			expect(expected.owe).toBe("15620000");
			await visit(path);
			expect(variant("owe")).toBe("plain");
			expect(figure("owe", "owe")?.getAttribute("data-sen")).toBe(expected.owe);
			expect(read(tile("owe"))).toBe(
				`${W.owe.title} RM 156,200.00 ${W.owe.from(3)} ${W.owe.uncounted(1)} ${W.owe.house} RM 150,000.00 ${W.owe.card} RM 6,200.00 ${W.see.commitments} →`,
			);
			const kinds = within(tile("owe") as HTMLElement).getByRole("list", {
				name: W.owe.kinds,
			});
			// Each kind once, in the order first added: the two house loans together.
			expect(
				[...kinds.querySelectorAll<HTMLElement>("[data-kind]")].map(
					(li) => li.dataset.kind,
				),
			).toEqual(["house", "card"]);
			// From tile-sm (16rem), as the other pictures (owner, 2026-12-20).
			const picture = tile("owe")?.querySelector(
				'[data-picture="kinds"]',
			) as HTMLElement;
			expect(picture.className).toContain("hidden");
			expect(picture.className).toContain("@tile-sm/tile:block");
			expect(link("owe")).toHaveAttribute("href", `${W.prefix}/commitments`);
			expect(link("owe")).toHaveAccessibleDescription(W.see.commitments);
			expect(await axe(tile("owe") as HTMLElement)).toHaveNoViolations();
		});

		it("one loan: the line says one", async () => {
			salary();
			commitments([{ kind: "car", amount: 90_000, owed: 2_850_000 }]);
			await visit(path);
			expect(read(tile("owe"))).toBe(
				`${W.owe.title} RM 28,500.00 ${W.owe.from(1)} ${W.owe.car} RM 28,500.00 ${W.see.commitments} →`,
			);
		});

		it("saved with no loan or card owing counts as RM 0.00 (story 42): an empty list, payments only, or an ended loan", async () => {
			for (const lines of [
				[],
				[{ kind: "rent", amount: 150_000 }],
				[
					{
						kind: "car",
						amount: 90_000,
						owed: 5_000_000,
						monthsLeft: 2,
						enteredIn: "2026-10",
					},
				],
			] as Partial<Line>[][]) {
				salary();
				commitments(lines);
				const { unmount } = await visit(path);
				expect(variant("owe")).toBe("plain");
				expect(figure("owe", "owe")?.getAttribute("data-sen")).toBe("0");
				expect(read(tile("owe"))).toBe(
					`${W.owe.title} RM 0.00 ${W.owe.none} ${W.see.commitments} →`,
				);
				expect(tile("owe")?.querySelector('[data-picture="kinds"]')).toBeNull();
				unmount();
				localStorage.clear();
			}
		});

		behaviour(
			"loans with no amount owed only: RM 0.00, and the line says they aren't counted",
			async () => {
				salary();
				commitments([
					{ kind: "personal", amount: 42_000 },
					{ kind: "otherLoan", amount: 10_000 },
				]);
				await visit(path);
				expect(read(tile("owe"))).toBe(
					`${W.owe.title} RM 0.00 ${W.owe.uncounted(2)} ${W.see.commitments} →`,
				);
			},
		);

		it("no Commitments saved: the prompt, leading to Commitments", async () => {
			salary();
			own(OWNED);
			await visit(path);
			expect(variant("owe")).toBe("prompt");
			expect(read(tile("owe"))).toBe(
				`${W.owe.title} ${W.owe.prompt} ${W.see.commitments} →`,
			);
			expect(link("owe")).toHaveAttribute("href", `${W.prefix}/commitments`);
		});

		behaviour(
			"a link's loans while they show, unsaved (#229): the figure What you own gives in the same tab",
			async () => {
				salary();
				commitments([]);
				await visit(`${path}#card=6200`);
				const shown = figure("owe", "owe")?.getAttribute("data-sen");
				expect(shown).toBe("620000");
				expect((await onWhatYouOwn()).owe).toBe(shown);
			},
		);
	});
}
