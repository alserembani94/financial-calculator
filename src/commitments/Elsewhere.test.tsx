// The same figures on every page (#228, "Figures and signals identical to Commitments"): with one
// storage, Commitments, Salary's card and Your map's Left after commitments tile (#419, which
// replaced its DSR and NDI cards) are rendered through the router, in both languages, and every amount in sen, every share in basis points and every signal
// they show is compared. The cases reach each input Commitments counts with: Salary's zakat, an
// ended line (the month), a card's minimum, a yearly payment, and commitments over take-home.

import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { arrive, dropUnsaved } from "#/prefill/unsaved";
import { clear, load, salaryStorageKey } from "#/salary/storage";
import { visit } from "#/site/test/visit";
import type { Line, ZakatPaid } from "./index";
import { clearCommitments, commitmentsStorageKey } from "./storage";

vi.mock("#/devtools", () => ({ default: () => null }));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(new Date("2026-12-10T09:00:00"));
});
afterEach(() => {
	vi.useRealTimers();
	clear();
	clearCommitments();
	dropUnsaved();
	localStorage.clear();
	sessionStorage.clear();
});

function save(
	salary: Record<string, unknown>,
	lines: Partial<Line>[],
	salaryPaid?: ZakatPaid,
) {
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
			...salary,
		}),
	);
	localStorage.setItem(
		commitmentsStorageKey,
		JSON.stringify({
			lines: lines.map((line, i) => ({
				id: i + 1,
				kind: "car",
				amount: 115_483,
				name: "",
				enteredIn: "2026-12",
				...line,
			})),
			...(salaryPaid && { salaryZakat: { paid: salaryPaid } }),
		}),
	);
}

/** Every figure on the page, by its key: its sen, or its basis points. */
const figures = (root: Element) =>
	Object.fromEntries(
		[...root.querySelectorAll("[data-figure]")].map((el) => [
			el.getAttribute("data-figure"),
			Number(
				el.getAttribute("data-sen") ?? el.getAttribute("data-basis-points"),
			),
		]),
	);
/** A measure card's whole text: its figure, its signal, its lines and its sources. */
const card = (root: Element, measure: string) => {
	const text = root.querySelector(`[data-measure="${measure}"]`)?.textContent;
	return text === undefined ? null : text.replace(/\s+/g, " ");
};

/** What Commitments shows, then Salary's card and Your map, each from the same storage. */
async function pages(lang: "en" | "ms") {
	const at = (path: string) => (lang === "ms" ? `/ms${path}` : path);
	const commitments = (await visit(at("/commitments"))).container;
	const shown = {
		figures: figures(commitments),
		dsr: card(commitments, "dsr"),
		ndi: card(commitments, "ndi"),
	};
	cleanup();
	const salary = (await visit(at("/salary"))).container;
	const title = lang === "ms" ? "Komitmen anda" : "Your commitments";
	const salaryCard = screen.getByRole("heading", { name: title, level: 3 })
		.parentElement as HTMLElement;
	const onSalary = figures(salaryCard);
	expect(salary.querySelectorAll("[data-measure]")).toHaveLength(0);
	cleanup();
	const map = (await visit(at("/map"))).container;
	const tile = map.querySelector('[data-tile="left"]') as HTMLElement;
	const onMap = {
		figures: figures(tile),
		text: (tile.textContent ?? "").replace(/\s+/g, " "),
	};
	cleanup();
	return { shown, onSalary, onMap };
}

/** Commitments' signal words, typed from copy §8 and §9. */
const SIGNALS = {
	en: {
		dsr: ["Below BNM's 60% high-DSR line", "Above BNM's 60% high-DSR line"],
		pair: "Under RM 1,000 with a DSR above 60%, the pair BNM's analysis flags",
	},
	ms: {
		dsr: [
			"Di bawah garis DSR tinggi 60% BNM",
			"Melebihi garis DSR tinggi 60% BNM",
		],
		pair: "Di bawah RM 1,000 dengan DSR melebihi 60%, gandingan yang ditandakan oleh analisis BNM",
	},
};

const CASES: Record<
	string,
	{
		salary: Record<string, unknown>;
		lines: Partial<Line>[];
		salaryPaid?: ZakatPaid;
	}
