// Your map's overview (#419, spec #415 "Tiles and default layout", "Empty and partial states",
// "Copy"): the tile titles (CONTEXT.md, PR 412), the "About you" line, the welcome block and the
// tiles' own lines. Figures, signals and the DSR and NDI words are Commitments' and Salary's own
// (their wording modules), so the pages can't disagree. Every string is whole, for translation,
// and checked against docs/brand.md: no advice, no score.

import { formatRinggit, type Sen } from "#/design-system";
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
	}: {
		age: number;
		status: string;
		children: number;
		year: number;
	}) =>
		`About you: age ${age} · ${status} · ${
			children === 0
				? "no children"
				: children === 1
					? "1 child"
					: `${children} children`
		} · ${year} rules`,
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
	/** The strip's text alternative: every part, as the BreakdownBar's legend gives them. */
	strip: (gross: Sen, parts: readonly { label: string; amount: Sen }[]) =>
		`Of ${formatRinggit(gross)} gross: ${parts
			.map(({ label, amount }) => `${label} ${formatRinggit(amount)}`)
			.join(", ")}.`,
} as const;

/**
 * The tiles still to come (#420 to #422) show as prompts: the line says what fills them, and the
 * tile opens that page (story 40).
 */
export const PROMPT = {
	buffer: "Add what you own to see how many months of commitments it covers.",
	retire: "Add your EPF savings on What you own to see this.",
	owe: "Add your loans on Commitments to see this.",
	networth: "Add what you own to see this.",
	tax: "Add your tax reliefs to see this.",
} as const satisfies Partial<Record<TileId, string>>;
