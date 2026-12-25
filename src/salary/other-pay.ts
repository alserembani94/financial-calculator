// Allowances, overtime and commission as the saved Salary record keeps them (#563). Storage can
// hold anything, so each item is checked on its own: a broken one costs that item, not the rest.

import {
	OTHER_ALLOWANCES_MAX,
	OTHER_PAY_MAX,
	type OtherPay,
	type OtherPayKind,
} from "#/breakdown";
import { cleanName, isId, isWhole } from "#/site/device-list";
import { isRecord } from "#/site/device-storage";

/** How many of each kind there can be. */
export const KIND_MAX: Readonly<Record<OtherPayKind, number>> = {
	travel: 1,
	meal: 1,
	parking: 1,
	childcare: 1,
	allowance: OTHER_ALLOWANCES_MAX,
	overtime: 1,
	commission: 1,
};

const isKind = (value: unknown): value is OtherPayKind =>
	typeof value === "string" && Object.hasOwn(KIND_MAX, value);

function itemFrom(value: unknown): OtherPay | null {
	if (!isRecord(value)) return null;
	const { id, kind, amount, epf, taxed, name } = value;
	if (
		!isId(id) ||
		!isKind(kind) ||
		!isWhole(amount) ||
		amount <= 0 ||
		amount > OTHER_PAY_MAX
	)
		return null;
	if (kind === "overtime" || kind === "commission") return { id, kind, amount };
	// Without both answers there's no telling what's deducted from it, so it isn't guessed.
	if (typeof epf !== "boolean" || typeof taxed !== "boolean") return null;
	const item = { id, kind, amount, epf, taxed };
	const own =
		kind === "allowance" && typeof name === "string" ? cleanName(name) : "";
	return own ? { ...item, name: own } : item;
}

/** The saved items that can be read, in their order: the first of each kind, up to its most. */
export function otherPayFrom(value: unknown): OtherPay[] {
	if (!Array.isArray(value)) return [];
	const items: OtherPay[] = [];
	for (const entry of value) {
		const item = itemFrom(entry);
		if (
			item &&
			items.every(({ id }) => id !== item.id) &&
			items.filter(({ kind }) => kind === item.kind).length <
				KIND_MAX[item.kind]
		)
			items.push(item);
	}
	return items;
}