> = {
	"under take-home, with Salary's zakat, an ended loan, a card and yearly insurance":
		{
			salary: { zakat: true },
			lines: [
				{ kind: "car", amount: 115_483, monthsLeft: 24 },
				// Its last month was November: listed, not counted.
				{
					kind: "personal",
					amount: 50_000,
					monthsLeft: 2,
					enteredIn: "2026-10",
				},
				{ kind: "card", amount: 300_000, statement: "2026-12" },
				{ kind: "insurance", amount: 120_000, often: "yearly" },
				{ kind: "rent", amount: 100_000 },
			],
		},
	"over take-home, above BNM's 60% and NDI under RM 1,000": {
		salary: { salary: 300_000 },
		lines: [
			{ kind: "house", amount: 180_000 },
			{ kind: "rent", amount: 120_000 },
		],
	},
	"zakat through the employer, covered by lower PCB (#654)": {
		salary: { salary: 700_000, zakat: true },
		lines: [
			{ kind: "car", amount: 100_000 },
			{
				kind: "otherPayment",
				purpose: "zakat",
				zakatKind: "savings",
				zakatPaid: "self",
				often: "yearly",
				amount: 120_000,
			},
		],
		salaryPaid: "payroll",
	},
	"payments only: no DSR or NDI": {
		salary: {},
		lines: [{ kind: "rent", amount: 100_000 }],
	},
};

describe.each(["en", "ms"] as const)("in %s", (lang) => {
	it.each(Object.entries(CASES))(
		"%s: the same figures and signals on Commitments, Salary and Your map",
		async (_, { salary, lines, salaryPaid }) => {
			save(salary, lines, salaryPaid);
			const { shown, onSalary, onMap } = await pages(lang);

			// Salary's card: each group's total and what's left, or by how much it's over, as Commitments'.
			expect(onSalary["loans-total"]).toBe(shown.figures["loans-total"]);
			expect(onSalary["payments-total"]).toBe(shown.figures["payments-total"]);
			if (shown.figures.over !== undefined) {
				expect(onSalary.over).toBe(shown.figures.over);
				expect(onSalary["left-after"]).toBeUndefined();
			} else {
				expect(onSalary["left-after"]).toBe(shown.figures["left-after"]);
				expect(onSalary.over).toBeUndefined();
			}
			// Your map's tile: what's left (or by how much it's over) and take-home, as Commitments' hero.
			expect(onMap.figures["left-after"]).toBe(shown.figures["left-after"]);
			expect(onMap.figures["take-home"]).toBe(shown.figures["take-home"]);
			expect(onMap.figures.over).toBe(shown.figures.over);
			if (shown.figures.dsr === undefined) {
				// No loans and credit: Commitments' DSR card asks for one; Your map counts them as RM 0, a
				// DSR of 0% and NDI of all of take-home (#419, story 42).
				expect(onMap.figures.dsr).toBe(0);
				expect(onMap.figures.ndi).toBe(shown.figures["take-home"]);
			} else {
				// DSR's basis points, NDI's sen, and Commitments' signal words.
				expect(onMap.figures.dsr).toBe(shown.figures.dsr);
				expect(onMap.figures.ndi).toBe(shown.figures.ndi);
				for (const signal of SIGNALS[lang].dsr)
					expect(onMap.text.includes(signal), signal).toBe(
						(shown.dsr ?? "").includes(signal),
					);
				// BNM's pair note only where Commitments' NDI card gives it.
				expect(onMap.text.includes(SIGNALS[lang].pair)).toBe(
					(shown.ndi ?? "").includes(SIGNALS[lang].pair),
				);
			}
		},
	);
});

