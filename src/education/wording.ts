// The education pages' words (#38, spec #27 §4.4, §7). Every rate, amount, age and date comes from
// the rules module that writes /rules.json (src/seo/rules-file.ts), never typed here, so a page
// can't disagree with the file or with the Salary screen. Amounts are whole sen, written with
// `formatRinggit`. Each string is a whole sentence, for translation (docs/brand.md).

import { formatRinggit, type Sen } from "#/design-system";
import type { SchemeId } from "#/seo/pages";
import type { RulesFile } from "#/seo/rules-file";
import { formatDate } from "#/site/language";
import type { LinkSentence } from "#/site/link-sentence";
import { EPF_AGES, EPF_SPLIT } from "./epf-accounts";
import { employerStep, epfRowFor, rowPercent } from "./examples";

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

/** "1 June 2026", for a YYYY-MM-DD day: in this module's language, English. */
const longDay = (iso: string) => formatDate(iso, "en");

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

export const PAGE_TEXT = {
	whatItIs: "What it is",
	whoPays: "Who pays and how much",
	ages: "Age rules",
	examples: "Some bands of the table",
	wage: "Wage",
	year: "Financial year",
	you: "You",
	employer: "Your employer",
	toSalary: "See what it takes from a salary",
	licence: [
		"This text and the rules on this page are shared under ",
		"CC BY 4.0",
		".",
	],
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
		/** The link that ends the note, to the article on what the Budget changes (#162, #169). */
		link: "What Budget 2027 changes",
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

/**
 * What the scheme is (spec #13 §10.1): the sentences after its term hint. The page opens with the
 * Salary screen's own term hint (`TERMS[scheme].text`), which has its one home there.
 */
export const WHAT_IT_IS = {
	epf: [
		"The amounts are set by the Third Schedule of the Employees Provident Fund Act 1991.",
	],
	socso: [
		"The amounts are set by the contribution table of the Employees' Social Security Act 1969.",
	],
	eis: [
		"The amounts are set by the contribution table of the Employment Insurance System and Employment Services Act 2017.",
	],
	pcb: [
		"When you file your tax return, any tax still due is paid then, and any paid over is refunded.",
	],
} as const;

/**
 * "Your EPF accounts" (#321), a section of the EPF page only: the three accounts under 55, what
 * changes at 55, and the voluntary contributions KWSP names, in plain words. Its facts are KWSP's
 * Account Restructuring FAQ's (`EPF_SPLIT`, `EPF_AGES`); the voluntary lines give no amount, rate,
 * cap or age, and match KWSP's own pages (opened by the owner, 20 Dec 2026). Every string is a draft for Atif's
 * review (what-you-own copy §26). Each scheme name is KWSP's own, the same in both languages.
 */
export const EPF_ACCOUNTS = (() => {
	const { from, persaraan, sejahtera, fleksibel, fleksibelMinimum } = EPF_SPLIT;
	const { akaun55, emas } = EPF_AGES;
	return {
		heading: "Your EPF accounts",
		intro: [
			`Since ${longDay(from)}, EPF keeps the savings of members under ${akaun55} in three accounts. Each contribution is split between them: ${persaraan}% to Akaun Persaraan, ${sejahtera}% to Akaun Sejahtera and ${fleksibel}% to Akaun Fleksibel.`,
			"All three earn the same dividend rate.",
		],
		/** The h3 over the three accounts (CR321-15), as "From 55" and "Voluntary contributions" have. */
		accountsHeading: "The three accounts",
		accounts: [
			{
				name: "Akaun Persaraan",
				text: `For retirement. It can't be taken out before ${akaun55}. Part of it can be invested through EPF's Members Investment Scheme, on EPF's terms.`,
			},
			{
				name: "Akaun Sejahtera",
				text: `For needs before retirement. It can be taken out for set purposes, such as housing, education, health, insurance protection and the hajj, and at ${EPF_AGES.sejahtera}, on EPF's terms.`,
			},
			{
				name: "Akaun Fleksibel",
				text: `For short-term needs. It can be taken out at any time, ${formatRinggit(fleksibelMinimum)} or more, on EPF's terms.`,
			},
		],
		allThree: `In cases EPF sets, such as disability, death or leaving the country, all three can be taken out before ${akaun55}.`,
		moving:
			"Savings can be moved from Akaun Fleksibel to Akaun Sejahtera or Akaun Persaraan, and from Akaun Sejahtera to Akaun Persaraan. A move can't be undone.",
		from55: {
			heading: `From ${akaun55}`,
			text: `At ${akaun55}, the savings in all three accounts move to Akaun 55, which can be taken out from then. Contributions after ${akaun55} go to Akaun Emas, which can be taken out from ${emas}.`,
		},
		voluntary: {
			heading: "Voluntary contributions",
			intro:
				"Besides the contributions from a salary, more can be paid into EPF. EPF names each way:",
			schemes: [
				{
					name: "i⁠-⁠Simpan",
					text: "Money members pay into their own EPF savings, on top of any contributions from a salary.",
				},
				{
					name: "i⁠-⁠Topup",
					text: "Contributions above the rate the law sets, paid with a salary's contributions by the employee, the employer or both.",
				},
				{
					name: "i⁠-⁠Saraan",
					text: "For people who work for themselves, such as gig workers: what they pay in, with an incentive from the Government on top, up to a yearly limit.",
				},
				{
					name: "i⁠-⁠Suri",
					text: "For women registered in eKasih, the national poverty database, such as housewives: what's paid into their EPF, with an incentive from the Government on top, up to a yearly limit.",
				},
			],
			terms: "Who can join each one, and its limits, are on EPF's own pages.",
		},
	};
})();

export function epfText(r: YearRules["epf"], year: number) {
	const last = r.partA[r.partA.length - 1];
	const step = employerStep(r.partA);
	const minimum = epfRowFor(r.partA, r.wageFloor);
	const age = r.ages.partEFromAge;
	return {
		scope: `These are the rates for Malaysian citizens: Part A of the Third Schedule under ${age}, and Part E from ${age}.`,
		table: `Up to ${formatRinggit(r.aboveTable.above)} a month, the Third Schedule gives each share in whole ringgit, in a row for each range of wage.`,
		rates: step
			? `You pay about ${rowPercent(last.employee, last)}% of your wage. Your employer pays about ${step.below}% on a wage up to ${formatRinggit(step.upTo)}, and about ${step.above}% above it.`
			: `You pay about ${rowPercent(last.employee, last)}% of your wage, and your employer about ${rowPercent(last.employer, last)}%.`,
		above: `Above ${formatRinggit(r.aboveTable.above)}, you pay ${percent(r.aboveTable.partA.employee)} and your employer ${percent(r.aboveTable.partA.employer)}, and the total is rounded up to the next ringgit.`,
		floor: `Part-time workers pay EPF too, on what they're paid. For full-time work, EPF is at least the amounts for the minimum wage, ${formatRinggit(r.wageFloor)}: ${formatRinggit(minimum.employee)} from you and ${formatRinggit(minimum.employer)} from your employer a month. For a lower wage, Petawang works EPF out on the wage itself.`,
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
		/**
		 * Under the reliefs (#333, copy §14 `pcb.toTaxRelief`): the reliefs PCB leaves out, and the way
		 * to Tax relief.
		 */
		toTaxRelief: [
			"Other reliefs are claimed when you file, or on Form TP1. See ",
			"Tax relief",
			".",
		] satisfies LinkSentence,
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

/** Each education page's heading, from the page registry (`src/seo/pages.ts`). */
/** Each education page's heading, from the page registry (`src/seo/pages.ts`); /about reads it here. */
export { headline } from "#/seo/pages";
