// EPF on What you own (spec #306 stories 25 to 35, #279's resolution, #311): the accounts as the
// KWSP app shows them, three under 55 and two from 55, with one "as at" month; a voluntary amount a
// month and its route; i-Invest units as a line of their own, outside the EPF total. Pure, whole
// sen in and out, no storage and no React: ./epf-store.ts keeps the item, shared with Your map.
//
// Akaun Persaraan (from 55, Akaun 55 and Akaun Emas together) is Your map's "EPF retirement savings
// now" (ADR-0007): one stored value, this item's, read and written by both pages.

import type { Sen } from "#/design-system";

/** EPF's accounts change at 55 (KWSP's account restructuring FAQ): the same age as the breakdown's. */
export const EPF_FROM55_AGE = 55;

/** The accounts under 55, each as i-Akaun shows it (#279, 1). */
export interface EpfUnder55 {
	persaraan: Sen;
	sejahtera: Sen;
	fleksibel: Sen;
}

/** The accounts from 55 (#279, 1 and 3, at any age from 55). */
export interface EpfFrom55 {
	akaun55: Sen;
	emas: Sen;
}

export type EpfAccounts = EpfUnder55 | EpfFrom55;

/** How a voluntary contribution is paid (#279, 4): through the employer's payroll, or by the person. */
export const VOLUNTARY_ROUTES = ["topup", "simpan"] as const;
export type VoluntaryRoute = (typeof VOLUNTARY_ROUTES)[number];

export const isVoluntaryRoute = (value: unknown): value is VoluntaryRoute =>
	(VOLUNTARY_ROUTES as readonly unknown[]).includes(value);

/** The most an EPF account takes: RM 5,000,000.00 (#279, 13; copy §10.3), as Your map's field. */
export const EPF_ACCOUNT_MAX: Sen = 500_000_000;
/**
 * The most Akaun 55 takes: the three accounts' most together, since KWSP moves all three into it at
 * 55 (#279, 12) and the page moves them itself on a saved item (PM311-3). The form checks only a
 * figure the person typed against `EPF_ACCOUNT_MAX`; one the page moved is kept as it is.
 */
export const AKAUN55_MAX: Sen = 3 * EPF_ACCOUNT_MAX;
/** The most a voluntary contribution a month takes: RM 100,000.00 (#279, 13). */
export const VOLUNTARY_MAX: Sen = 10_000_000;
/**
 * EPF's yearly limit on voluntary contributions, RM 100,000.00 from 1 June 2023 (savings-round2-kwsp
 * item 14): a fact shown, never a block (#279, 6). i-Topup doesn't count towards it (owner's hand
 * check, item 7), so the line is for i-Simpan only.
 */
export const VOLUNTARY_YEAR_LIMIT: Sen = 10_000_000;

/** Which accounts an age has. */
export const isFrom55Age = (age: number) => age >= EPF_FROM55_AGE;

export const isFrom55 = (accounts: EpfAccounts): accounts is EpfFrom55 =>
	"akaun55" in accounts;

/** The EPF total: every account, never i-Invest units (#279, 7). */
export const epfTotal = (accounts: EpfAccounts): Sen =>
	isFrom55(accounts)
		? accounts.akaun55 + accounts.emas
		: accounts.persaraan + accounts.sejahtera + accounts.fleksibel;

/**
 * EPF retirement savings now, as Your map projects them (ADR-0007): Akaun Persaraan under 55, Akaun
 * 55 and Akaun Emas together from 55.
 */
export const retirementSavings = (accounts: EpfAccounts): Sen =>
	isFrom55(accounts) ? accounts.akaun55 + accounts.emas : accounts.persaraan;

/**
 * Why the accounts shown aren't the ones typed, if they aren't:
 * - `moved`: saved under 55 and the age is now 55 or more. KWSP moved all three into Akaun 55 at 55
 *   (#279, 12), so they show added into it, with Akaun Emas at 0.00, until the person updates them.
 * - `combined`: Your map's one figure from 55 (Akaun 55 and Akaun Emas together), carried into
 *   Akaun 55 (#279, 2), until the person splits it or saves the form.
 */
