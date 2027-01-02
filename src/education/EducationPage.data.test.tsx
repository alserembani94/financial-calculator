// "Changing a data file changes the page" (#38, CR11-1): every input a page's wording reads is
// replaced with a different value, in the calculator's data module (which reads the research data
// files) and its rules module, and each page shows the new value and no longer the old one. A value
// typed into the wording instead would stay as it is, and its line here would fail.

import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { formatRinggit } from "#/design-system";
import { getRouter } from "#/router";

vi.mock("#/devtools", () => ({ default: () => null }));

// Every value below differs from today's. EPF's Part A gets a schedule of its own: you 9%, your
// employer 14% up to RM4,000 and 10% above (today: 11%, and 13% up to RM5,000, 12% above).
vi.mock("#/breakdown/data", async (original) => {
	const real = await original<typeof import("#/breakdown/data")>();
	/** A Third Schedule share: a fraction of the row's top wage, rounded up to the ringgit. */
	const share = (to: number, fraction: number) =>
		Math.ceil((to * fraction) / 100) * 100;
	const eisBands = real.EIS_BANDS.map((band, i, all) =>
		i === all.length - 1 ? { ...band, employee: 2380, employer: 2380 } : band,
	);
	const partA = real.EPF_PART_A.map((row) => ({
		...row,
		employee: share(row.to, 0.09),
		employer: share(row.to, row.to <= 400000 ? 0.14 : 0.1),
	}));
	const socso = real.CONFIG[2027].socso.map((band, i, all) =>
		i === all.length - 1
			? {
					...band,
					first: { ...band.first, employer: 120, employeeWithNEI: 80 },
				}
			: band,
	);
	const year = (y: 2025 | 2026 | 2027) => ({
		...real.CONFIG[y],
		...(y === 2027 && { socso, socsoCeiling: 650000 }),
		epfWageFloor: 190000,
		eisCeiling: 700000,
		selfRelief: 1234500,
		spouseRelief: 456700,
		childRelief: 345600,
		epfRelief: 567800,
		taxTable: real.CONFIG[y].taxTable.map((row, i) => ({
			...row,
			M: i === 0 ? 550000 : row.M,
			rateBp: row.rateBp + 50,
		})),
	});
	return {
		...real,
		EIS_BANDS: eisBands,
		EPF_PART_A: partA,
		CONFIG: { 2025: year(2025), 2026: year(2026), 2027: year(2027) },
		LINDUNG_24_JAM_FROM: "2026-07-15",
		LINDUNG_24_JAM_OPT_OUT_CLOSED: "2026-09-30",
	};
});

// The ages, the rates above the table and where the table ends, as the calculator holds them.
vi.mock("#/breakdown/rules", async (original) => {
	const real = await original<typeof import("#/breakdown/rules")>();
	return {
		...real,
		AGE_60: 61,
		EIS_FROM_AGE: 17,
		EPF_STOPS_AT_AGE: 77,
		EPF_FORMULA_ABOVE: 2_500_000,
		EPF_FORMULA_BP: {
			partA: { employee: 1050, employer: 1250 },
			partE: { employee: 0, employer: 500 },
		},
		SOCSO_SECOND_CATEGORY_IF_JOINED_FROM_AGE: 56,
	};
});

async function visit(path: string) {
	const router = getRouter(createMemoryHistory({ initialEntries: [path] }));
	await act(() => router.load());
	const view = render(<RouterProvider router={router} />);
	await screen.findByRole("heading", { level: 1 });
	return (view.container.textContent ?? "").replace(/\s+/g, " ");
}

const rm = (sen: number) => formatRinggit(sen).replace(/\s+/g, " ");

/**
 * One line of a page, written once for both sets of values: the page holds it with the changed
 * values and not with today's. Today's values are those the real data files give on 6 December
 * 2026; were one to change, its "not" half would pass on its own, but the changed half still holds.
 */
type Check = [input: string, line: (v: Values) => string];
type Values = typeof TODAY;

const TODAY = {
	epf: {
		you: "11%",
		below: "13%",
		step: rm(500000),
		above: "12%",
		limit: rm(2_000_000),
		aYou: "11%",
		aEr: "12%",
		eEr: "4%",
		floor: rm(170000),
		age: 60,
		stops: 75,
		lastRow: `${rm(1_990_001)} to ${rm(2_000_000)}${rm(220000)}${rm(240000)}`,
	},
	socso: {
		age: 60,
		joined: 55,
		youShare: "1.25%",
		erShare: "1.75%",
		ceiling: rm(600000),
		from: "1 June 2026",
		lindung: "0.75%",
		closed: "31 August 2026",
	},
	eis: { both: "0.2%", ceiling: rm(600000), from: 18, below: 60 },
	pcb: {
		none: rm(500000),
		firstRow: `Above ${rm(500000)}, up to ${rm(2_000_000)}1%`,
		self: rm(900000),
		spouse: rm(400000),
		child: rm(200000),
		epf: rm(400000),
	},
};

