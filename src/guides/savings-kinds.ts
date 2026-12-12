// "Kinds of savings and investments" (#308): the 14 kinds What you own lists (spec #306), each in
// the access group it's in, with the sources its facts come from and the registers it links. The
// words are in the wording modules (`SAVINGS`); this module holds only what's the same in both
// languages, so a kind can't lose its source in one of them.
//
// Read by the build config through src/seo/pages.ts, so it imports only by relative paths.

import {
	ASNB_ASB,
	ASNB_ASB2,
	ASNB_RULING,
	BNM_CRYPTO,
	BNM_DIRECTORIES,
	BNM_FCI_SURVEY,
	BNM_MHS,
	BNM_MOTOR_VALUE,
	KWSP_ACCOUNTS,
	KWSP_DIVIDEND,
	LHDN_RELIEFS,
	LHDN_RPGT,
	PIDM_DEPOSITS,
	PPA_FAQ,
	PPA_PROVIDERS,
	PPA_STRUCTURE,
	PPA_TAX_RELIEF,
	PTPTN,
	type SavingsSource,
	SC_ABOUT,
	SC_ALERT_LIST,
	SC_DAX_LIST,
	SC_INVESTMENT_CHECKER,
	SC_SHARIAH_LIST,
	TH_ACT,
	TH_ISTITOAH,
	TH_SAVINGS,
} from "./savings-sources";

/**
 * The four access groups (CONTEXT.md, "Access group"), in the page's order, each with its kinds.
 * A kind is in the group its money mostly is: EPF and PRS, which span groups, are under "Locked
 * until 55 or 60", and their "Taking money out" says what each part allows. "Other investment" is
 * with the things, valued at the person's own estimate (a draft, owner to confirm).
 */
export const ACCESS_GROUPS = {
	now: ["bank", "asnb", "th", "unittrust", "shares", "gold"],
	set: ["fd", "sspn"],
	locked: ["epf", "prs"],
	things: ["property", "vehicle", "otherinvest", "other"],
} as const;

export type AccessGroup = keyof typeof ACCESS_GROUPS;
export type SavingsKind = (typeof ACCESS_GROUPS)[AccessGroup][number];

/** The groups, in the page's order. */
export const GROUP_ORDER: readonly AccessGroup[] = [
	"now",
	"set",
	"locked",
	"things",
];

/** Every kind, in the page's order: the 14 of What you own's picker (copy §9). */
export const SAVINGS_KINDS: readonly SavingsKind[] = GROUP_ORDER.flatMap(
	(group) => ACCESS_GROUPS[group],
);

/**
 * What each kind's facts rest on (#301: every fact has a source and a "check again by" date):
 * - `sources`, every source of its rows, so a kind can't be shown without one;
 * - `check`, the register its "Where to check" row links (copy §9's "check" lines);
 * - `shariah`, the page its "Shariah status" row links, where that row has a link;
 * - `record`, the page its "Its own record" row links, where that row has a link.
 * A kind's links are among its sources.
 */
export const KIND_SOURCES: Record<
	SavingsKind,
	{
		sources: readonly SavingsSource[];
		check?: SavingsSource;
		shariah?: SavingsSource;
		record?: SavingsSource;
	}
> = {
	bank: {
		sources: [PIDM_DEPOSITS, BNM_DIRECTORIES, BNM_MHS, LHDN_RELIEFS],
		check: BNM_DIRECTORIES,
	},
	asnb: {
		sources: [
			ASNB_ASB,
			ASNB_ASB2,
			ASNB_RULING,
			SC_ABOUT,
			PIDM_DEPOSITS,
			LHDN_RELIEFS,
		],
		shariah: ASNB_RULING,
	},
	th: { sources: [TH_SAVINGS, TH_ISTITOAH, TH_ACT, LHDN_RELIEFS] },
	unittrust: {
		sources: [
			SC_ABOUT,
			PIDM_DEPOSITS,
			SC_INVESTMENT_CHECKER,
			SC_SHARIAH_LIST,
			LHDN_RELIEFS,
		],
		check: SC_INVESTMENT_CHECKER,
		shariah: SC_SHARIAH_LIST,
	},
	shares: {
		sources: [
			SC_ABOUT,
			PIDM_DEPOSITS,
			SC_INVESTMENT_CHECKER,
			SC_SHARIAH_LIST,
			LHDN_RELIEFS,
		],
		check: SC_INVESTMENT_CHECKER,
		shariah: SC_SHARIAH_LIST,
	},
	gold: { sources: [PIDM_DEPOSITS, LHDN_RELIEFS] },
	fd: {
		sources: [PIDM_DEPOSITS, BNM_DIRECTORIES, BNM_MHS, LHDN_RELIEFS],
		check: BNM_DIRECTORIES,
	},
	sspn: { sources: [PTPTN, LHDN_RELIEFS] },
	epf: { sources: [KWSP_ACCOUNTS, KWSP_DIVIDEND, LHDN_RELIEFS] },
	prs: {
		sources: [PPA_STRUCTURE, PPA_FAQ, SC_ABOUT, PPA_TAX_RELIEF, PPA_PROVIDERS],
		check: PPA_PROVIDERS,
	},
	property: { sources: [LHDN_RELIEFS, LHDN_RPGT] },
	vehicle: { sources: [BNM_MOTOR_VALUE, LHDN_RELIEFS] },
	otherinvest: {
		sources: [SC_DAX_LIST, BNM_CRYPTO, SC_ALERT_LIST, LHDN_RELIEFS],
		check: SC_ALERT_LIST,
		record: SC_DAX_LIST,
	},
	other: { sources: [LHDN_RELIEFS] },
};

/**
 * The guide's sources, in the order the page first cites them: BNM's survey (the national figure
 * under "Available now"), then each kind's, once each. Its "Sources" section and its `Article`'s
 * citations both come from this list (`GUIDE_SOURCES`).
 */
export const SAVINGS_GUIDE_SOURCES: readonly SavingsSource[] = [
	...new Set([
		BNM_FCI_SURVEY,
		...SAVINGS_KINDS.flatMap((kind) => KIND_SOURCES[kind].sources),
	]),
];
