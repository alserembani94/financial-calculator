// Tests only (#313, #524): the three comparison cards, the hero's "Left after saving and investing, this
// month" and "How it's worked out", on the whole What you own page in one language.
// WhatYouOwnScreen.measures.test.tsx runs it in English and .measures.ms.test.tsx in Malay, each
// with every expected word typed from docs/research/what-you-own-copy.md (§3, §7, §8, §22), never
// imported from the wording modules, so a change of words fails here first.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import type { Line } from "#/commitments";
import { commitmentsStorageKey, loadCommitments } from "#/commitments/storage";
import {
	commitmentsAgainst,
	savedTakeHome,
	shownTakeHome,
} from "#/commitments/take-home";
import { arrive, dropUnsaved, readUnsaved } from "#/prefill/unsaved";
import { getRouter } from "#/router";
import { shownDetails } from "#/salary/shown";
import { clear, salaryStorageKey } from "#/salary/storage";
import { inEnglish } from "#/site/test/in-english";
import { tenths } from "../measures";
import { clearWhatYouOwn, whatYouOwnStorageKey } from "../storage";

/** The words a language's run expects, typed from the copy. */
export interface MeasuresWords {
	path: string;
	salaryPath: string;
	commitmentsPath: string;
	heroLeft: string;
	monthsLabel: string;
	months: (n: string) => string;
	monthsWorking: (available: string, commitments: string) => string;
	noCommitments: string;
	householdsHeading: string;
	yours: string;
	households: string;
	financial: string;
	liquid: string;
	times: (n: string) => string;
	/** "Households: Bank Negara Malaysia, … (31 March 2026). A reference, not a target." */
	householdsSource: string;
	householdsAsAt: string;
	/** In the ratios' place while a loan has no amount owed (#438, a draft). */
	notShown: (count: number) => string;
	/** Its link to Commitments, What you owe's (copy §3). */
	addOn: (count: number) => string;
	/** The source note, as it reads: "Source: BNM, …. Checked 12 December 2026." */
	sourceNote: string;
	takeHome: string;
	commitments: string;
	saving: (share: string) => string;
	/** Commitments' own line for a take-home from a link's salary, 2026's rules (#229). */
	rulesFromLink: string;
	left: string;
	negative: string;
	noSalary: string;
	noSalaryLink: string;
	working: string;
	/** "How it's worked out"'s lines, in order, with a saved salary. */
	workingLines: string[];
	/** Its take-home line in place of the saved salary's, with a link's salary showing. */
	workingTakeHomeFromLink: string;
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
		"span, p, li, div, h1, h2, h3, a, ul, dt, dd, th, td",
	))
		part.append(" ");
	return norm(copy.textContent ?? "");
};
const figure = (name: string) =>
	document.querySelector(`[data-figure="${name}"]`);

/** RM 5,000.00 a month at 30, single: take-home RM 4,268.20 under 2026's rules. */
const saveSalary = (extra: Record<string, unknown> = {}) =>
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
			...extra,
		}),
	);
