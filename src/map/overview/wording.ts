// Your map's overview (#419, spec #415 "Tiles and default layout", "Empty and partial states",
// "Copy"): the tile titles (CONTEXT.md, PR 412), the "About you" line, the welcome block and the
// tiles' own lines. Figures, signals and the DSR and NDI words are Commitments' and Salary's own
// (their wording modules), so the pages can't disagree. Every string is whole, for translation,
// and checked against docs/brand.md: no advice, no score.

import { formatBasisPoints, formatRinggit, type Sen } from "#/design-system";
import type { Savings } from "#/projection";
import { formatDate } from "#/site/language";
import { CONTROLS } from "#/site/wording";
import { formatTenths } from "#/what-you-own/measures";
import type { TileId } from "./layout";

/** Each tile's title, from the glossary. */
export const TITLE: Record<TileId, string> = {
	left: "Left after commitments",
	takehome: "Take-home",
	buffer: "Safety buffer",
	retire: "EPF retirement savings",
	owe: "What you owe",
	networth: "Net worth",
	tax: "Tax relief this year",
};

/** The grid's name for screen readers. */
export const OVERVIEW = "Overview";

/**
 * "About you" at the top (spec #415, story 4): the age, family status and the year of the rules
 * the figures use. `status` is Salary's own label for it.
 */
export const ABOUT = {
	line: ({
		age,
		status,
		children,
		year,
		linkYear,
	}: {
		age: number;
		status: string;
		children: number;
		year: number;
		/** A link's year, unsaved, that the EPF and tax tiles use while Take-home uses `year` (PM423-2). */
		linkYear?: number;
	}) =>
		`About you: age ${age} · ${status} · ${
			children === 0
				? "no children"
				: children === 1
					? "1 child"
					: `${children} children`
		} · ${year} rules${
			linkYear === undefined || linkYear === year
				? ""
				: ` (${linkYear} rules for ${TITLE.retire} and ${TITLE.tax})`
		}`,
} as const;

/** With nothing saved at all (story 39): one block in place of the grid. */
export const WELCOME = {
	title: "Nothing on your map yet",
	body: "Your map brings together what you add on each page. Start with Salary.",
	list: "What will appear here",
	link: "Add your salary",
} as const;

/** A figure's unit. */
export const A_MONTH = "a month";

/**
 * "See …" at a tile's foot, the page it opens. A prompt's names the page that fills it.
 */
export const SEE = {
	commitments: "See Commitments",
	salary: "See Salary",
	whatYouOwn: "See What you own",
	taxRelief: "See Tax relief",
	simulator: "See the Simulator",
} as const;

/** Left after commitments (stories 8 to 15, 41, 42). */
export const LEFT = {
	/**
	 * With no take-home to work from: no salary, or a salary with no age (a link's can carry one
	 * without the other), and Salary needs both (CR419-10).
	 */
	noSalary: "Add your salary and age to see what's left after commitments.",
	/** With a salary and no commitments saved (story 41): take-home is the figure. */
	beforeCommitments: "Take-home, before commitments",
	addCommitments: "Add commitments to see what's left.",
	/** The split bar's two names. */
	split: { commitments: "Commitments", left: "Left" },
	/** The tile names its sources (story 15); the dates are on Commitments. */
	sources: "Sources: BNM, PIDM",
	/** The NDI line (story 13): BNM's measure, loans and credit only. */
	ndi: (sen: Sen) =>
		`BNM's net disposable income (NDI), loans and credit only: ${formatRinggit(sen)} a month`,
} as const;

/** Take-home (stories 20 to 22). */
export const TAKE_HOME = {
	/** As LEFT.noSalary: Salary needs the salary and the age. */
	noSalary: "Add your salary and age to see your take-home.",
	/** Under the figure. */
	from: (gross: Sen) => `From ${formatRinggit(gross)} gross`,
	/** The two below, with other pay in it (#566): Salary's "Total pay". */
	fromTotal: (pay: Sen) => `From ${formatRinggit(pay)} total pay`,
	/** The strip's text alternative: every part, as the BreakdownBar's legend gives them. */
	strip: (
		pay: Sen,
		parts: readonly { label: string; amount: Sen }[],
		otherPay = false,
	) =>
		`Of ${formatRinggit(pay)} ${otherPay ? "total pay" : "gross"}: ${parts
			.map(({ label, amount }) => `${label} ${formatRinggit(amount)}`)
			.join(", ")}.`,
} as const;

/**
 * Safety buffer (#420, stories 23 to 27; decision #403): What you own's "available now" over
 * commitments a month, in months to one decimal. Months only: no bands, no target, no AKPK line.
 * The working is What you own's own sentence (`MEASURES.monthsWorking`).
 */
