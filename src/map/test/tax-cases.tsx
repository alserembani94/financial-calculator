// Tests only (#422): Your map's Tax relief this year tile on the whole page, in one language.
// MapScreen.tax.test.tsx runs it in English and MapScreen.tax.ms.test.tsx in Malay, each with every
// expected word typed from spec #415 (stories 36 to 38), decision #401 and the overview's copy,
// never imported from the wording modules, so a change of words fails here first. Every figure is
// checked against the Tax relief page itself, rendered from the same storage: the refund (its
// result card), the reliefs counted (its working's "Less tax reliefs") and the limits with room
// (its Limits used rows with a bar, donations' included, of those with a bar, and no "Limit
// reached").

import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { Line } from "#/commitments";
import { commitmentsStorageKey, saveSalaryPaid } from "#/commitments/storage";
import { text } from "#/design-system/test/text";
import {
	dropUnsaved,
	editUnsavedSalaryPaid,
	editUnsavedSalaryZakat,
	editUnsavedTax,
} from "#/prefill/unsaved";
import { clearSaved } from "#/salary/shared/test/clear-saved";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { visit } from "#/site/test/visit";
import { taxStorageKey } from "#/tax/storage";
import { on2026Rules } from "#/tax/test/rules-year";

/** The words a language's run expects, typed from the copy. */
export interface MapTaxWords {
	/** The language's address prefix: "" or "/ms". */
	prefix: string;
	/** The tile's title (CONTEXT.md). */
	heading: string;
	/** "See Tax relief", and "See Salary" on the prompt without a salary. */
	link: string;
	salaryLink: string;
	/** Under the refund: from what's saved, or from a link's salary (PM422-3). */
	refund: (year: number, fromLink?: boolean) => string;
	/** The About line's end: a link's 2025 beside Take-home's 2026 rules, then 2026 alone (PM423-2). */
	aboutYears: { link2025: string; latest: string };
	/** The reliefs counted, with the amount as shown. */
	reliefs: (amount: string) => string;
	/** Each count the cases reach, typed whole: of the limits used, a yes-or-no relief none (PM422-1). */
	room: {
		/** 2 of the 3 limits used still have room. */
		twoOfThree: string;
		/** 1 of the 3 limits used still has room. */
		oneOfThree: string;
		/** 1 of the 2 limits used (PM422-6: voluntary EPF reaching into life insurance's limit uses both). */
		oneOfTwo: string;
		/** All 2 at their limits. */
		noneOfTwo: string;
		/** All 3 with room. */
		allThree: string;
		/** The 1 added still has room. */
		oneWithRoom: string;
		/** The 1 added is at its limit. */
		oneFull: string;
	};
	/** The marks' text alternative for 2 of 3 with room. */
	marksTwoOfThree: string;
	nothingAdded: (year: number) => string;
	noSalary: string;
	/** Without a salary, with something added: what the refund needs (CR422-4). */
	needsSalary: string;
	/** The Tax relief page's reasons for no refund (its result card's), typed from its copy. */
	none: string;
	tp1Yes: string;
	/** "Clear saved details". */
	clear: string;
	/** The prefill band's Save and Discard. */
	save: string;
	discard: string;
	/** The Tax relief page's "Limit reached". */
	reached: string;
	/** Words the tile never shows: each relief's name the cases add, and advice. */
	never: RegExp;
}

/** Sets the device's clock, Date only: timers and typing keep real time. */
const clock = (iso: string) => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date(`${iso}T09:00:00`));
	on2026Rules();
};