const own = (items: unknown[]) =>
	localStorage.setItem(
		whatYouOwnStorageKey,
		JSON.stringify({ version: 2, items }),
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

/** EPF under 55: RM 45,000.00, RM 9,000.00 and RM 6,000.00, and RM 500.00 a month voluntary. */
const EPF = {
	id: 1,
	kind: "epf",
	name: "",
	asAt: "2026-12",
	epf: { persaraan: 4_500_000, sejahtera: 900_000, fleksibel: 600_000 },
	enteredOn: "2026-12-01",
	monthly: 50_000,
	route: "simpan",
};
/**
 * EPF, a bank account (RM 12,500.50), unit trusts (RM 3,000.00) and a house (RM 460,000.00):
 * available now RM 18,500.50 + RM 3,000.00 = RM 21,500.50; financial RM 75,500.50; liquid
 * RM 15,500.50.
 */
const ITEMS = [
	EPF,
	{ id: 2, kind: "bank", name: "", asAt: "2026-12", value: 1_250_050 },
	{
		id: 3,
		kind: "unittrust",
		name: "",
		asAt: "2026-12",
		units: "1000",
		price: "3",
	},
	{ id: 4, kind: "property", name: "", asAt: "2026-12", value: 46_000_000 },
];
/**
 * A house loan owing RM 382,000.00 at RM 1,850.00 a month, rent RM 1,500.00 and a card owing
 * RM 6,200.00 (its minimum RM 310.00): RM 3,660.00 a month, RM 388,200.00 owed.
 */
const LINES: Partial<Line>[] = [
	{ kind: "house", amount: 185_000, owed: 38_200_000 },
	{ kind: "rent", amount: 150_000 },
	{ kind: "card", amount: 620_000 },
];

/** Colours that would read as a signal: errors, success, and the measures' own two (brand.md). */
const SIGNAL =
	/\b(?:bg|text|border|fill|stroke)-(?:\S*(?:red|green|amber|blue|error|success|danger|warning|signal|concern|clear)\S*)/;

export function measuresCases(W: MeasuresWords) {
	const behaviour = inEnglish(W.path);
	beforeEach(() => {
		vi.useFakeTimers({ toFake: ["Date"] });
		vi.setSystemTime(new Date("2026-12-10T09:00:00"));
	});
	afterEach(() => {
		vi.useRealTimers();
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
	const monthsCard = () => screen.getByRole("region", { name: W.monthsLabel });
	const householdsCard = () =>
		screen.getByRole("region", { name: W.householdsHeading });
	const leftCard = () => screen.getByRole("region", { name: W.left });
	const hero = () => figure("net-worth")?.closest("section") ?? null;

	describe(`${W.path}: the comparison cards (#313, #524)`, () => {
		it("shows months covered with its arithmetic, the ratios beside households' with BNM's edition and date, and the month to what's left", async () => {
			saveSalary();
			own(ITEMS);
			commitments(LINES);
			const { container } = await visit();
			// RM 21,500.50 ÷ RM 3,660.00 = 5.874… → 5.9. Financial RM 75,500.50 ÷ RM 388,200.00 =
			// 0.194… → 0.2 times; liquid RM 15,500.50 ÷ RM 388,200.00 = 3.99…% → 4.0%.
			// Take-home RM 4,268.20 − RM 3,660.00 − RM 500.00 = RM 108.20; 500 ÷ 4,268.20 = 11.71%.
			expect(read(monthsCard())).toBe(
				norm(
					`${W.monthsLabel} ${W.months("5.9")} ${W.monthsWorking("RM 21,500.50", "RM 3,660.00")}`,
				),
			);
			expect(read(householdsCard())).toBe(
				norm(
					[
						W.householdsHeading,
						W.financial,
						W.yours,
						W.times("0.2"),
						W.households,
						W.times("2.1"),
						W.liquid,
						W.yours,
						"4.0%",
						W.households,
						"131.3%",
						`${W.householdsSource} ${W.householdsAsAt}`,
						W.sourceNote,
					].join(" "),
				),
			);
			expect(read(leftCard())).toBe(
				norm(
					[
						W.left,
						"RM 108.20",
						W.takeHome,
						"RM 4,268.20",
						W.commitments,
						"RM 3,660.00",
						W.saving("11.71%"),
						"RM 500.00",
					].join(" "),
				),
			);
			expect(figure("months")?.getAttribute("data-tenths")).toBe("59");
			expect(figure("left")?.getAttribute("data-sen")).toBe("10820");
			// The source opens BNM's own document, in a new tab.
			const source = within(householdsCard()).getByRole("link");
			expect(source.getAttribute("href")).toMatch(
				/^https:\/\/www\.bnm\.gov\.my\//,
			);
			expect(source).toHaveAttribute("target", "_blank");
			// Each ratio, then whose figure is whose.
			const list = figure("ratios") as HTMLElement;
			expect(
				within(list)
					.getAllByRole("term")
					.map((dt) => dt.textContent),
			).toEqual([W.financial, W.liquid]);
			expect(
				within(list)
					.getAllByRole("definition")
					.map((dd) => read(dd)),
			).toEqual(
				[
					`${W.yours} ${W.times("0.2")}`,
					`${W.households} ${W.times("2.1")}`,
					`${W.yours} 4.0%`,
					`${W.households} 131.3%`,
				].map(norm),
			);
			// The hero's line is the waterfall's last.
			expect(read(hero())).toContain(norm(`${W.heroLeft} RM 108.20`));
			expect(figure("hero-left")?.getAttribute("data-sen")).toBe("10820");
			// No colour says whether any of it is good or bad (#281, 1).
			for (const card of [monthsCard(), householdsCard(), leftCard()])
				for (const node of card.querySelectorAll("[class]"))
					expect(node.getAttribute("class") ?? "").not.toMatch(SIGNAL);
			expect(await axe(container)).toHaveNoViolations();
		});

		it("shows no ratios while a loan has no amount owed: the line why, with the way to add it (#438)", async () => {
			saveSalary();
			own(ITEMS);
			// A personal loan with no amount owed: what's owed would read RM 388,200.00, too little.
			commitments([...LINES, { kind: "personal", amount: 42_000 }]);
			const { container } = await visit();
			expect(figure("ratios")).toBeNull();
			expect(figure("financial-ratio")).toBeNull();
			const note = householdsCard().querySelector(
				'[data-note="ratios-not-shown"]',
			);
			expect(read(note)).toBe(norm(`${W.notShown(1)} ${W.addOn(1)}`));
			// Under the ratios' heading, with no households' figures or source beside nothing.
			expect(read(householdsCard())).toContain(
				norm(`${W.householdsHeading} ${W.notShown(1)} ${W.addOn(1)}`),
			);
			expect(read(householdsCard())).not.toContain(norm(W.householdsSource));
			const links = within(householdsCard()).getAllByRole("link");
			expect(links.map((link) => link.getAttribute("href"))).toEqual([
				W.commitmentsPath,
			]);
			expect(links[0]).toHaveTextContent(W.addOn(1));
			// The other cards are unchanged: months covered still counts the loan's payment.
			expect(read(figure("months"))).toBe(norm(W.months("5.3")));
			expect(await axe(container)).toHaveNoViolations();
		});

		it("says how many loans have no amount owed, also when none is counted at all (#438)", async () => {
			saveSalary();
			own(ITEMS);
			commitments([
				{ kind: "personal", amount: 42_000 },
				{ kind: "car", amount: 90_000 },
			]);
			await visit();
			expect(figure("ratios")).toBeNull();
			expect(
				read(householdsCard().querySelector('[data-note="ratios-not-shown"]')),
			).toBe(norm(`${W.notShown(2)} ${W.addOn(2)}`));
		});

		it("says when commitments and saving are more than take-home, plainly", async () => {
			saveSalary();
			own(ITEMS);
			commitments([...LINES, { kind: "personal", amount: 60_000 }]);
			await visit();
			// RM 4,268.20 − RM 4,260.00 − RM 500.00 = −RM 491.80.
			expect(read(figure("left"))).toBe(norm("-RM 491.80"));
			expect(within(leftCard()).getByText(W.negative)).toBeInTheDocument();
			expect(read(hero())).toContain(norm(`${W.heroLeft} -RM 491.80`));
		});

		behaviour(
			"shows 0.0 months with nothing available now, and hides the ratios with nothing owed",
			async () => {
				saveSalary();
				own([
					{ ...EPF, epf: { persaraan: 100_000, sejahtera: 0, fleksibel: 0 } },
				]);
				commitments([{ kind: "rent", amount: 150_000 }]);
				await visit();
				expect(read(figure("months"))).toBe(norm(W.months("0.0")));
				expect(read(monthsCard())).toContain(
					norm(W.monthsWorking("RM 0.00", "RM 1,500.00")),
				);
				expect(screen.queryByText(W.householdsHeading)).toBeNull();
				expect(figure("financial-ratio")).toBeNull();
			},
		);

		it("says there are no commitments instead of a number, and still shows the month", async () => {
			saveSalary();
			own(ITEMS);
			await visit();
			expect(figure("months")).toBeNull();
			expect(
				within(monthsCard()).getByText(W.noCommitments),
			).toBeInTheDocument();
			// RM 4,268.20 − RM 0.00 − RM 500.00.
			expect(read(figure("left"))).toBe(norm("RM 3,768.20"));
		});

		it("hides the month and the hero's line without a saved salary, with the way to add one; the rest still shows", async () => {
			own(ITEMS);
			commitments(LINES);
			const { container } = await visit();
			expect(figure("waterfall")).toBeNull();
			expect(figure("hero-left")).toBeNull();
			expect(read(hero())).not.toContain(norm(W.heroLeft));
			expect(within(leftCard()).getByText(W.noSalary)).toBeInTheDocument();
			expect(
				within(leftCard()).getByRole("link", { name: W.noSalaryLink }),
			).toHaveAttribute("href", `${W.salaryPath}#edit`);
			// Months covered and the ratios don't need a salary (#281, 11).
			expect(read(figure("months"))).toBe(norm(W.months("5.9")));
			expect(read(figure("financial-ratio"))).toBe(norm(W.times("0.2")));
			expect(await axe(container)).toHaveNoViolations();
		});

		behaviour("follows a salary saved in another tab", async () => {
			own(ITEMS);
			commitments(LINES);
			await visit();
			expect(figure("left")).toBeNull();
			await act(async () => {
				saveSalary();
				window.dispatchEvent(
					new StorageEvent("storage", { key: salaryStorageKey }),
				);
			});
			expect(read(figure("left"))).toBe(norm("RM 108.20"));
		});

		/** Commitments' hero total, worked out here from what's stored, as Commitments works it. */
		const commitmentsTotal = () =>
			commitmentsAgainst(loadCommitments().lines, savedTakeHome(), "2026-12")
				.total;
		const commitmentsShown = () =>
			Number(figure("commitments")?.getAttribute("data-sen"));

		behaviour("counts Salary's zakat as Commitments does, once", async () => {
			saveSalary({ zakat: true });
			own(ITEMS);
			commitments(LINES);
			await visit();
			// RM 3,660.00 a month and zakat on RM 5,000.00 at 30, single: RM 86.25.
			const total = commitmentsTotal();
			expect(total).toBe(366_000 + 8_625);
			expect(commitmentsShown()).toBe(total);
			expect(read(figure("commitments"))).toBe(norm("RM 3,746.25"));
			// RM 21,500.50 ÷ RM 3,746.25 = 5.739… → 5.7.
			expect(figure("months")?.getAttribute("data-tenths")).toBe(
				String(tenths(2_150_050, total)),
			);
			expect(figure("months")?.getAttribute("data-tenths")).toBe("57");
			expect(read(monthsCard())).toContain(
				norm(W.monthsWorking("RM 21,500.50", "RM 3,746.25")),
			);
			// RM 4,268.20 − RM 3,746.25 − RM 500.00.
			expect(figure("left")?.getAttribute("data-sen")).toBe("2195");
		});

		behaviour(
			"counts zakat once when a line is already zakat paid directly",
			async () => {
				saveSalary({ zakat: true });
				own(ITEMS);
				commitments([
					...LINES,
					{ kind: "otherPayment", amount: 10_000, purpose: "zakat" },
				]);
				await visit();
				// The person's own RM 100.00 zakat line, and not Salary's RM 86.25 too.
				const total = commitmentsTotal();
				expect(total).toBe(366_000 + 10_000);
				expect(commitmentsShown()).toBe(total);
				expect(figure("months")?.getAttribute("data-tenths")).toBe(
					String(tenths(2_150_050, total)),
				);
			},
		);

		behaviour(
			"leaves out a line that has ended, as Commitments does",
			async () => {
				saveSalary();
				own(ITEMS);
				// Two months left from June 2026: its last month is July, so it counts nothing in December.
				commitments([
					...LINES,
					{
						kind: "personal",
						amount: 80_000,
						owed: 160_000,
						monthsLeft: 2,
						enteredIn: "2026-06",
					},
				]);
				await visit();
				expect(commitmentsTotal()).toBe(366_000);
				expect(commitmentsShown()).toBe(366_000);
				expect(figure("months")?.getAttribute("data-tenths")).toBe("59");
				expect(figure("left")?.getAttribute("data-sen")).toBe("10820");
			},
		);

		behaviour(
			"says there are no commitments this month when every listed line has ended",
			async () => {
				saveSalary();
				own(ITEMS);
				commitments([
					{
						kind: "personal",
						amount: 80_000,
						owed: 160_000,
						monthsLeft: 2,
						enteredIn: "2026-06",
					},
				]);
				await visit();
				expect(figure("months")).toBeNull();
				expect(
					within(monthsCard()).getByText(W.noCommitments),
				).toBeInTheDocument();
				expect(read(figure("commitments"))).toBe(norm("RM 0.00"));
			},
		);

		it("works from a link's salary and zakat, as Commitments does, while the link's details show", async () => {
			const user = userEvent.setup({
				advanceTimers: vi.advanceTimersByTime,
			});
			// Saved: RM 5,000.00, zakat off. The link: RM 8,000.00 at 30, zakat on, a car loan and a card.
			saveSalary();
			own(ITEMS);
			commitments(LINES);
			arrive(
				"#gross=8000&age=30&zakat=1&loan=car:706.71&card=3123.45",
				shownDetails().saved,
			);
			await visit();
			const shown = shownTakeHome();
			expect(shown?.fromLink).toBe(true);
			const against = commitmentsAgainst(
				readUnsaved()?.commitments ?? [],
				shown,
				"2026-12",
			);
			// RM 706.71 + the card's minimum RM 156.17 + the link's zakat RM 153.00: Commitments' hero.
			expect(against.total).toBe(101_588);
			expect(commitmentsShown()).toBe(against.total);
			expect(read(figure("commitments"))).toBe(norm("RM 1,015.88"));
			// The link's take-home, not the saved RM 4,268.20.
			expect(shown?.amount).not.toBe(savedTakeHome()?.amount);
			expect(figure("take-home")?.getAttribute("data-sen")).toBe(
				String(shown?.amount),
			);
			expect(read(figure("take-home"))).toBe(norm("RM 6,519.50"));
			expect(figure("months")?.getAttribute("data-tenths")).toBe(
				String(tenths(2_150_050, against.total)),
			);
			// RM 6,519.50 − RM 1,015.88 − RM 500.00 = RM 5,003.62, in the card and the hero.
			expect(figure("left")?.getAttribute("data-sen")).toBe("500362");
			expect(figure("hero-left")?.getAttribute("data-sen")).toBe("500362");
			expect(within(leftCard()).getByText(W.rulesFromLink)).toBeInTheDocument();
			const toggle = screen.getByRole("button", { name: W.working });
			await user.click(toggle);
			const panel = document.getElementById(
				toggle.getAttribute("aria-controls") ?? "",
			);
			const lines = [...(panel?.querySelectorAll("li") ?? [])].map((li) =>
				read(li),
			);
			expect(lines).toContain(norm(W.workingTakeHomeFromLink));
			expect(lines).not.toContain(norm(W.workingLines[11]));
		});

		behaviour(
			"opens How it's worked out by keyboard, with every line",
			async () => {
				const user = userEvent.setup({
					advanceTimers: vi.advanceTimersByTime,
				});
				own(ITEMS);
				const { container } = await visit();
				const toggle = screen.getByRole("button", { name: W.working });
				expect(toggle).toHaveAttribute("aria-expanded", "false");
				expect(
					screen.getByRole("heading", { level: 2, name: W.working }),
				).toBeInTheDocument();
				toggle.focus();
				await user.keyboard("{Enter}");
				expect(toggle).toHaveAttribute("aria-expanded", "true");
				const panel = document.getElementById(
					toggle.getAttribute("aria-controls") ?? "",
				);
				expect(
					[...(panel?.querySelectorAll("li") ?? [])].map((li) => read(li)),
				).toEqual(W.workingLines.map(norm));
				expect(await axe(container)).toHaveNoViolations();
				await user.keyboard(" ");
				expect(toggle).toHaveAttribute("aria-expanded", "false");
			},
		);
	});
}