export const BUFFER = {
	/** The figure's unit: "2.5 months", always plural, as What you own says it ("1.0 months"). */
	unit: "months",
	/** Under the figure (#403, 2; #405, 3). */
	covers: (tenths: number) =>
		`Covers about ${formatTenths(tenths)} months of your commitments`,
	/** The month cells' text alternative: the months, and the cells' scale of 12. */
	cells: (tenths: number) =>
		tenths > 120
			? `${formatTenths(tenths)} months: more than all 12 month cells`
			: `${formatTenths(tenths)} of 12 month cells filled`,
	/** Under the last cell. */
	cellsEnd: "12 months",
	/** No Commitments saved (story 26's divisor): the prompt, leading to Commitments. */
	addCommitments:
		"Add commitments to see how many months what's available now covers.",
	/** Commitments saved with no lines counting this month (story 26): no figure, never infinity. */
	noCommitments: "No commitments to cover this month.",
	/** In place of `covers` with nothing available now (RM 0.00): 0.0 months, said plainly (PM420-6). */
	nothingNow: "Nothing available now covers your commitments.",
} as const;

/** What you owe (#420, story 33): Commitments' amounts still owed, from What you own's measures. */
export const OWE = {
	/** Under the figure: the loans and cards whose amount owed is counted. */
	from: (count: number) =>
		count === 1
			? "On 1 loan or card on Commitments"
			: `On ${count} loans and cards on Commitments`,
	/** Commitments saved with no loan or card owing. */
	none: "No loans or cards owing on Commitments.",
	/** The kinds list's name. */
	kinds: "What you owe by kind",
} as const;

/** Net worth (#420, stories 34 and 35): What you own's figure, which has no benchmark. */
export const NET_WORTH = {
	/** As What you own's net worth card says it. */
	withoutEpf: (amount: Sen) => `Without EPF: ${formatRinggit(amount)}`,
	/** Story 35: no benchmark, so no signal. */
	noBenchmark: "Net worth has no published benchmark, so it has no signal.",
	/** The two bars' names. */
	bar: { own: "What you own", owe: "What you owe" },
} as const;

/** Whole ringgit, as "RM 287,000": projected amounts, already rounded, and Basic Savings. */
const wholeRinggit = (sen: Sen) => formatRinggit(sen, { whole: true });

/** A rate in basis points to two decimals ("5.20%"), and to one ("1.8%"), as Your map's working said them. */
const twoDecimals = formatBasisPoints;
const oneDecimal = (bp: number) => `${(Math.round(bp / 10) / 10).toFixed(1)}%`;

/** What the EPF tile's figure rests on (CR421-2, PM421-1): Your map's old working, in one line. */
export interface RetireAssumptions {
	/** The pay shown that EPF counts (Salary's, or a link's), a month. */
	pay: Sen;
	/** That's more than the salary: allowances or commission are in it (#566). */
	otherPay: boolean;
	/** The minimum wage, when EPF is worked out on it because that pay is lower; null when not. */
	wageFloor: Sen | null;
	/** EPF's contribution rules year used for every year. */
	rulesYear: number;
	/** The low and high scenarios' dividends, in basis points. */
	rates: { low: number; high: number };
	/** EPF's dividend record used: conventional or Syariah savings (PM421-4). */
	savings: Savings;
	/** The years that record's scenarios come from. */
	dividendYears: { from: number; to: number };
	/** Inflation in basis points, and the years of DOSM's index it averages. */
	inflation: number;
	priceYears: { from: number; to: number };
}

/**
 * EPF retirement savings (#421, stories 28 to 32; owner, Q18): Your map's own projection, Akaun
 * Persaraan (Akaun 55 and Akaun Emas from 55) at 60 on EPF's own assumptions, as the Simulator's
 * line under EPF's benchmarks gives it: the low to the high scenario, the figure (Q-B, PM421-2).
 * The signal, Basic Savings line and estimate line are Your map's (../wording.ts). No by-age line
 * (#404), no "on track".
 */