/** RM 5,000.00 a month, 30, single: PCB RM 110.00 a month. */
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
/** An amount in sen as the app shows it in English and Malay: "RM 1,234.56". */
const ringgit = (sen: string | null) =>
	`RM ${(Number(sen) / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const tax = (record: Record<string, unknown>) =>
	JSON.stringify({ version: 1, years: {}, ...record });
const saveTax = (record: Record<string, unknown>) =>
	localStorage.setItem(taxStorageKey, tax(record));
const line = (part: Partial<Line> & Pick<Line, "id" | "kind">): Line => ({
	amount: 10_000,
	name: "",
	enteredIn: "2026-12",
	...part,
});
const commitments = (lines: Line[]) =>
	localStorage.setItem(commitmentsStorageKey, JSON.stringify({ lines }));
/** Another tab's change to storage, as the browser tells this one. */
const fromOtherTab = (key: string, value: string | null) =>
	act(() => {
		if (value === null) localStorage.removeItem(key);
		else localStorage.setItem(key, value);
		window.dispatchEvent(new StorageEvent("storage", { key }));
	});

/**
 * 2026's entries: lifestyle at its RM 2,500.00 limit, medical RM 3,000.00 of RM 10,000.00, sports
 * RM 500.00 of RM 1,000.00, and a registered disabled person's yes (a fixed amount, no limit to
 * fill), with a donation to the government, which has no limit: 4 reliefs in Limits used, 3 of
 * them limits, 2 with room. A donation to an approved body has a limit (RE422-1): its own case.
 */
const ENTRIES = [
	{ id: 1, relief: "lifestyle", amount: 250_000, name: "Laptop" },
	{ id: 2, relief: "medical", amount: 300_000, name: "" },
	{ id: 3, relief: "sports", amount: 50_000, name: "" },
	{ id: 4, relief: "disabledSelf", amount: 700_000, name: "" },
	{
		id: 5,
		relief: "donations",
		amount: 100_000,
		name: "",
		donation: "government",
	},
];

export function mapTaxCases(W: MapTaxWords) {
	const behaviour = inEnglish(`${W.prefix}/map`);
	const path = `${W.prefix}/map`;
	const tile = () =>
		document.querySelector<HTMLElement>('[data-tile="tax"]') as HTMLElement;
	const variant = () =>
		tile()
			.querySelector("[data-tile-variant]")
			?.getAttribute("data-tile-variant");
	const sen = (name: string) =>
		tile().querySelector(`[data-figure="${name}"]`)?.getAttribute("data-sen") ??
		null;
	const marks = () =>
		[...tile().querySelectorAll<HTMLElement>("[data-mark]")].map(
			(mark) => mark.dataset.mark,
		);

	/**
	 * The Tax relief page from the same storage (and link, if any): its refund, its reliefs counted,
	 * and how many of its Limits used reliefs have a bar (a limit to fill) without "Limit reached".
	 */
	async function page(hash = "") {
		const { unmount } = await visit(`${W.prefix}/tax-relief${hash}`);
		const figure = (name: string) =>
			document
				.querySelector(`main [data-figure="${name}"]`)
				?.getAttribute("data-sen") ?? null;
		const all = [
			...document.querySelectorAll<HTMLElement>("main li[data-limit]"),
		];
		const rows = all.filter(
			(row) => !row.dataset.limit?.startsWith("donations"),
		);
		// A limit to fill has a bar; a yes-or-no relief's fixed amount, or one not counted, has none.
		// Donations to approved bodies have one once there's a salary, to the government none.
		const limits = all.filter(
			(row) => row.querySelector('[aria-hidden="true"] > div[style]') !== null,
		);
		const room = limits.filter((row) => !text(row).includes(W.reached));
		const shown = {
			refund: figure("refund"),
			reliefs: figure("reliefs"),
			rows: rows.length,
			limits: limits.length,
			room: room.length,
		};
		unmount();
		return shown;
	}

	beforeEach(() => clock("2026-12-07"));
	afterEach(() => {
		vi.useRealTimers();
		clear();
		dropUnsaved();
		localStorage.clear();
		sessionStorage.clear();
	});

	describe("Your map: Tax relief this year (#422, stories 36 to 38, decision #401)", () => {
		it("gives Tax relief's own refund and reliefs counted for this year, to the sen, and how many of the limits in its Limits used still have room: a yes-or-no relief isn't one (PM422-1); no relief named", async () => {
			salary();
			saveTax({ years: { 2026: { entries: ENTRIES } } });
			const expected = await page();
			// Four rows in Limits used, three of them limits, two with room; the donation is no relief
			// type, and the disabled person's yes is a fixed amount, not a limit.
			expect(expected).toMatchObject({ rows: 4, limits: 3, room: 2 });
			expect(Number(expected.refund)).toBeGreaterThan(0);
			const { container } = await visit(path);
			expect(variant()).toBe("plain");
			expect(sen("refund")).toBe(expected.refund);
			expect(sen("reliefs")).toBe(expected.reliefs);
			const room = tile().querySelector('[data-figure="room"]');
			expect(room?.getAttribute("data-room")).toBe(String(expected.room));
			expect(room?.getAttribute("data-of")).toBe(String(expected.limits));
			// The amounts shown are the page's, to the sen.
			expect(text(tile())).toBe(
				`${W.heading} ${ringgit(expected.refund)} ${W.refund(2026)} ${W.reliefs(
					ringgit(expected.reliefs),
				)} ${W.room.twoOfThree} ${W.link} →`,
			);
			// The marks: a dot a limit, the one reached filled first, one image named in words; shown
			// from 16rem. No dot for the fixed amount.
			expect(marks()).toEqual(["filled", "hollow", "hollow"]);
			expect(
				within(tile()).getByRole("img", { name: W.marksTwoOfThree }),
			).toBeInTheDocument();
			expect(
				(tile().querySelector('[data-picture="marks"]') as HTMLElement)
					.className,
			).toContain("@tile-sm/tile:block");
			// No relief's name, no product or scheme, no advice (ADR-0001, story 38).
			expect(text(tile())).not.toMatch(W.never);
			// The tile opens Tax relief, described by "See Tax relief".
			expect(
				within(tile()).getByRole("link", {
					name: W.heading,
					description: W.link,
				}),
			).toHaveAttribute("href", `${W.prefix}/tax-relief`);
			expect(await axe(container)).toHaveNoViolations();
		});

		behaviour(
			"counts answered Commitments lines as Tax relief does: a life policy at its limit, and a first home's interest estimated for this year (#331)",
			async () => {
				salary();
				// RM 250.00 a month: RM 3,000.00 a year, life insurance's whole limit. RM 400,000.00 owed on
				// the house over 300 months: about RM 13,791.28 of interest this year, above the low
				// price band's RM 7,000.00.
				commitments([
					line({
						id: 3,
						kind: "insurance",
						name: "Life policy",
						amount: 25_000,
					}),
					line({
						id: 1,
						kind: "house",
						amount: 200_000,
						owed: 40_000_000,
						monthsLeft: 300,
						contract: "islamic",
					}),
				]);
				saveTax({
					lines: [
						{ line: 3, kind: "insurance", countsAs: "lifeInsurance" },
						{
							line: 1,
							kind: "house",
							countsAs: "firstHomeLoanInterest",
							price: "low",
						},
					],
					years: {
						2026: {
							entries: [{ id: 1, relief: "sports", amount: 50_000, name: "" }],
						},
					},
				});
				const expected = await page();
				expect(expected).toMatchObject({ rows: 3, limits: 3, room: 1 });
				await visit(path);
				expect(sen("refund")).toBe(expected.refund);
				expect(sen("reliefs")).toBe(expected.reliefs);
				expect(text(tile().querySelector('[data-figure="room"]'))).toBe(
					W.room.oneOfThree,
				);
				expect(marks()).toEqual(["filled", "filled", "hollow"]);
			},
		);

		it("says each count in words: all at their limits, all with room, one with room, one full", async () => {
			salary();
			const cases: [unknown[], string, string[]][] = [
				[
					[
						{ id: 1, relief: "lifestyle", amount: 250_000, name: "" },
						{ id: 2, relief: "sports", amount: 100_000, name: "" },
					],
					W.room.noneOfTwo,
					["filled", "filled"],
				],
				[
					[
						{ id: 1, relief: "lifestyle", amount: 10_000, name: "" },
						{ id: 2, relief: "sports", amount: 10_000, name: "" },
						{ id: 3, relief: "medical", amount: 10_000, name: "" },
					],
					W.room.allThree,
					["hollow", "hollow", "hollow"],
				],
				[
					// One sen under the limit still has room.
					[{ id: 1, relief: "lifestyle", amount: 249_999, name: "" }],
					W.room.oneWithRoom,
					["hollow"],
				],
				[
					// Above the limit: at it, as Limits used says.
					[{ id: 1, relief: "lifestyle", amount: 300_000, name: "" }],
					W.room.oneFull,
					["filled"],
				],
			];
			for (const [entries, words, dots] of cases) {
				saveTax({ years: { 2026: { entries } } });
				const expected = await page();
				const { unmount } = await visit(path);
				expect(text(tile().querySelector('[data-figure="room"]')), words).toBe(
					words,
				);
				expect(
					Number(
						tile()
							.querySelector('[data-figure="room"]')
							?.getAttribute("data-room"),
					),
				).toBe(expected.room);
				expect(marks()).toEqual(dots);
				unmount();
			}
		});

		it("with a salary and nothing added for this year: Salary's own reliefs' refund, and says nothing is added (decision #406, 3); another year's entries don't count", async () => {
			salary();
			saveTax({
				years: {
					2025: {
						entries: [
							{ id: 1, relief: "lifestyle", amount: 250_000, name: "" },
						],
					},
				},
			});
			const expected = await page();
			expect(expected.rows).toBe(0);
			await visit(path);
			expect(variant()).toBe("plain");
			expect(sen("refund")).toBe(expected.refund);
			expect(sen("reliefs")).toBe(expected.reliefs);
			expect(text(tile().querySelector('[data-note="nothing-added"]'))).toBe(
				W.nothingAdded(2026),
			);
			expect(tile().querySelector('[data-figure="room"]')).toBeNull();
			expect(tile().querySelector('[data-picture="marks"]')).toBeNull();
		});

		it("without a salary and nothing added: the prompt to add it, leading to Salary", async () => {
			commitments([line({ id: 1, kind: "car", amount: 65_000 })]);
			await visit(path);
			expect(variant()).toBe("prompt");
			expect(text(tile())).toBe(`${W.heading} ${W.noSalary} ${W.salaryLink} →`);
			expect(within(tile()).getByRole("link")).toHaveAttribute(
				"href",
				`${W.prefix}/salary`,
			);
		});

		it("without a salary, with reliefs added: their count as Limits used gives it, and a note that the refund needs the salary, as the tile opens Tax relief (CR422-4); no figure", async () => {
			saveTax({ years: { 2026: { entries: ENTRIES } } });
			const expected = await page();
			expect(expected).toMatchObject({
				refund: null,
				rows: 4,
				limits: 3,
				room: 2,
			});
			await visit(path);
			expect(variant()).toBe("plain");
			expect(tile().querySelector("[data-figure='refund']")).toBeNull();
			expect(text(tile())).toBe(
				`${W.heading} ${W.room.twoOfThree} ${W.needsSalary} ${W.link} →`,
			);
			expect(within(tile()).getByRole("link")).toHaveAttribute(
				"href",
				`${W.prefix}/tax-relief`,
			);
			expect(marks()).toEqual(["filled", "hollow", "hollow"]);
		});

		behaviour(
			"without a salary, zakat paid once still opens Tax relief, where it is (#656)",
			async () => {
				saveTax({
					version: 1,
					years: {
						2026: {
							entries: [
								{
									id: 1,
									relief: "zakat",
									amount: 1_400,
									name: "",
									zakatKind: "fitrah",
								},
							],
						},
					},
				});
				await visit(path);
				expect(text(tile())).toBe(`${W.heading} ${W.needsSalary} ${W.link} →`);
			},
		);

		behaviour(
			"the year Tax relief opens on (CR422-1): in the filing season the year filed for, and after it the latest year in Petawang",
			async () => {
				salary();
				saveTax({
					years: {
						2025: { entries: [ENTRIES[0]] },
						2026: { entries: ENTRIES },
						2027: { entries: ENTRIES.slice(0, 2) },
					},
				});
				// February 2026: Tax relief opens on 2025, the year being filed for.
				clock("2026-02-10");
				sessionStorage.clear();
				const filing = await page();
				expect(filing.rows).toBe(1);
				await visit(path);
				expect(sen("refund")).toBe(filing.refund);
				expect(sen("reliefs")).toBe(filing.reliefs);
				expect(text(tile().querySelector('[data-note="refund"]'))).toBe(
					W.refund(2025),
				);
				expect(marks()).toEqual(["filled"]);
				cleanup();
				// February 2027: 2026, the year being filed for. June 2027: 2027, the latest.
				for (const [day, year, rows] of [
					["2027-02-01", 2026, 4],
					["2027-06-01", 2027, 2],
				] as const) {
					clock(day);
					sessionStorage.clear();
					const later = await page();
					expect(later.rows).toBe(rows);
					await visit(path);
					expect(variant()).toBe("plain");
					expect(sen("refund")).toBe(later.refund);
					expect(sen("reliefs")).toBe(later.reliefs);
					expect(text(tile().querySelector('[data-note="refund"]'))).toBe(
						W.refund(year),
					);
					cleanup();
				}
				// An earlier year, as the page reads it: a first home's interest isn't estimated from today's
				// loan for 2026 once it's 2027, so the tile's reliefs and rows stay the page's.
				clock("2027-02-01");
				sessionStorage.clear();
				commitments([
					line({
						id: 1,
						kind: "house",
						amount: 200_000,
						owed: 40_000_000,
						monthsLeft: 300,
						contract: "islamic",
					}),
				]);
				saveTax({
					lines: [
						{
							line: 1,
							kind: "house",
							countsAs: "firstHomeLoanInterest",
							price: "low",
						},
					],
					years: { 2026: { entries: ENTRIES } },
				});
				const earlier = await page();
				await visit(path);
				expect(sen("reliefs")).toBe(earlier.reliefs);
				expect(sen("refund")).toBe(earlier.refund);
				expect(
					tile().querySelector('[data-figure="room"]')?.getAttribute("data-of"),
				).toBe(String(earlier.limits));
			},
		);

		behaviour(
			"a disabled spouse's yes that doesn't apply to the status saved counts nothing: not one of the types counted, never 'at its limit' (CR422-2)",
			async () => {
				salary();
				saveTax({
					years: {
						2026: {
							entries: [
								{ id: 1, relief: "disabledSpouse", amount: 600_000, name: "" },
							],
						},
					},
				});
				const alone = await page();
				expect(alone.rows).toBe(1);
				await visit(path);
				expect(sen("refund")).toBe(alone.refund);
				expect(tile().querySelector('[data-figure="room"]')).toBeNull();
				expect(tile().querySelector('[data-note="nothing-added"]')).toBeNull();
				expect(marks()).toEqual([]);
				cleanup();
				saveTax({
					years: {
						2026: {
							entries: [
								...ENTRIES,
								{ id: 6, relief: "disabledSpouse", amount: 600_000, name: "" },
							],
						},
					},
				});
				await visit(path);
				const room = tile().querySelector('[data-figure="room"]');
				expect(room?.getAttribute("data-room")).toBe("2");
				expect(room?.getAttribute("data-of")).toBe("3");
				expect(marks()).toEqual(["filled", "hollow", "hollow"]);
			},
		);

		behaviour(
			"follows another tab: reliefs added on Tax relief there show here",
			async () => {
				salary();
				const { unmount } = await visit(path);
				expect(
					tile().querySelector('[data-note="nothing-added"]'),
				).not.toBeNull();
				fromOtherTab(
					taxStorageKey,
					tax({ years: { 2026: { entries: ENTRIES } } }),
				);
				expect(text(tile().querySelector('[data-figure="room"]'))).toBe(
					W.room.twoOfThree,
				);
				const shown = sen("refund");
				// The browser's own tools clearing all of storage: a storage event with no key.
				await act(async () => {
					localStorage.removeItem(taxStorageKey);
					window.dispatchEvent(new StorageEvent("storage", { key: null }));
				});
				expect(
					tile().querySelector('[data-note="nothing-added"]'),
				).not.toBeNull();
				unmount();
				saveTax({ years: { 2026: { entries: ENTRIES } } });
				const expected = await page();
				expect(shown).toBe(expected.refund);
			},
		);

		behaviour(
			"after Clear saved details, another tab's salary brings the grid back with nothing added: the cleared reliefs don't come back",
			async () => {
				salary();
				saveTax({ years: { 2026: { entries: ENTRIES } } });
				await visit(path);
				expect(tile().querySelector('[data-figure="room"]')).not.toBeNull();
				await clearSaved(userEvent.setup(), W.clear);
				await waitFor(() =>
					expect(document.querySelector('[data-tile="tax"]')).toBeNull(),
				);
				fromOtherTab(
					salaryStorageKey,
					localStorage.getItem(salaryStorageKey) ??
						JSON.stringify({
							salary: 500_000,
							age: 30,
							status: "single",
							children: 0,
							skbbk: true,
							zakat: false,
							wifeDeduction: false,
							savedOn: "2026-12-01",
						}),
				);
				expect(
					tile().querySelector('[data-note="nothing-added"]'),
				).not.toBeNull();
				expect(tile().querySelector('[data-figure="room"]')).toBeNull();
			},
		);

		behaviour(
			"a link's lines with this tab's answers about them (#332): counted as Tax relief counts them, and still once saved",
			async () => {
				salary();
				const first = await visit(
					`${path}#gross=5000&age=30&pay=insurance:250`,
				);
				first.unmount();
				// The answer Tax relief keeps with the link's lines, in this tab, until Save or Discard.
				editUnsavedTax({
					years: {},
					lines: [{ line: 1, kind: "insurance", countsAs: "lifeInsurance" }],
				});
				const expected = await page();
				expect(expected).toMatchObject({ rows: 1, limits: 1, room: 0 });
				await visit(path);
				expect(sen("refund")).toBe(expected.refund);
				expect(text(tile().querySelector('[data-figure="room"]'))).toBe(
					W.room.oneFull,
				);
				// Saved: the lines and their answers are what's kept now, and the tile reads them there.
				await act(async () =>
					screen.getByRole("button", { name: W.save }).click(),
				);
				expect(text(tile().querySelector('[data-figure="room"]'))).toBe(
					W.room.oneFull,
				);
				expect(
					JSON.parse(localStorage.getItem(taxStorageKey) ?? "{}").lines,
				).toEqual([{ line: 1, kind: "insurance", countsAs: "lifeInsurance" }]);
			},
		);

		behaviour(
			"from a prefilled link's salary, unsaved: the refund Tax relief gives from the same link",
			async () => {
				salary();
				saveTax({ years: { 2026: { entries: ENTRIES } } });
				const hash = "#gross=8000&age=35";
				const expected = await page(hash);
				dropUnsaved();
				sessionStorage.clear();
				on2026Rules();
				const saved = await page();
				expect(saved.refund).not.toBe(expected.refund);
				dropUnsaved();
				await visit(`${path}${hash}`);
				expect(sen("refund")).toBe(expected.refund);
				expect(sen("reliefs")).toBe(expected.reliefs);
				// The line says the estimate is from the link's salary, not from what's saved (PM422-3).
				expect(text(tile().querySelector('[data-note="refund"]'))).toBe(
					W.refund(2026, true),
				);
			},
		);

		behaviour(
			"a year's own figure for zakat, from the salary shown: a link's while its details show, not the saved one (#655)",
			async () => {
				salary({ zakat: true });
				saveSalaryPaid("self");
				saveTax({ years: { 2026: { entries: [], salaryZakat: 10_000 } } });
				await visit(path);
				const saved = Number(sen("refund"));
				cleanup();
				saveTax({ years: { 2026: { entries: [], salaryZakat: 0 } } });
				await visit(path);
				expect(Number(sen("refund"))).toBe(saved - 10_000);
				cleanup();
				await visit(`${path}#gross=8000&age=35&zakat=1`);
				cleanup();
				editUnsavedSalaryPaid("self");
				editUnsavedSalaryZakat({ 2026: 0 });
				await visit(path);
				const none = Number(sen("refund"));
				cleanup();
				editUnsavedSalaryZakat({ 2026: 30_000 });
				await visit(path);
				expect(Number(sen("refund"))).toBe(none + 30_000);
			},
		);

		behaviour(
			"from a link with nothing saved: the estimate is from the link's salary (PM422-3)",
			async () => {
				await visit(`${path}#gross=8000&age=40`);
				expect(sen("refund")).not.toBeNull();
				expect(text(tile().querySelector('[data-note="refund"]'))).toBe(
					W.refund(2026, true),
				);
			},
		);

		behaviour(
			"a link's year that Tax relief offers: the tile opens on it with the page's figures, as the page does; Discard goes back to this year, and so does Save, as Tax relief does after it (#423, PM423-3)",
			async () => {
				salary();
				// Entries for 2025 only: 2026 has nothing added, so the year shows in the count too.
				saveTax({ years: { 2025: { entries: ENTRIES.slice(0, 3) } } });
				const hash = "#gross=8000&age=35&year=2025";
				const expected = await page(hash);
				expect(expected).toMatchObject({ limits: 3 });
				const first = await visit(path);
				expect(sen("refund")).toBe(expected.refund);
				expect(sen("reliefs")).toBe(expected.reliefs);
				expect(text(tile().querySelector('[data-note="refund"]'))).toBe(
					W.refund(2025, true),
				);
				expect(
					tile().querySelector('[data-figure="room"]')?.getAttribute("data-of"),
				).toBe("3");
				await act(async () =>
					screen.getByRole("button", { name: W.discard }).click(),
				);
				expect(text(tile().querySelector('[data-note="refund"]'))).toBe(
					W.refund(2026),
				);
				expect(text(tile().querySelector('[data-note="nothing-added"]'))).toBe(
					W.nothingAdded(2026),
				);
				first.unmount();
				// Saved: the year is never saved, and goes with Save, so the tile is on the year the page it
				// links to opens on (PM423-3). With no salary saved, so the band offers Save.
				localStorage.removeItem(salaryStorageKey);
				await visit(`${path}${hash}`);
				await act(async () =>
					screen.getByRole("button", { name: W.save }).click(),
				);
				expect(text(tile().querySelector('[data-note="refund"]'))).toBe(
					W.refund(2026),
				);
				cleanup();
				await visit(path);
				expect(text(tile().querySelector('[data-note="refund"]'))).toBe(
					W.refund(2026),
				);
			},
		);

		it("a link's year: the About line names it beside Take-home's rules while the tiles use it, and not after Save (PM423-2, PM423-3)", async () => {
			sessionStorage.clear();
			const about = () => text(document.querySelector("[data-about]")).trim();
			await visit(`${path}#gross=8000&age=35&year=2025`);
			expect(text(tile().querySelector('[data-note="refund"]'))).toBe(
				W.refund(2025, true),
			);
			expect(about().endsWith(W.aboutYears.link2025)).toBe(true);
			await act(async () =>
				screen.getByRole("button", { name: W.save }).click(),
			);
			expect(text(tile().querySelector('[data-note="refund"]'))).toBe(
				W.refund(2027),
			);
			expect(about().endsWith(W.aboutYears.latest)).toBe(true);
			expect(about()).not.toContain("2025");
		});

		behaviour.each([
			["the same as Take-home's", 2027],
			["one Petawang hasn't published", 2028],
		])(
			"a link's year %s: the About line names one year, with no second year beside it (PM423-2, RE423-2)",
			async (_, year) => {
				sessionStorage.clear();
				await visit(`${path}#gross=8000&age=35&year=${year}`);
				const about = text(document.querySelector("[data-about]")).trim();
				expect(about.endsWith(W.aboutYears.latest)).toBe(true);
				expect(about).not.toContain("(");
			},
		);

		behaviour(
			"a link's year Tax relief doesn't offer: this year, as the page opens on (#423)",
			async () => {
				salary();
				await visit(`${path}#gross=8000&age=35&year=2028`);
				expect(text(tile().querySelector('[data-note="refund"]'))).toBe(
					W.refund(2026, true),
				);
			},
		);

		behaviour(
			"a registered disabled person's yes alone: a fixed amount, not a limit, so no count, no marks and never 'at its limit' or 'nothing added' (PM422-1)",
			async () => {
				salary();
				saveTax({
					years: {
						2026: {
							entries: [
								{ id: 1, relief: "disabledSelf", amount: 700_000, name: "" },
							],
						},
					},
				});
				const expected = await page();
				expect(expected).toMatchObject({ rows: 1, limits: 0 });
				await visit(path);
				expect(sen("refund")).toBe(expected.refund);
				expect(sen("reliefs")).toBe(expected.reliefs);
				expect(tile().querySelector('[data-figure="room"]')).toBeNull();
				expect(tile().querySelector('[data-note="nothing-added"]')).toBeNull();
				expect(marks()).toEqual([]);
				expect(text(tile())).not.toContain(W.room.oneFull);
			},
		);

		behaviour(
			"donations only: no relief type to count, and never 'no reliefs added', as they were added there and count (PM422-5)",
			async () => {
				salary();
				const donations = [
					{
						id: 1,
						relief: "donations",
						amount: 100_000,
						name: "",
						donation: "approvedBody",
					},
					{
						id: 2,
						relief: "donations",
						amount: 20_000,
						name: "",
						donation: "government",
					},
				];
				saveTax({ years: { 2026: { entries: donations } } });
				const expected = await page();
				// The approved bodies' 10% is a limit in Limits used (RE422-1); the government's has none.
				expect(expected).toMatchObject({ rows: 0, limits: 1, room: 1 });
				await visit(path);
				expect(sen("refund")).toBe(expected.refund);
				expect(tile().querySelector('[data-note="nothing-added"]')).toBeNull();
				expect(text(tile().querySelector('[data-figure="room"]'))).toBe(
					W.room.oneWithRoom,
				);
				expect(marks()).toEqual(["hollow"]);
				cleanup();
				// Without a salary, a donation to the government alone: the tile still opens Tax relief,
				// with the note on what the refund needs.
				localStorage.removeItem(salaryStorageKey);
				saveTax({ years: { 2026: { entries: [donations[1]] } } });
				await visit(path);
				expect(variant()).toBe("plain");
				expect(text(tile())).toBe(`${W.heading} ${W.needsSalary} ${W.link} →`);
			},
		);

		behaviour(
			"a donation to an approved body: its 10% limit is one of the limits used once there's a salary, reached or with room, as Limits used shows it; without a salary no limit (RE422-1)",
			async () => {
				salary();
				const lifestyle = {
					id: 1,
					relief: "lifestyle",
					amount: 250_000,
					name: "",
				};
				const approved = (amount: number) => ({
					id: 2,
					relief: "donations",
					amount,
					name: "",
					donation: "approvedBody",
				});
				// RM 1,000.00 of the RM 6,000.00 (10% of RM 60,000.00): room. Lifestyle is at its limit.
				saveTax({
					years: { 2026: { entries: [lifestyle, approved(100_000)] } },
				});
				const under = await page();
				expect(under).toMatchObject({ rows: 1, limits: 2, room: 1 });
				let view = await visit(path);
				expect(sen("refund")).toBe(under.refund);
				expect(text(tile().querySelector('[data-figure="room"]'))).toBe(
					W.room.oneOfTwo,
				);
				expect(marks()).toEqual(["filled", "hollow"]);
				view.unmount();
				// RM 6,000.00, exactly the limit: "Limit reached" on the page, so both are reached.
				saveTax({
					years: { 2026: { entries: [lifestyle, approved(600_000)] } },
				});
				const over = await page();
				expect(over).toMatchObject({ rows: 1, limits: 2, room: 0 });
				view = await visit(path);
				expect(sen("refund")).toBe(over.refund);
				expect(text(tile().querySelector('[data-figure="room"]'))).toBe(
					W.room.noneOfTwo,
				);
				expect(marks()).toEqual(["filled", "filled"]);
				view.unmount();
				// Without a salary the page shows the donation with no limit: only lifestyle's counts.
				localStorage.removeItem(salaryStorageKey);
				const none = await page();
				expect(none).toMatchObject({ rows: 1, limits: 1, room: 0 });
				await visit(path);
				expect(text(tile().querySelector('[data-figure="room"]'))).toBe(
					W.room.oneFull,
				);
			},
		);

		behaviour(
			"voluntary EPF reaching into life insurance's limit: both limits counted, as Limits used lists both (PM422-6)",
			async () => {
				salary();
				saveTax({
					years: {
						2026: {
							entries: [
								{ id: 1, relief: "voluntaryEpf", amount: 100_000, name: "" },
							],
						},
					},
				});
				const expected = await page();
				expect(expected).toMatchObject({ rows: 2, limits: 2 });
				await visit(path);
				const room = tile().querySelector('[data-figure="room"]');
				expect(room?.getAttribute("data-of")).toBe("2");
				expect(room?.getAttribute("data-room")).toBe(String(expected.room));
				expect(text(room)).toBe(W.room.oneOfTwo);
			},
		);

		it("a refund of RM 0: the page's own reason under it, and TP1's when answered Yes (PM422-4)", async () => {
			// RM 2,500.00 a month with a relief: no PCB, so nothing to come back.
			salary({ salary: 250_000 });
			saveTax({
				years: {
					2026: {
						entries: [{ id: 1, relief: "sports", amount: 50_000, name: "" }],
					},
				},
			});
			const low = await page();
			expect(low.refund).toBe("0");
			await visit(path);
			expect(sen("refund")).toBe("0");
			expect(text(tile().querySelector('[data-note="none"]'))).toBe(W.none);
			expect(tile().querySelector('[data-note="tp1-yes"]')).toBeNull();
			cleanup();
			// TP1 Yes: the reliefs are already in PCB, so the page's TP1 line, not "No refund".
			salary();
			saveTax({
				years: {
					2026: {
						entries: [{ id: 1, relief: "sports", amount: 50_000, name: "" }],
						tp1: "yes",
					},
				},
			});
			const tp1 = await page();
			expect(tp1.refund).toBe("0");
			await visit(path);
			expect(sen("refund")).toBe("0");
			expect(text(tile().querySelector('[data-note="tp1-yes"]'))).toBe(
				W.tp1Yes,
			);
			expect(tile().querySelector('[data-note="none"]')).toBeNull();
			cleanup();
			salary();
			// A refund above 0: neither line.
			saveTax({
				years: {
					2026: {
						entries: [{ id: 1, relief: "sports", amount: 50_000, name: "" }],
					},
				},
			});
			await visit(path);
			expect(Number(sen("refund"))).toBeGreaterThan(0);
			expect(tile().querySelector('[data-note="none"]')).toBeNull();
			expect(tile().querySelector('[data-note="tp1-yes"]')).toBeNull();
		});
	});
}
