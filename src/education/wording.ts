// The education pages' words (#38, spec #27 §4.4, §7). Every rate, amount, age and date comes from
// the rules module that writes /rules.json (src/seo/rules-file.ts), never typed here, so a page
// can't disagree with the file or with the Salary screen. Amounts are whole sen, written with
// `formatRinggit`. Each string is a whole sentence, for translation (docs/brand.md).

import { formatRinggit, type Sen } from "#/design-system";
import { TERMS } from "#/salary/wording";
import type { SchemeId } from "#/seo/pages";
import type { RulesFile } from "#/seo/rules-file";

/** One year's rules, as /rules.json holds them. */
export type YearRules = RulesFile["years"][string];
type EpfRow = YearRules["epf"]["partA"][number];
type Band = { above: Sen; upTo: Sen | null };

/** A rate as a percentage, to at most two decimal places: 0.11 is "11%", 0.0175 is "1.75%". */
export function percent(fraction: number): string {
	return new Intl.NumberFormat("en-MY", {
		style: "percent",
		maximumFractionDigits: 2,
	}).format(fraction);
}

/** One amount as a share of another, to the hundredth of a percent: what "about" a rate is. */
const share = (part: Sen, whole: Sen) => Math.round((part / whole) * 1e4) / 1e4;

/** "1 June 2026", for a YYYY-MM-DD day. */
const longDay = (iso: string) =>
	new Intl.DateTimeFormat("en-GB", {
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	}).format(new Date(`${iso}T00:00:00Z`));

/** A band's label in a table: "Above RM 900.00, up to RM 1,000.00", or "Above RM 6,000.00". */
export function bandLabel({ above, upTo }: Band): string {
	return upTo === null
		? `Above ${formatRinggit(above)}`
		: `Above ${formatRinggit(above)}, up to ${formatRinggit(upTo)}`;
}

/** A Third Schedule row's label in a table: "RM 4,980.01 to RM 5,000.00". */
export function rowLabel({ from, to }: EpfRow): string {
	return `${formatRinggit(from)} to ${formatRinggit(to)}`;
}

/** The bands to show from a contribution table: each that ends on a whole RM1,000, and the last. */
export function exampleBands<T extends Band>(bands: readonly T[]): T[] {
	return bands.filter(
		(band, i) =>
			i === bands.length - 1 ||
			(band.upTo !== null && band.upTo % 100_000 === 0),
	);
}

/** A Third Schedule row's share of the wage at the top of its band, in whole percent. */
const rowPercent = (amount: Sen, row: EpfRow) =>
	Math.round((amount * 100) / row.to);

/**
 * Where the employer's EPF rate steps down, read from the Third Schedule's own rows: from the
 * last row back, the last row whose employer share is a different whole percent of its wage.
 * None if the rate is the same all the way down.
 */
export function employerStep(rows: readonly EpfRow[]) {
	const last = rows[rows.length - 1];
	const top = rowPercent(last.employer, last);
	for (let i = rows.length - 2; i >= 0; i--) {
		const below = rowPercent(rows[i].employer, rows[i]);
		if (below !== top) return { upTo: rows[i].to, below, above: top };
	}
	return undefined;
}

/**
 * The Third Schedule rows to show: the row the minimum wage falls in, each row that ends on a
 * whole RM1,000 up to the employer's step, the first row after it, then each that ends on a whole
 * RM5,000.
 */
export function exampleRows(rows: readonly EpfRow[], floor: Sen): EpfRow[] {
	const step = employerStep(rows)?.upTo ?? 0;
	return rows.filter(
		(row, i) =>
			(row.from <= floor && floor <= row.to) ||
			(row.to > floor && row.to <= step && row.to % 100_000 === 0) ||
			rows[i - 1]?.to === step ||
			(row.to > step && row.to % 500_000 === 0),
	);
}