export type EpfNote = "moved" | "combined";

/**
 * The accounts as an age shows them, and the note that goes with them. No dividend is guessed: at
 * 55 the three are added as they are. From 55 back under it (an age put right), Akaun 55 and Akaun
 * Emas read as Akaun Persaraan, as Your map read its one figure at any age. With no age known, they
 * show as saved.
 */
export function accountsAt(
	saved: EpfAccounts,
	age: number | null,
	combined = false,
): { accounts: EpfAccounts; note: EpfNote | null } {
	if (age === null || isFrom55Age(age) === isFrom55(saved))
		return {
			accounts: saved,
			note: combined && isFrom55(saved) ? "combined" : null,
		};
	if (isFrom55Age(age))
		return {
			accounts: { akaun55: epfTotal(saved), emas: 0 },
			note: "moved",
		};
	return {
		accounts: { persaraan: epfTotal(saved), sejahtera: 0, fleksibel: 0 },
		note: null,
	};
}

/**
 * EPF's yearly limit on voluntary contributions, for the route they're paid by (#445): i-Topup
 * doesn't count towards it; any other route, or none given (the Simulator's what-if extra has no
 * route of its own), does. A projection counts a year's voluntary amount only up to it; the entry
 * itself is never blocked (#279, 6).
 */
export const voluntaryYearCap = (
	route: VoluntaryRoute | null | undefined,
): Sen | null => (route === "topup" ? null : VOLUNTARY_YEAR_LIMIT);

/** Whether a voluntary amount a month passes EPF's yearly limit, for the route it's paid by. */
export const pastYearLimit = (
	monthly: Sen | null,
	route: VoluntaryRoute | null | undefined,
) => {
	const cap = voluntaryYearCap(route);
	return cap !== null && monthly !== null && monthly * 12 > cap;
};

/**
 * Why a typed amount can't be saved: below 0.00, which the fields keep as typed so the form can say
 * so (#436), or above its most. A year's amount names its own "too large" (`yearAmountProblem`).
 */
export type AmountWrong = "negative" | "too-large";

/** Why an account's figure can't be saved: below 0.00 or above the most (empty reads as 0.00). */
export const accountProblem = (value: Sen | null): AmountWrong | null =>
	value === null
		? null
		: value < 0
			? "negative"
			: value > EPF_ACCOUNT_MAX
				? "too-large"
				: null;

/** Why a voluntary amount a month can't be saved. Empty and 0.00 are none. */
export const monthlyProblem = (value: Sen | null): AmountWrong | null =>
	value === null
		? null
		: value < 0
			? "negative"
			: value > VOLUNTARY_MAX
				? "too-large"
				: null;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Today as an ISO date, "2026-12-13", in the device's time zone. */
export function thisDay(now = new Date()): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Whether a value is a real day, as an ISO date, no later than today. */
export function isPastDay(value: unknown): value is string {
	if (typeof value !== "string" || !DAY.test(value)) return false;
	const [y, m, d] = value.split("-").map(Number);
	// "2026-02-30" rolls over to March: it doesn't format back the same.
	return thisDay(new Date(y, m - 1, d)) === value && value <= thisDay();
}

/**
 * EPF's form from elsewhere: Your map's "Edit on What you own" from 55 (#279, 2). Not `#epf`:
 * that reads as a prefilled link's `epf` key with no value, which Your map clears from the
 * address as a link it can't use before this page arrives (spec #181).
 */
export const EPF_HASH = "#edit-epf";

/**
 * Another entry's form from elsewhere: the Simulator's "Edit on What you own" (#318), `#edit-` and
 * the entry's id. Like `EPF_HASH`, it has no `=`, so no page reads it as a prefilled link.
 */
export const editHash = (id: number) => `#edit-${id}`;

/** The id in an `editHash`, or null for any other hash. */
export function editHashId(hash: string): number | null {
	const match = /^#edit-([1-9]\d{0,8})$/.exec(hash);
	return match ? Number(match[1]) : null;
}
