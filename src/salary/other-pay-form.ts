// What the "Add other pay" form holds, checks and saves (#567), with no React: OtherPayFields.tsx
// lays it out and moves focus.

import {
	type AllowanceKind,
	OTHER_PAY_MAX,
	type OtherPay,
	type OtherPayKind,
	type VaryingKind,
} from "#/breakdown";
import type { Sen } from "#/design-system";
import { cleanName } from "#/site/device-list";
import { KIND_MAX } from "./other-pay";

/** The kinds in the picker's order: the allowances with a kind of their own, then any other. */
export const KINDS: readonly OtherPayKind[] = [
	"travel",
	"meal",
	"parking",
	"childcare",
	"allowance",
	"overtime",
	"commission",
];

const VARYING_KINDS: readonly OtherPayKind[] = ["overtime", "commission"];

/** Whether the form asks the two questions: overtime and commission have one treatment for all. */
export const asksQuestions = (kind: OtherPayKind): kind is AllowanceKind =>
	!VARYING_KINDS.includes(kind);

/** The kinds that can still be added. */
export const kindsLeft = (items: readonly OtherPay[]): OtherPayKind[] =>
	KINDS.filter(
		(kind) =>
			items.filter((item) => item.kind === kind).length < KIND_MAX[kind],
	);

/** The answers most payslips give (spec #561), which the person can change. */
const USUAL: Record<AllowanceKind, { epf: boolean; taxed: boolean }> = {
	travel: { epf: false, taxed: true },
	meal: { epf: true, taxed: false },
	parking: { epf: true, taxed: false },
	childcare: { epf: true, taxed: false },
	allowance: { epf: true, taxed: true },
};

/** Everything the form's fields hold; the answers and the name count only for the kinds asked. */
export interface OtherPayTyped {
	amount: Sen | null;
	epf: boolean;
	taxed: boolean;
	name: string;
}

export function openingTyped(kind: OtherPayKind, item?: OtherPay) {
	const usual = asksQuestions(kind)
		? USUAL[kind]
		: { epf: false, taxed: false };
	const typed: OtherPayTyped = { amount: null, name: "", ...usual };
	if (item === undefined) return typed;
	if (!("epf" in item)) return { ...typed, amount: item.amount };
	const { amount, epf, taxed, name = "" } = item;
	return { amount, epf, taxed, name };
}

export type OtherPayProblem = "empty" | "zero" | "tooLarge";

/** Why the amount can't be saved, or null when it can. */
export function otherPayProblem(amount: Sen | null): OtherPayProblem | null {
	if (amount === null) return "empty";
	if (amount <= 0) return "zero";
	return amount > OTHER_PAY_MAX ? "tooLarge" : null;
}

/** The list with this pay saved in it: in place of the one edited, or at its end. */
export function withPay(
	items: readonly OtherPay[],
	kind: OtherPayKind,
	typed: OtherPayTyped,
	editedId?: number,
	/** Ids a new one can't have: removed pay's that Pay changes still names. */
	taken: ReadonlySet<number> = new Set(),
): readonly OtherPay[] {
	if (typed.amount === null) return items;
	const id = editedId ?? freeId(items, taken);
	const pay = payFrom(id, kind, typed.amount, typed);
	return editedId === undefined
		? [...items, pay]
		: items.map((item) => (item.id === editedId ? pay : item));
}

function payFrom(
	id: number,
	kind: OtherPayKind,
	amount: Sen,
	{ epf, taxed, name }: OtherPayTyped,
): OtherPay {
	if (!asksQuestions(kind))
		return { id, kind: kind satisfies VaryingKind, amount };
	const own = kind === "allowance" ? cleanName(name) : "";
	return { id, kind, amount, epf, taxed, ...(own && { name: own }) };
}

/**
 * The lowest id not in use, here or on Pay changes: given again, it would hand a new allowance the
 * removed one's months and employers there (#580). A form open in another tab can still hold an id
 * given again, so it closes when the kind differs (OtherPayFields).
 */
function freeId(
	items: readonly OtherPay[],
	taken: ReadonlySet<number>,
): number {
	let id = 1;
	while (taken.has(id) || items.some((item) => item.id === id)) id += 1;
	return id;
}