export const PAGE_TEXT = {
	whatItIs: "What it is",
	whoPays: "Who pays and how much",
	ages: "Age rules",
	examples: "Some bands of the table",
	wage: "Wage",
	sources: "Sources",
	year: "Financial year",
	you: "You",
	employer: "Your employer",
	toSalary: "See what it takes from a salary",
	licence: [
		"This text and the rules on this page are shared under ",
		"CC BY 4.0",
		".",
	],
	updated: (iso: string) => `Page updated ${longDay(iso)}.`,
	/** The line under each page's rates, linking /rules.json: the words fit what the page shows. */
	rulesFile: {
		epf: [
			"Every row, for each year Petawang offers, is in its ",
			"rules file",
			".",
		],
		socso: [
			"Every band, for each year Petawang offers, is in its ",
			"rules file",
			".",
		],
		eis: [
			"Every band, for each year Petawang offers, is in its ",
			"rules file",
			".",
		],
		pcb: [
			"The reliefs and this table, for each year Petawang offers, are also in its ",
			"rules file",
			".",
		],
	} satisfies Record<SchemeId, readonly [string, string, string]>,
	proposal: {
		title: "Proposed in Budget 2027, not yet law",
		body: "Not used in Petawang's figures.",
	},
} as const;

/**
 * Proposals that aren't law, by scheme, shown under the label only (CLAUDE.md, spec #27 §7).
 * Budget 2027 changes income tax; it announced no change to EPF, SOCSO or EIS rates
 * (docs/research/reports/Malaysia Budget 2027 tax changes.md), so those pages show none.
 */
export const PROPOSALS: Partial<Record<SchemeId, string>> = {
	pcb: "Budget 2027 would raise the relief for yourself and change the rates on some bands of income.",
};

/** What the scheme is: two or three sentences, starting from its term hint (spec #13 §10.1). */
export const WHAT_IT_IS = {
	epf: [
		TERMS.epf.text,
		"The amounts are set by the Third Schedule of the Employees Provident Fund Act 1991.",
	],
	socso: [
		TERMS.socso.text,
		"The amounts are set by the contribution table of the Employees' Social Security Act 1969.",
	],
	eis: [
		TERMS.eis.text,
		"The amounts are set by the contribution table of the Employment Insurance System Act 2017.",
	],
	pcb: [
		TERMS.pcb.text,
		"When you file your tax return, any tax still due is paid then, and any paid over is refunded.",
	],
} as const;

export function epfText(r: YearRules["epf"], year: number) {
	const last = r.partA[r.partA.length - 1];
	const step = employerStep(r.partA);
	const age = r.ages.partEFromAge;
	return {
		scope: `These are the rates for Malaysian citizens: Part A of the Third Schedule under ${age}, and Part E from ${age}.`,
		table: `Up to ${formatRinggit(r.aboveTable.above)} a month, the Third Schedule gives each share in whole ringgit, in a row for each range of wage.`,
		rates: step
			? `You pay about ${rowPercent(last.employee, last)}% of your wage. Your employer pays about ${step.below}% on a wage up to ${formatRinggit(step.upTo)}, and about ${step.above}% above it.`
			: `You pay about ${rowPercent(last.employee, last)}% of your wage, and your employer about ${rowPercent(last.employer, last)}%.`,
		above: `Above ${formatRinggit(r.aboveTable.above)}, you pay ${percent(r.aboveTable.partA.employee)} and your employer ${percent(r.aboveTable.partA.employer)}, and the total is rounded up to the next ringgit.`,
		floor: `For a full month's work, a wage under ${formatRinggit(r.wageFloor)}, the minimum wage, is counted as ${formatRinggit(r.wageFloor)}. Petawang counts it this way for every month of ${year}.`,
		ages: [
			`You pay none from age ${r.ages.partEFromAge}. Your employer still pays ${percent(r.aboveTable.partE.employer)}.`,
			`None from age ${r.ages.noneFromAge}, from you or your employer.`,
		],
		examples: "Some rows of the Third Schedule",
		caption: `EPF each month under ${age} in ${year}, for some rows of the Third Schedule`,
	};
}