export const RETIRE = {
	/** After the figure: the range's amounts are at 60. */
	unit: "at 60",
	/** Between the figure's two amounts: "RM 691,000 to RM 952,000". */
	to: "to",
	/** Under the figure: which accounts, which dividends (the record named, PM421-4), in what money. */
	about: (from55: boolean, savings: Savings) =>
		`${from55 ? "Akaun 55 and Akaun Emas" : "Akaun Persaraan"} only, from EPF's lowest to highest dividend for ${savings === "syariah" ? "Syariah" : "conventional"} savings, in today's ringgit.`,
	/**
	 * Basic Savings' source, credited and dated, as text: a tile holds no second link. "Source" and
	 * "Checked" are the site's own, as SourceNote shows them. The assumptions' sources too.
	 */
	source: (publisher: string, title: string, checkedOn: string) =>
		`${CONTROLS.source}: ${publisher}, ${title}. ${CONTROLS.checked} ${formatDate(checkedOn, "en")}.`,
	/**
	 * What the figure rests on (CR421-2, PM421-1), from Your map's old working (W6): the salary and
	 * its raise, EPF's contribution rates and share, the dividend record and its years, and DOSM's
	 * inflation. So the estimate line after it ("the assumptions shown") is true.
	 */
	assumptions: ({
		pay,
		otherPay,
		wageFloor,
		rulesYear,
		rates,
		savings,
		dividendYears,
		inflation,
		priceYears,
	}: RetireAssumptions) =>
		`Assumes ${otherPay ? `the ${formatRinggit(pay)} a month of your pay that EPF counts` : `your salary of ${formatRinggit(pay)} a month`} rises only with prices; EPF's ${rulesYear} contribution rates${wageFloor === null ? "" : ` on the ${formatRinggit(wageFloor)} minimum wage`}, 75% to Akaun Persaraan until 55, then all to Akaun Emas; dividends of ${twoDecimals(rates.low)} to ${twoDecimals(rates.high)}, EPF's lowest and highest for ${savings === "syariah" ? "Syariah" : "conventional"} savings, ${dividendYears.from} to ${dividendYears.to}; prices rising ${oneDecimal(inflation)} a year, DOSM's average, ${priceYears.from} to ${priceYears.to}.`,
	/** The curve's text alternative: from now to 60 at the median, against Basic Savings, dashed. */
	curve: (age: number, now: Sen, at60: Sen, basic: Sen) =>
		`Your EPF retirement savings from ${wholeRinggit(now)} now, at ${age}, to about ${wholeRinggit(at60)} at 60 at the median dividend. The dashed line is EPF's Basic Savings at 60, ${wholeRinggit(basic)}.`,
	/**
	 * What you own's EPF figure differs from this one (owner, Q18). It names no single cause
	 * (CR421-1, Q-F): every account, the retirement age, the person's own rate, a voluntary amount
	 * or a link's details can each make the difference.
	 */
	allAccounts:
		"What you own shows a different EPF figure: it counts every EPF account and uses the retirement age and entries there.",
	/**
	 * EPF's other accounts, but Akaun Persaraan at 0.00 (CR423-5): the projection counts only Akaun
	 * Persaraan, so it would start from RM 0.
	 */
	noPersaraan: "Add your Akaun Persaraan balance on What you own to see this.",
	/** No salary saved: the projection needs one for the contributions. */
	noSalary:
		"Add your salary to see where your EPF retirement savings could be at 60.",
} as const;

/**
 * Tax relief this year (#422, stories 36 to 38; decision #401): the Tax relief page's own figures
 * for the year it opens on (`yearFigures`), the possible refund and the reliefs counted, and how many
 * of the limits in its Limits used still have room. Never a relief's name, a product, a scheme or an
 * amount left to spend: the names and limits stay on Tax relief.
 */
export const TAX = {
	/**
	 * Under the refund: what it is, for which year, that it's an estimate (brand.md, Precise), and
	 * what from: what's saved, or a prefilled link's salary while it shows (PM422-3, as the page's
	 * "from the salary in the link").
	 */
	refund: (year: number, fromLink: boolean) =>
		`Possible refund when you file for ${year}. An estimate from ${fromLink ? "the salary in the link" : "what's saved"}.`,
	/** All the reliefs counted for the year: Salary's and what's added (the page's "Less tax reliefs"). */
	reliefs: (sen: Sen) => `Tax reliefs counted: ${formatRinggit(sen)}`,
	/**
	 * Of the limits in Limits used, how many are still below them ("Limit reached" on the page). A
	 * yes-or-no relief's fixed amount isn't a limit, voluntary EPF reaching into life insurance's
	 * limit uses both, and donations to approved bodies have one once there's a salary (PM422-1,
	 * PM422-6, RE422-1). `of` is 1 or more.
	 */
	room: (room: number, of: number) =>
		of === 1
			? room === 1
				? "The 1 limit you're using still has room."
				: "The 1 limit you're using is reached."
			: room === 0
				? `All ${of} limits you're using are reached.`
				: room === of
					? `All ${of} limits you're using still have room.`
					: `${room} of the ${of} limits you're using still ${room === 1 ? "has" : "have"} room.`,
	/** The marks' text alternative: a dot a limit used, filled once reached. */
	marks: (room: number, of: number) =>
		`${of === 1 ? "1 limit" : `${of} limits`} used: ${room} with room, ${of - room} reached.`,
	/** Nothing added for the year on Tax relief, no relief or donation (decision #406, 3; PM422-5). */
	nothingAdded: (year: number) =>
		`No reliefs added on Tax relief for ${year} yet.`,
	/** No salary saved and nothing added: the prompt, leading to Salary. */
	noSalary: "Add your salary and age to see your possible tax refund.",
	/**
	 * No salary saved, with something added: a note on what the refund needs, since the tile opens
	 * Tax relief, not Salary (CR422-4).
	 */
	needsSalary: "The possible refund needs your salary and age, on Salary.",
} as const;

/**
 * The tiles with nothing to show yet are prompts: the line says what fills them, and the tile opens
 * that page (story 40). Tax relief's are its own (TAX).
 */
export const PROMPT = {
	retire: "Add your EPF savings on What you own to see this.",
	owe: "Add your loans on Commitments to see this.",
	networth: "Add what you own to see this.",
} as const satisfies Partial<Record<TileId, string>>;
