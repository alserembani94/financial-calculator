// Tests only (#421): Your map's EPF retirement savings tile on the whole page in one language.
// MapScreen.retire.test.tsx runs it in English and .retire.ms.test.tsx in Malay, each with every
// expected word typed from spec #415, the owner's Q18 and Your map's own copy (#64), never imported
// from the wording modules, so a change of words fails here first. The figures are the old Your map
// field's and projection's checks, moved onto the tile (spec #415, "Known risks"): ranges from #64's
// worked examples and tests/fixtures/projection-golden.json, and the Simulator's line under EPF's
// benchmarks, rendered from the same storage in the same tab.

import { act, cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { norm, text } from "#/design-system/test/text";
import { dropUnsaved } from "#/prefill/unsaved";
import { clear, salaryStorageKey } from "#/salary/storage";
import { simulatorStorageKey } from "#/simulator/storage";
import { describeInEnglish, inEnglish } from "#/site/test/in-english";
import { visit } from "#/site/test/visit";
import { whatYouOwnStorageKey } from "#/what-you-own/storage";
import { ownEpf } from "#/what-you-own/test/epf-figure";

/** The words a language's run expects, typed from the copy. */
export interface MapRetireWords {
	/** The language's address prefix: "" or "/ms". */
	prefix: string;
	title: string;
	/** The figure's unit, after its high amount. */
	unit: string;
	/** Between the figure's low and high amounts. */
	to: string;
	/** Under the figure: the accounts and the dividend record (PM421-4). */
	about: { under55: string; from55: string; syariah: string };
	signal: { above: string; below: string; depends: string };
	/** Your map's Basic Savings line (W3) for 2026, 2029, 2030 and 2031. */
	basic: { y2026: string; y2029: string; y2030: string; y2031: string };
	/** "Source: EPF, Retirement Income Adequacy, {year}. Checked {date}." */
	source: (year: number) => string;
	estimate: string;
	/** brand.md's line's first sentence, word for word: the tile's estimate line below 28rem (RE421-1). */
	estimateShort: string;
	/** What #64's example rests on, conventional and Syariah, with the two files' sources (CR421-2). */
	assumptions: { conventional: string; syariah: string };
	curve: (age: number, now: string, at60: string, basic: string) => string;
	/** One line, naming no single cause (CR421-1). */
	allAccounts: string;
	noSalary: string;
	promptEpf: string;
	sixtyOrOver: { from60: string; from75: string };
	see: { simulator: string; whatYouOwn: string; salary: string };
	/** The Simulator's line under EPF's benchmarks, at retirement age 60. */
	simulatorYourMap: RegExp;
	/** Your map's old field and choice, gone (#421). */
	field: string;
	dividends: string;
}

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
/** What you own's EPF item, as that page keeps it, with any other items after it. */
const own = (
	epf: Record<string, number>,
	more: Record<string, unknown> = {},
	others: Record<string, unknown>[] = [],
) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({
			version: 5,
			items: [
				{
					id: 1,
					kind: "epf",
					name: "",
					asAt: "2026-12",
					epf,
					enteredOn: "2026-12-01",
					...more,
				},
				...others.map((item, i) => ({
					id: i + 2,
					name: "",
					asAt: "2026-12",
					...item,
				})),
			],
		}),
	);
const simulator = (settings: Record<string, unknown>) =>
	localStorage.setItem(
		simulatorStorageKey,
		JSON.stringify({ version: 2, compare: null, off: [], ...settings }),
	);
/** #64's example: Akaun Persaraan of RM 45,000.00 at 30, the other two accounts empty. */
const PERSARAAN = { persaraan: 4_500_000, sejahtera: 0, fleksibel: 0 };