describe("the figures compared", () => {
	it("are the worked ones, so the comparison isn't of two empty pages", async () => {
		const [name, { salary, lines }] = Object.entries(CASES)[0];
		save(salary, lines);
		const { shown, onSalary, onMap } = await pages("en");
		// RM 5,000, single, age 30: take-home RM 4,283.20, Salary's zakat RM 86.25. Loans: the car
		// and the card's 5% of RM 3,000; the ended personal loan isn't counted.
		expect(onSalary, name).toEqual({
			"loans-total": 130_483,
			"payments-total": 100_000 + 10_000 + 8_625,
			"left-after": 428_320 - 130_483 - 118_625,
		});
		expect(onMap.figures).toMatchObject({
			dsr: 3046,
			ndi: 297_837,
			"left-after": 428_320 - 130_483 - 118_625,
		});
		expect(shown.dsr).toContain("Below BNM's 60% high-DSR line");
		expect(shown.ndi).toContain("Outside the group BNM's analysis flags");

		cleanup();
		save(Object.values(CASES)[1].salary, Object.values(CASES)[1].lines);
		const over = await pages("en");
		expect(over.onSalary.over).toBeGreaterThan(0);
		expect(over.onMap.text).toContain("Above BNM's 60% high-DSR line");
		expect(over.onMap.text).toContain(
			"Under RM 1,000 with a DSR above 60%, the pair BNM's analysis flags",
		);
		expect(over.onMap.figures.over).toBeGreaterThan(0);

		cleanup();
		const { salary: own, lines: zakat, salaryPaid } = Object.values(CASES)[2];
		save(own, zakat, salaryPaid);
		// Salary's RM130.75 is covered by PCB of RM290.00, so only the savings' RM100.00 counts.
		const covered = await pages("en");
		expect(covered.onSalary).toEqual({
			"loans-total": 100_000,
			"payments-total": 10_000,
			"left-after": 585_370 - 110_000,
		});
		expect(covered.onMap.figures["left-after"]).toBe(585_370 - 110_000);

		cleanup();
		save(Object.values(CASES)[3].salary, Object.values(CASES)[3].lines);
		const payments = await pages("en");
		expect(payments.shown.figures.dsr).toBeUndefined();
		expect(payments.onMap.figures.dsr).toBe(0);
	});
});

describe("with a prefilled link in the tab (#229)", () => {
	const LINKS = {
		"commitments only, against the saved take-home":
			"loan=car:1154.83&card=3000&pay=insurance:100",
		"details and commitments, against the link's take-home":
			"gross=8000&age=40&zakat=1&loan=house:2500&bnpl=120&pay=rent:900",
		"details only, the saved lines against the link's take-home":
			"gross=3000&age=25",
	};
	describe.each(["en", "ms"] as const)("in %s", (lang) => {
		it.each(Object.entries(LINKS))(
			"%s: the same figures on Commitments, Salary and Your map",
			async (_, link) => {
				save({}, [{ kind: "personal", amount: 70_000 }]);
				arrive(`#${link}`, load());
				const { shown, onSalary, onMap } = await pages(lang);
				expect(shown.figures["left-after"]).toBeDefined();
				expect(onSalary["loans-total"]).toBe(shown.figures["loans-total"]);
				expect(onSalary["payments-total"]).toBe(
					shown.figures["payments-total"],
				);
				expect(onSalary["left-after"]).toBe(shown.figures["left-after"]);
				expect(onMap.figures["left-after"]).toBe(shown.figures["left-after"]);
				expect(onMap.figures.dsr).toBe(shown.figures.dsr);
				expect(onMap.figures.ndi).toBe(shown.figures.ndi);
			},
		);
	});

	it("are the link's: its lines, and its take-home when it has one", async () => {
		save({}, [{ kind: "personal", amount: 70_000 }]);
		arrive(
			`#${LINKS["commitments only, against the saved take-home"]}`,
			load(),
		);
		const only = await pages("en");
		// RM 1,154.83 + RM 150.00 of the saved RM 4,283.20, and RM 100.00 of insurance; the saved
		// personal loan isn't among them.
		expect(only.onSalary).toEqual({
			"loans-total": 130_483,
			"payments-total": 10_000,
			"left-after": 428_320 - 130_483 - 10_000,
		});
		cleanup();
		dropUnsaved();
		arrive(
			`#${LINKS["details only, the saved lines against the link's take-home"]}`,
			load(),
		);
		const details = await pages("en");
		// RM 3,000 at 25: RM 2,627.20 take-home, less the saved RM 700.00.
		expect(details.onSalary["left-after"]).toBe(262_720 - 70_000);
	});
});