export function socsoText(r: YearRules["socso"], year: number) {
	const top = r.bands[r.bands.length - 1];
	const first = top.firstCategory as { employee: Sen; employer: Sen };
	const lindung =
		"employeeLindung24Jam" in top.firstCategory
			? top.firstCategory.employeeLindung24Jam
			: undefined;
	const age = r.ages.secondCategoryFromAge;
	const joined = r.ages.secondCategoryIfJoinedFromAge;
	const secondPaysLindungOnly =
		"employeeLindung24Jam" in top.secondCategory &&
		top.secondCategory.employee === top.secondCategory.employeeLindung24Jam;
	return {
		categories: `Under ${age}, the first category covers injury at work or on the way, and invalidity. From ${age}, or if you first joined SOCSO at ${joined} or older, the second category covers injury at work or on the way.`,
		rates: `You pay about ${percent(share(first.employee, top.assumedWage))} of your wage, and your employer about ${percent(share(first.employer, top.assumedWage))}.`,
		ceiling: `Contributions stop rising above ${formatRinggit(r.ceiling)}.`,
		lindung:
			lindung !== undefined && r.lindung24JamFrom
				? [
						`From ${longDay(r.lindung24JamFrom)}, your share includes LINDUNG 24 Jam, about ${percent(share(lindung, top.assumedWage))} of your wage. It also covers accidents outside work, such as at home or on the road.`,
						...(r.lindung24JamOptOutClosed
							? [
									`Local employees could opt out of it until ${longDay(r.lindung24JamOptOutClosed)}, when the window closed. Most pay it, and first-time workers must contribute.`,
								]
							: []),
						`Petawang's figures count it for every month of ${year}.`,
					]
				: undefined,
		ages: [
			secondPaysLindungOnly
				? `From age ${age}, all of what you pay is LINDUNG 24 Jam. Your employer still pays for injury at work.`
				: `You pay none from age ${age}. Your employer still pays for injury at work.`,
		],
		caption: `SOCSO each month under ${age}, for some bands of the ${year} table`,
		lindungColumn: "Of yours, LINDUNG 24 Jam",
	};
}

export function eisText(r: YearRules["eis"], year: number) {
	const top = r.bands[r.bands.length - 1];
	const you = share(top.employee, top.assumedWage);
	const employer = share(top.employer, top.assumedWage);
	return {
		rates:
			you === employer
				? `You and your employer each pay about ${percent(you)} of your wage.`
				: `You pay about ${percent(you)} of your wage, and your employer about ${percent(employer)}.`,
		ceiling: `Contributions stop rising above ${formatRinggit(r.ceiling)}.`,
		ages: [
			`None under ${r.ages.fromAge}, from you or your employer.`,
			`None from age ${r.ages.belowAge}, from you or your employer.`,
		],
		caption: `EIS each month, for some bands of the ${year} table`,
	};
}

export function pcbText(r: YearRules["pcb"]) {
	return {
		method: [
			"PCB is worked out from your chargeable income for the year: your pay for the year, less your reliefs.",
			"LHDN's method works the year out again each month, from your pay so far, and takes off what has already been deducted.",
		],
		reliefsHeading: "Reliefs PCB counts, for the year",
		reliefs: [
			{ id: "self", title: "For yourself", amount: r.reliefs.self },
			{
				id: "spouse",
				title: "For a spouse with no income",
				amount: r.reliefs.spouse,
			},
			{
				id: "child",
				title: "For each child under 18",
				amount: r.reliefs.perChild,
			},
			{
				id: "epf",
				title: "For the EPF you pay, up to",
				amount: r.reliefs.epfUpTo,
			},
		],
		ratesHeading: "Tax rates for the year",
		none: `No tax on the first ${formatRinggit(r.table[0].M)} of chargeable income.`,
		bands:
			"Each rate applies only to the part of your chargeable income in its band.",
		rebate:
			"PCB also takes off the tax rebate for smaller chargeable incomes, so less is due at those incomes than these rates alone give.",
		caption: "Income tax rates on chargeable income for the year",
		incomeColumn: "Chargeable income for the year",
		rateColumn: "Rate on this band",
		rows: r.table.map((row, i) => ({
			id: String(row.M),
			label: bandLabel({ above: row.M, upTo: r.table[i + 1]?.M ?? null }),
			rate: percent(row.rate),
		})),
	};
}