const CHANGED: typeof TODAY = {
	epf: {
		you: "9%",
		below: "14%",
		step: rm(400000),
		above: "10%",
		limit: rm(2_500_000),
		aYou: "10.5%",
		aEr: "12.5%",
		eEr: "5%",
		floor: rm(190000),
		age: 61,
		stops: 77,
		lastRow: `${rm(1_990_001)} to ${rm(2_000_000)}${rm(180000)}${rm(200000)}`,
	},
	socso: {
		age: 61,
		joined: 56,
		youShare: "1.34%",
		erShare: "2.02%",
		ceiling: rm(650000),
		from: "15 July 2026",
		lindung: "0.84%",
		closed: "30 September 2026",
	},
	eis: { both: "0.4%", ceiling: rm(700000), from: 17, below: 61 },
	pcb: {
		none: rm(550000),
		firstRow: `Above ${rm(550000)}, up to ${rm(2_000_000)}1.5%`,
		self: rm(1234500),
		spouse: rm(456700),
		child: rm(345600),
		epf: rm(567800),
	},
};

const PAGES: Record<keyof typeof TODAY, Check[]> = {
	epf: [
		[
			"the last Part A row (you), and the employer's step read from the rows",
			({ epf: v }) =>
				`You pay about ${v.you} of your wage. Your employer pays about ${v.below} on a wage up to ${v.step}, and about ${v.above} above it.`,
		],
		["EPF_FORMULA_ABOVE", ({ epf: v }) => `Up to ${v.limit} a month`],
		[
			"EPF_FORMULA_ABOVE and Part A's rates above it",
			({ epf: v }) =>
				`Above ${v.limit}, you pay ${v.aYou} and your employer ${v.aEr}`,
		],
		[
			"epfWageFloor",
			({ epf: v }) => `at least the amounts for the minimum wage, ${v.floor}:`,
		],
		[
			"AGE_60 and Part E's employer rate",
			({ epf: v }) =>
				`You pay none from age ${v.age}. Your employer still pays ${v.eEr}.`,
		],
		["EPF_STOPS_AT_AGE", ({ epf: v }) => `None from age ${v.stops}, from you`],
		[
			"AGE_60 in the scope",
			({ epf: v }) =>
				`Part A of the Third Schedule under ${v.age}, and Part E from ${v.age}.`,
		],
		["the last Part A row in the table", ({ epf: v }) => v.lastRow],
	],
	socso: [
		[
			"AGE_60 and the age a late joiner starts in the second category",
			({ socso: v }) =>
				`Under ${v.age}, the first category covers injury at work or on the way, and invalidity. From ${v.age}, or if you first joined SOCSO at ${v.joined} or older,`,
		],
		[
			"the top band's amounts",
			({ socso: v }) =>
				`You pay about ${v.youShare} of your wage, and your employer about ${v.erShare}.`,
		],
		[
			"socsoCeiling",
			({ socso: v }) => `Contributions stop rising above ${v.ceiling}.`,
		],
		[
			"LINDUNG_24_JAM_FROM and the top band's LINDUNG 24 Jam",
			({ socso: v }) =>
				`From ${v.from}, your share includes LINDUNG 24 Jam, about ${v.lindung} of your wage.`,
		],
		[
			"the day the opt-out closed",
			({ socso: v }) => `could opt out of it until ${v.closed}`,
		],
		[
			"AGE_60 in the age rule",
			({ socso: v }) => `From age ${v.age}, all of what you pay`,
		],
	],
	eis: [
		[
			"the top band's amounts",
			({ eis: v }) => `each pay about ${v.both} of your wage.`,
		],
		[
			"eisCeiling",
			({ eis: v }) => `Contributions stop rising above ${v.ceiling}.`,
		],
		["EIS_FROM_AGE", ({ eis: v }) => `None under ${v.from}, from you`],
		["AGE_60, where EIS stops", ({ eis: v }) => `None from age ${v.below},`],
	],
	pcb: [
		[
			"taxTable[0].M",
			({ pcb: v }) => `No tax on the first ${v.none} of chargeable income.`,
		],
		["taxTable's first row and rate", ({ pcb: v }) => v.firstRow],
		["selfRelief", ({ pcb: v }) => `For yourself${v.self}`],
		["spouseRelief", ({ pcb: v }) => `For a spouse with no income${v.spouse}`],
		["childRelief", ({ pcb: v }) => `For each child under 18${v.child}`],
		["epfRelief", ({ pcb: v }) => `For the EPF you pay, up to${v.epf}`],
	],
};

describe("a changed data file changes the page", () => {
	it.each(Object.entries(PAGES))("/%s", async (scheme, checks) => {
		const page = await visit(`/${scheme}`);
		for (const [input, line] of checks) {
			expect(page, `${input}: the changed value`).toContain(line(CHANGED));
			expect(page, `${input}: today's value`).not.toContain(line(TODAY));
		}
	});
});