export function mapRetireCases(W: MapRetireWords) {
	const behaviour = inEnglish(`${W.prefix}/map`);
	const behaviours = describeInEnglish(`${W.prefix}/map`);
	const path = `${W.prefix}/map`;
	const tile = () =>
		document.querySelector<HTMLElement>('[data-tile="retire"]');
	const variant = () =>
		tile()
			?.querySelector("[data-tile-variant]")
			?.getAttribute("data-tile-variant");
	const figure = () =>
		tile()?.querySelector<HTMLElement>('[data-figure="retire"]') ?? null;
	/** The figure as it reads: low, "to", high, unit. */
	const range = (low: string, high: string) =>
		`${low} ${W.to} ${high} ${W.unit}`;
	const link = () => within(tile() as HTMLElement).getByRole("link");
	/** The figure, its low and high, as data. */
	const figures = () => ({
		median: figure()?.getAttribute("data-sen"),
		low: figure()?.getAttribute("data-low"),
		high: figure()?.getAttribute("data-high"),
	});
	const allAccounts = () =>
		tile()?.querySelector<HTMLElement>('[data-note="all-accounts"]') ?? null;
	const signal = () =>
		tile()?.querySelector<HTMLElement>("[data-signal]") ?? null;

	/** The Simulator's line under EPF's benchmarks, from the same storage and tab: its two amounts. */
	async function onSimulator() {
		cleanup();
		const { unmount } = await visit(`${W.prefix}/simulator`);
		const line = document.querySelector('[data-line="your-map"]');
		const words = norm(line?.textContent ?? "");
		unmount();
		expect(words).toMatch(W.simulatorYourMap);
		return [...words.matchAll(/RM ([\d,]+)/g)].map(
			(match) => `${match[1].replaceAll(",", "")}00`,
		);
	}
	/** What you own's EPF projection line, from the same storage and tab: its low and high. */
	async function onWhatYouOwn() {
		cleanup();
		const { unmount } = await visit(`${W.prefix}/what-you-own`);
		const line = document.querySelector(
			'[data-kind="epf"] [data-line="projection"]',
		);
		const shown = {
			low: Number(line?.getAttribute("data-low")),
			high: Number(line?.getAttribute("data-high")),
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

	describe("Your map: the EPF retirement savings tile (#421, stories 28 to 32)", () => {
		it("#64's example, 30 on RM 5,000 with Akaun Persaraan RM 45,000: the range at 60 as the figure, the signal, Basic Savings credited and dated, the assumptions with their sources, the estimate line and the curve; it opens the Simulator", async () => {
			salary();
			own(PERSARAAN);
			const { container } = await visit(path);
			expect(variant()).toBe("plain");
			// tests/fixtures/projection-golden.json, 30 on RM5,000 with RM45,000, conventional: low
			// RM691,285.73, median RM786,898.31, high RM951,516.07, each to RM1,000.
			expect(figures()).toEqual({
				median: "78700000",
				low: "69100000",
				high: "95200000",
			});
			expect(text(tile())).toBe(
				[
					W.title,
					range("RM 691,000", "RM 952,000"),
					W.about.under55,
					W.allAccounts,
					W.estimateShort,
					W.signal.above,
					W.basic.y2026,
					W.source(2026),
					W.assumptions.conventional,
					W.estimate,
					`${W.see.simulator} →`,
				].join(" "),
			);
			expect(signal()?.getAttribute("data-signal")).toBe("above-all");
			expect(signal()?.querySelector(".text-signal-clear")).not.toBeNull();
			const picture = tile()?.querySelector(
				'[data-picture="curve"]',
			) as HTMLElement;
			// Its own class from tile-sm, as the other tiles' pictures; inside the detail, so shown from tile-lg (28rem, RE421-2).
			expect(picture.className).toContain("hidden");
			expect(picture.className).toContain("@tile-sm/tile:block");
			expect(
				norm(
					picture.querySelector('[role="img"]')?.getAttribute("aria-label") ??
						"",
				),
			).toBe(W.curve(30, "RM 45,000", "RM 787,000", "RM 270,000"));
			// Basic Savings dashed across the curve.
			expect(picture.querySelector('[data-curve="mark"]')).not.toBeNull();
			expect(link()).toHaveAttribute("href", `${W.prefix}/simulator`);
			expect(link()).toHaveAccessibleDescription(W.see.simulator);
			// The figure and Basic Savings, never a by-age line (#404) or "on track" (39.5%).
			expect(text(tile())).not.toMatch(
				/on track|39\.5|by age|mengikut umur|landasan/i,
			);
			// What you own's figure counts the same Akaun Persaraan with 12 months of contributions
			// into every account: different (owner, Q18), said under the figure.
			expect(allAccounts()).not.toBeNull();
			expect(await axe(container)).toHaveNoViolations();
		});

		behaviour(
			"gives the Simulator's figure under EPF's benchmarks, for the same saved details (AC)",
			async () => {
				salary();
				own(PERSARAAN);
				// The Simulator's own settings change neither: its line is Your map's projection.
				simulator({ retire: 60, raise: 500, inflation: 300 });
				const expected = await onSimulator();
				expect(expected).toEqual(["69100000", "95200000"]);
				await visit(path);
				expect([figures().low, figures().high]).toEqual(expected);
			},
		);

		it.each([
			[
				"below in all three: 50 on RM1,700 with nothing yet",
				{ salary: 170_000, age: 50 },
				{ persaraan: 0, sejahtera: 0, fleksibel: 0 },
				["RM 50,000", "RM 54,000"],
				"below",
				"text-signal-concern",
			],
			[
				"depending on dividends: 45 on RM2,500 with RM80,000",
				{ salary: 250_000, age: 45 },
				{ persaraan: 8_000_000, sejahtera: 0, fleksibel: 0 },
				["RM 245,000", "RM 296,000"],
				"depends",
				"text-content-secondary",
			],
			[
				"depending on dividends from 55: 57 on RM5,000 with Akaun 55 and Akaun Emas, RM200,000",
				{ salary: 500_000, age: 57 },
				{ akaun55: 15_000_000, emas: 5_000_000 },
				["RM 266,000", "RM 278,000"],
				"depends",
				"text-content-secondary",
			],
			[
				"never across Basic Savings from its signal (CR87-4): 59 on RM1,700 with RM252,300",
				{ salary: 170_000, age: 59 },
				{ akaun55: 25_230_000, emas: 0 },
				["RM 266,000", "RM 269,000"],
				"below",
				"text-signal-concern",
			],
		] as const)("%s", async (_, details, epf, [low, high], side, tone) => {
			salary(details);
			own(epf);
			await visit(path);
			expect(text(figure()?.closest("div"))).toBe(range(low, high));
			expect(text(signal())).toBe(W.signal[side]);
			expect(signal()?.querySelector(`.${tone}`)).not.toBeNull();
			// One signal, for the figure, never one for the person.
			expect(tile()?.querySelectorAll("[data-signal]")).toHaveLength(1);
			expect(text(tile())).toContain(
				details.age >= 55 ? W.about.from55 : W.about.under55,
			);
		});

		it.each([
			["2025, before EPF's first figure: 2026's", "2025-12-31", "y2026", 2026],
			["2029", "2029-01-01", "y2029", 2029],
			["2030, the last published year", "2030-06-15", "y2030", 2030],
			[
				"2031, after it: EPF's latest published figure",
				"2031-03-01",
				"y2031",
				2030,
			],
		] as const)(
			"Basic Savings follows the calendar year: %s",
			async (_, today, line, year) => {
				vi.setSystemTime(new Date(`${today}T09:00:00`));
				salary({ savedOn: today });
				own(PERSARAAN, { asAt: today.slice(0, 7), enteredOn: today });
				await visit(path);
				const basic = tile()?.querySelector('[data-figure="basic"]');
				expect(text(basic)).toBe(W.basic[line]);
				expect(basic?.getAttribute("data-year")).toBe(String(year));
				expect(text(tile())).toContain(W.source(year));
			},
		);

		it("Syariah savings, chosen on What you own's EPF form and kept with Salary's details, give the Syariah range (#90)", async () => {
			salary({ savingsType: "syariah" });
			own(PERSARAAN);
			const expected = await onSimulator();
			await visit(path);
			// tests/fixtures/projection-golden.json, Syariah: RM637,059.95 to RM864,703.13, median
			// RM751,067.83.
			expect(figures()).toEqual({
				median: "75100000",
				low: "63700000",
				high: "86500000",
			});
			expect([figures().low, figures().high]).toEqual(expected);
			// The record is named under the figure and in the assumptions (PM421-4).
			expect(text(tile())).toContain(
				`${range("RM 637,000", "RM 865,000")} ${W.about.syariah}`,
			);
			expect(text(tile()?.querySelector('[data-note="assumptions"]'))).toBe(
				W.assumptions.syariah,
			);
		});

		behaviour(
			"says when EPF is worked out on the minimum wage because the pay is lower",
			async () => {
				const assumptions = () =>
					text(tile()?.querySelector('[data-note="assumptions"]'));
				const floor =
					"EPF's 2026 contribution rates on the RM 1,700.00 minimum wage, 75%";
				salary({ salary: 10_000 });
				own(PERSARAAN);
				await visit(path);
				expect(assumptions()).toContain(floor);
				cleanup();
				// At RM10 or less there's no EPF at all, and from the minimum wage it's the pay's own.
				for (const none of [1_000, 170_000]) {
					salary({ salary: none });
					own(PERSARAAN);
					await visit(path);
					expect(assumptions()).toContain("EPF's 2026 contribution rates, 75%");
					cleanup();
				}
			},
		);

		behaviour(
			"is the same whatever else What you own and the Simulator hold: Akaun Persaraan on EPF's own assumptions only",
			async () => {
				salary();
				own(PERSARAAN);
				await visit(path);
				const alone = figures();
				cleanup();
				// The other two accounts, a voluntary amount a month, the person's own rate, another
				// entry, and the Simulator's retirement age, raise and inflation far from its defaults.
				own(
					{ persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
					{ monthly: 50_000, route: "topup", ownRate: 800 },
					[{ kind: "bank", value: 1_250_050 }],
				);
				simulator({ retire: 50, raise: 1_000, inflation: 500 });
				await visit(path);
				expect(figures()).toEqual(alone);
			},
		);

		behaviour(
			"follows What you own's EPF from another tab, as Your map's field did (#311)",
			async () => {
				salary();
				own(PERSARAAN);
				await visit(path);
				expect(figures().median).toBe("78700000");
				await ownEpf({ persaraan: 0, sejahtera: 0, fleksibel: 0 });
				// RM 0.00 is a balance: the projection from contributions alone (golden: RM638,476.37).
				expect(figures().median).toBe("63800000");
			},
		);

		behaviour(
			"starts from the savings as entered, to the sen; only the projected amounts are rounded",
			async () => {
				salary();
				own({ persaraan: 4_567_850, sejahtera: 0, fleksibel: 0 });
				await visit(path);
				expect(figure()?.getAttribute("data-now")).toBe("4567850");
				expect(Number(figures().median) % 100_000).toBe(0);
			},
		);
	});

	describe("Your map: the EPF retirement savings tile's line on What you own's figure (owner, Q18)", () => {
		behaviour(
			"isn't there when What you own's figure is the same: from 55 at retirement age 60, both count Akaun 55 and Akaun Emas, all of it",
			async () => {
				salary({ age: 57 });
				own({ akaun55: 15_000_000, emas: 5_000_000 });
				const wyo = await onWhatYouOwn();
				await visit(path);
				// What you own's EPF line gives the same low and high.
				expect({
					low: Number(figures().low),
					high: Number(figures().high),
				}).toEqual(wyo);
				expect(wyo.low).toBeGreaterThan(0);
				expect(allAccounts()).toBeNull();
			},
		);

		it("says What you own's is higher when it counts more: the other accounts, from 55 too (Akaun 55 and Akaun Emas, retiring at 65)", async () => {
			salary({ age: 57 });
			own({ akaun55: 15_000_000, emas: 5_000_000 });
			simulator({ retire: 65 });
			await visit(path);
			expect(text(allAccounts())).toBe(W.allAccounts);
		});

		behaviour(
			"says only that it differs when What you own's is lower: retiring at 56, before 60",
			async () => {
				salary({ age: 55 });
				own({ akaun55: 15_000_000, emas: 5_000_000 });
				simulator({ retire: 56 });
				const wyo = await onWhatYouOwn();
				await visit(path);
				expect(wyo.high).toBeLessThan(
					Number(figure()?.getAttribute("data-high")),
				);
				expect(text(allAccounts())).toBe(W.allAccounts);
				// From 55 exactly, Akaun 55 and Akaun Emas.
				expect(text(tile())).toContain(W.about.from55);
			},
		);

		behaviour(
			"says only that it differs when What you own's figure falls inside the tile's range: Akaun Persaraan only, the person's own rate of 5.00% (CR421)",
			async () => {
				salary();
				own(PERSARAAN, { ownRate: 500 });
				const wyo = await onWhatYouOwn();
				await visit(path);
				// One rate: What you own's low and high are the same, above the tile's low, below its high.
				expect(wyo.low).toBe(wyo.high);
				expect(wyo.low).toBeGreaterThan(Number(figures().low));
				expect(wyo.high).toBeLessThan(Number(figures().high));
				// Neither higher nor lower: the line gives no direction and no single cause (CR421-1).
				expect(text(allAccounts())).toBe(W.allAccounts);
			},
		);

		behaviour(
			"follows the Simulator's retirement age from another tab",
			async () => {
				salary({ age: 57 });
				own({ akaun55: 15_000_000, emas: 5_000_000 });
				await visit(path);
				expect(allAccounts()).toBeNull();
				simulator({ retire: 65 });
				await act(async () => {
					window.dispatchEvent(
						new StorageEvent("storage", { key: simulatorStorageKey }),
					);
				});
				expect(text(allAccounts())).toBe(W.allAccounts);
			},
		);

		behaviour(
			"names no single cause when the person's own rate makes it lower, though What you own counts more accounts (CR421-1, probe P1)",
			async () => {
				salary();
				own(
					{ persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
					{ ownRate: 100 },
				);
				const wyo = await onWhatYouOwn();
				await visit(path);
				expect(wyo.high).toBeLessThan(Number(figures().low));
				expect(text(allAccounts())).toBe(W.allAccounts);
			},
		);
	});

	behaviours(
		"Your map: the EPF retirement savings tile's detail by its width (QA421-1)",
		() => {
			it("below 28rem, only the figure, the line under it and the estimate's first sentence; the rest, the signal with its source together, from tile-lg (RE421-2)", async () => {
				salary();
				own(PERSARAAN);
				await visit(path);
				const shown = (node: Element | null | undefined) => {
					// Hidden at some width by its own class or an ancestor's, inside the tile.
					for (let at = node; at && at !== tile(); at = at.parentElement)
						if (at.classList.contains("hidden")) return false;
					return true;
				};
				// Hidden below tile-lg by its own class or an ancestor's (the curve's own is tile-sm's).
				const fromLg = (node: Element | null | undefined) => {
					for (let at = node; at && at !== tile(); at = at.parentElement)
						if (
							at.classList.contains("hidden") &&
							at.classList.contains("@tile-lg/tile:block")
						)
							return true;
					return false;
				};
				expect(shown(figure())).toBe(true);
				expect(
					shown(tile()?.querySelector('[data-figure="retire-high"]')),
				).toBe(true);
				expect(shown(tile()?.querySelector('[data-note="about"]'))).toBe(true);
				// brand.md's line next to a projection at every size (RE421-1): below 28rem its first
				// sentence, which claims no assumptions shown; from 28rem the whole line, after them.
				const short = tile()?.querySelector('[data-note="estimate-short"]');
				expect(shown(short)).toBe(true);
				expect(text(short)).toBe(W.estimateShort);
				expect(short?.classList.contains("@tile-lg/tile:hidden")).toBe(true);
				expect(W.estimate.startsWith(`${W.estimateShort} `)).toBe(true);
				const full = tile()?.querySelector('[data-note="estimate"]');
				expect(text(full)).toBe(W.estimate);
				expect(fromLg(full)).toBe(true);
				for (const part of [
					'[data-note="all-accounts"]',
					"[data-signal]",
					'[data-picture="curve"]',
					'[data-figure="basic"]',
					'[data-note="source"]',
					'[data-note="assumptions"]',
				])
					expect(fromLg(tile()?.querySelector(part)), part).toBe(true);
				// The signal and Basic Savings' source share the one wrapper that hides: never one alone.
				const detail = tile()?.querySelector('[data-detail="retire"]');
				expect(detail?.contains(signal())).toBe(true);
				expect(
					detail?.contains(
						tile()?.querySelector('[data-note="source"]') ?? null,
					),
				).toBe(true);
				expect(detail?.className).toContain("hidden");
				expect(detail?.className).toContain("@tile-lg/tile:block");
			});
		},
	);

	describe("Your map: the EPF retirement savings tile's other states (#421)", () => {
		it("with no EPF on What you own: a prompt to add it on What you own's EPF form", async () => {
			salary();
			await visit(path);
			expect(variant()).toBe("prompt");
			expect(text(tile())).toBe(
				`${W.title} ${W.promptEpf} ${W.see.whatYouOwn} →`,
			);
			expect(link()).toHaveAttribute(
				"href",
				`${W.prefix}/what-you-own#edit-epf`,
			);
			expect(figure()).toBeNull();
		});

		it("with no salary saved: a prompt to add it, leading to Salary", async () => {
			own(PERSARAAN, { age: 30 });
			await visit(path);
			expect(variant()).toBe("prompt");
			expect(text(tile())).toBe(`${W.title} ${W.noSalary} ${W.see.salary} →`);
			expect(link()).toHaveAttribute("href", `${W.prefix}/salary`);
		});

		it.each([
			[60, "from60"],
			[74, "from60"],
			[75, "from75"],
		] as const)("at %i: no projection, and why", async (age, line) => {
			salary({ age });
			own({ akaun55: 15_000_000, emas: 5_000_000 });
			await visit(path);
			expect(variant()).toBe("plain");
			expect(text(tile())).toBe(
				`${W.title} ${W.sixtyOrOver[line]} ${W.see.simulator} →`,
			);
			expect(link()).toHaveAttribute("href", `${W.prefix}/simulator`);
		});

		behaviour(
			"Your map's EPF field, its choice of dividends and the projection chart are gone (#421): EPF is entered on What you own",
			async () => {
				salary();
				own(PERSARAAN);
				await visit(path);
				expect(screen.queryByRole("textbox", { name: W.field })).toBeNull();
				expect(
					screen.queryByRole("radiogroup", { name: W.dividends }),
				).toBeNull();
				expect(document.querySelector('[data-chart="projection"]')).toBeNull();
				// Nothing under the grid but the privacy note.
				const grid = document
					.querySelector('[data-tile="retire"]')
					?.closest("ul") as HTMLElement;
				expect(
					grid.parentElement?.nextElementSibling?.querySelector(
						"section, form",
					),
				).toBeFalsy();
			},
		);
	});
}
