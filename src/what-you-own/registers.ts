// Where a kind's "What is this?" note says to check a firm (copy §9's "check" lines, #309): the
// register on its public body's own site, at the final address the source check found
// (what-you-own-source-check.md §11 and row 21), never one that redirects. Only the kinds §9 gives
// a check line; the words are the guide's "Where to check" (§16), so the two never differ.

import {
	BNM_DIRECTORIES,
	PPA_PROVIDERS,
	type SavingsSource,
	SC_ALERT_LIST,
	SC_INVESTMENT_CHECKER,
} from "#/guides/savings-sources";
import type { Kind } from "./index";

export const REGISTERS: Partial<Record<Kind, SavingsSource>> = {
	bank: BNM_DIRECTORIES,
	prs: PPA_PROVIDERS,
	unittrust: SC_INVESTMENT_CHECKER,
	shares: SC_INVESTMENT_CHECKER,
	otherinvest: SC_ALERT_LIST,
};
