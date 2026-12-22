// What a relief's form holds, checks and saves (#498), with no React: ./ReliefForm.tsx lays it out
// and moves focus.

import { type AmountProblem, amountProblem } from "#/commitments";
import type { Sen } from "#/design-system";
import { cleanName } from "#/site/device-list";
import type { Relief } from "./reliefs";
import type { PaidEntry } from "./storage";
import type { DonationChoiceId, KindId } from "./wording";

/** What the form hands back on Save: a donation's choice (#329), or a relief's kind (#328), too. */
export type ReliefEntry = Pick<
	PaidEntry,
	"amount" | "name" | "donation" | "kind"
>;

/** Everything the form's fields hold. */
export interface ReliefTyped {
	amount: Sen | null;
	name: string;
	/** A donation's choice (#329): asked first, and needed before Save. */
	donation: DonationChoiceId | null;
	/** A relief's kind (#328): asked first, and needed before Save. */
	kind: KindId | null;
}

/**
 * What the fields hold as the form opens: the entry's, or empty while adding. A kind the relief no
 * longer has is asked again.
 */
export const openingRelief = (
	relief: Relief,
	entry: PaidEntry | undefined,
): ReliefTyped => ({
	amount: entry?.amount ?? null,
	name: entry?.name ?? "",
	donation: entry?.donation ?? null,
	kind: relief.kinds.find(({ id }) => id === entry?.kind)?.id ?? null,
});

/** What the form asks first: a donation's choice, a relief's kind, or neither. */
export const asksFirst = (relief: Relief): "donation" | "kind" | null =>
	relief.input === "donation"
		? "donation"
		: relief.kinds.length > 0
			? "kind"
			: null;

/** What's wrong with each field, null for nothing. A field the relief doesn't show is never wrong. */
export interface ReliefProblems {
	donation: "missing" | null;
	kind: "missing" | null;
	amount: AmountProblem | null;
}

export function reliefProblems(
	relief: Relief,
	typed: ReliefTyped,
): ReliefProblems {
	const first = asksFirst(relief);
	return {
		donation:
			first === "donation" && typed.donation === null ? "missing" : null,
		kind: first === "kind" && typed.kind === null ? "missing" : null,
		// A yes has no amount to type: it counts the year's fixed one (#328).
		amount: relief.input === "yesNo" ? null : amountProblem(typed.amount),
	};
}

/** The first field that's wrong, in the form's order; undefined when it can be saved. */
export const firstWrong = (
	problems: ReliefProblems,
): keyof ReliefProblems | undefined =>
	(["donation", "kind", "amount"] as const).find(
		(field) => problems[field] !== null,
	);

/** The entry the form saves; a yes is the year's fixed amount, with no name (#328). */
export function reliefEntry(
	relief: Relief,
	typed: ReliefTyped,
): ReliefEntry | null {
	if (relief.input === "yesNo")
		return relief.cap === null ? null : { amount: relief.cap, name: "" };
	const { amount, donation, kind } = typed;
	if (amount === null) return null;
	const first = asksFirst(relief);
	return {
		amount,
		name: cleanName(typed.name),
		...(first === "donation" && donation !== null && { donation }),
		...(first === "kind" && kind !== null && { kind }),
	};
}

/** What Salary already counts for the year; each null without a saved salary. */
export interface FromSalary {
	epf: Sen | null;
	/** The spouse relief: 0 where the status has none. */
	spouse: Sen | null;
	/** The salary for the year. */
	salaryYear: Sen | null;
}

/**
 * What Salary's spouse relief means for a relief (s.47(3), s.47(1)(b)): alimony shares its limit,
 * and a disabled spouse's counts only with it (#328). Without a salary, nothing to say.
 */
export function spouseNote(
	relief: Relief,
	spouse: Sen | null,
): "shares-limit" | "not-applied" | null {
	if (spouse === null) return null;
	if (relief.id === "alimony")
		return spouse > 0 && relief.cap !== null ? "shares-limit" : null;
	return relief.id === "disabledSpouse" && spouse === 0 ? "not-applied" : null;
}

/** The most a donation to an approved body counts (#329): its share of the salary for the year. */
export const donationLimit = (salaryYear: Sen, shareBp: number): Sen =>
	Math.floor((salaryYear * shareBp) / 10_000);
