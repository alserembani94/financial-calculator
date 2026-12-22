// What EPF's form on What you own holds, checks and saves (#498), with no React: ./EpfForm.tsx lays
// it out and moves focus.

import { AGE_MAX, AGE_MIN } from "#/breakdown/details";
import type { Sen } from "#/design-system";
import type { Savings } from "#/projection";
import {
	type AmountWrong,
	accountProblem,
	accountsAt,
	type EpfAccounts,
	type EpfFrom55,
	type EpfUnder55,
	isFrom55,
	isFrom55Age,
	monthlyProblem,
	thisDay,
	type VoluntaryRoute,
} from "./epf";
import {
	asAtProblem,
	type EpfItem,
	ownRateProblem,
	type ValueProblem,
	valueProblem,
	type YearAmount,
	yearAmountProblem,
} from "./index";
import {
	earlierYears,
	type MonthTyped,
	monthText,
	monthTyped,
	thisYears,
	yearOf,
} from "./own-form";

export type AccountField = keyof EpfUnder55 | keyof EpfFrom55;
const UNDER55_FIELDS = [
	"persaraan",
	"sejahtera",
	"fleksibel",
] as const satisfies readonly AccountField[];
const FROM55_FIELDS = [
	"akaun55",
	"emas",
] as const satisfies readonly AccountField[];

/** Every account a form can show, three under 55 and two from 55; null for an empty field. */
type AccountsTyped = Record<AccountField, Sen | null>;

/** Everything the form's fields hold. */
export interface EpfTyped {
	/** The age asked here, when none is saved with Salary's details. */
	age: number | null;
	/** Both sets, so the fields keep what's typed when the age crosses 55. */
	accounts: AccountsTyped;
	asAt: MonthTyped;
	/** A voluntary amount a month, and how it's paid. */
	monthly: Sen | null;
	route: VoluntaryRoute | null;
	/** i-Invest units' value, with their own month. */
	invest: Sen | null;
	investAsAt: MonthTyped;
	/** Voluntary contributions paid in this year (#315). */
	paid: Sen | null;
	/** The person's own rate, in place of EPF's dividend record (#316). */
	ownRate: number | null;
	/** The dividend record (#90), saved with Salary's details. */
	dividends: Savings;
}

/** What the form is for: settled as it opens, and the same until it closes. */
export interface EpfFormFor {
	item: EpfItem | undefined;
	/** The age saved with Salary's details, if any: then the form doesn't ask. */
	savedAge: number | null;
	/** The month the form opened in. */
	now: string;
	/** The accounts as the form opened with them. */
	opened: AccountsTyped;
	/** An earlier year's amount paid in: kept, with its year, until this year's is typed (#315). */
	paidBefore: YearAmount | undefined;
}

export const epfFormFor = (
	item: EpfItem | undefined,
	savedAge: number | null,
	now: string,
): EpfFormFor => ({
	item,
	savedAge,
	now,
	opened: openingAccounts(item),
	paidBefore: earlierYears(item?.paidThisYear, now),
});

/**
 * Both sets of accounts as the item shows them. A new item's are empty, not 0.00 (#436), and so is a
 * saved one's 0.00: empty reads as 0.00 and saves as 0, and a click there can't land after the sen.
 */
function openingAccounts(item: EpfItem | undefined): AccountsTyped {
	const saved: Partial<Record<AccountField, Sen>> = item
		? {
				...accountsAt(item.epf, 0).accounts,
				...accountsAt(item.epf, AGE_MAX).accounts,
			}
		: {};
	return {
		persaraan: saved.persaraan || null,
		sejahtera: saved.sejahtera || null,
		fleksibel: saved.fleksibel || null,
		akaun55: saved.akaun55 || null,
		emas: saved.emas || null,
	};
}

/** What the fields hold as the form opens: the item's, or the defaults before it's entered. */
export const openingEpf = (
	{ item, opened, now }: EpfFormFor,
	savings: Savings,
): EpfTyped => ({
	age: item?.age ?? null,
	accounts: opened,
	asAt: monthTyped(item?.asAt ?? now),
	monthly: item?.monthly ?? null,
	route: item?.route ?? null,
	invest: item?.invest?.value ?? null,
	investAsAt: monthTyped(item?.invest?.asAt ?? now),
	paid: thisYears(item?.paidThisYear, now),
	ownRate: item?.ownRate ?? null,
	dividends: savings,
});

/** The age, saved or typed, once it's one the form can use. */
export function knownAge(
	{ savedAge }: EpfFormFor,
	typed: EpfTyped,
): number | null {
	const age = savedAge ?? typed.age;
	return ageProblem(age) === null ? age : null;
}

/** Whether two accounts show, or three. With no age known, they follow what's saved. */
export function showsFrom55(form: EpfFormFor, typed: EpfTyped): boolean {
	const age = knownAge(form, typed);
	if (age !== null) return isFrom55Age(age);
	return form.item !== undefined && isFrom55(form.item.epf);
}

/** The accounts shown, in the KWSP app's order. */
export const accountFields = (from55: boolean): readonly AccountField[] =>
	from55 ? FROM55_FIELDS : UNDER55_FIELDS;

/**
 * The total as typed, leaving out an account below 0.00: it can't be saved, and its error shows
 * (#436).
 */
export const accountsTotal = (form: EpfFormFor, typed: EpfTyped): Sen =>
	accountFields(showsFrom55(form, typed)).reduce(
		(sum, field) => sum + Math.max(0, typed.accounts[field] ?? 0),
		0,
	);

/** Whether an amount a month is given, so how it's paid is asked. */
export const isPaying = ({ monthly }: EpfTyped) =>
	monthly !== null && monthly > 0;

/** Whether i-Invest units are given, so their month is asked. */
export const isInvesting = ({ invest }: EpfTyped) =>
	invest !== null && invest > 0;

/** The fields a save can stop at, in the form's order: the first that's wrong takes focus. */
const FIELD_ORDER = [
	"age",
	...UNDER55_FIELDS,
	...FROM55_FIELDS,
	"monthly",
	"route",
	"invest",
	"investAsAt",
	"asAt",
	"paid",
	"ownRate",
] as const;
export type EpfField = (typeof FIELD_ORDER)[number];

/** What's wrong with each field, null for nothing. A field that doesn't show is never wrong. */
export interface EpfProblems extends Record<AccountField, AmountWrong | null> {
	age: ReturnType<typeof ageProblem>;
	monthly: ReturnType<typeof monthlyProblem>;
	route: "route" | null;
	invest: ValueProblem | null;
	investAsAt: "future" | null;
	asAt: "future" | null;
	paid: ReturnType<typeof yearAmountProblem>;
	ownRate: "rate" | null;
}

/** `thisMonth` is the month as it's checked, which may have turned since the form opened. */
export function epfProblems(
	form: EpfFormFor,
	typed: EpfTyped,
	thisMonth: string,
): EpfProblems {
	const shown = accountFields(showsFrom55(form, typed));
	// Only a figure typed is held to the most an account takes: Akaun 55 as the page moved the
	// three accounts into it at 55 can pass it, and is kept as it is (`AKAUN55_MAX`). One below 0.00
	// is always typed: nothing saved is.
	const account = (field: AccountField) =>
		!shown.includes(field) || typed.accounts[field] === form.opened[field]
			? null
			: accountProblem(typed.accounts[field]);
	return {
		age: form.savedAge === null ? ageProblem(typed.age) : null,
		persaraan: account("persaraan"),
		sejahtera: account("sejahtera"),
		fleksibel: account("fleksibel"),
		akaun55: account("akaun55"),
		emas: account("emas"),
		monthly: monthlyProblem(typed.monthly),
		route: isPaying(typed) && typed.route === null ? "route" : null,
		invest: investProblem(typed),
		investAsAt: isInvesting(typed)
			? asAtProblem(monthText(typed.investAsAt), thisMonth)
			: null,
		asAt: asAtProblem(monthText(typed.asAt), thisMonth),
		paid: yearAmountProblem(typed.paid),
		ownRate: ownRateProblem("epf", typed.ownRate),
	};
}

/** The first field that's wrong, in the form's order; undefined when it can be saved. */
export const firstWrong = (problems: EpfProblems): EpfField | undefined =>
	FIELD_ORDER.find((field) => problems[field] !== null);

/** Why an age typed in EPF's form can't be used: Salary's checks (story 27). */
function ageProblem(
	age: number | null,
): "ageRequired" | "ageNotWhole" | "ageRange" | null {
	if (age === null || Number.isNaN(age)) return "ageRequired";
	// The field keeps "27.5" as typed (#436), as Salary's does.
	if (!Number.isInteger(age)) return "ageNotWhole";
	if (age < AGE_MIN || age > AGE_MAX) return "ageRange";
	return null;
}

/** Below 0.00 isn't left out as none: the field keeps the minus sign, so it's said (#436). */
function investProblem({ invest }: EpfTyped): ValueProblem | null {
	if (invest === null || invest === 0) return null;
	return invest < 0 ? "negative" : valueProblem(invest);
}

/** The item the form saves, but for its id, once nothing's wrong with it. */
export function epfEntry(
	form: EpfFormFor,
	typed: EpfTyped,
): Omit<EpfItem, "id"> {
	const { item, savedAge, now, paidBefore } = form;
	const { monthly, route, invest, ownRate } = typed;
	const epf = accountsTyped(form, typed);
	// The day the accounts were entered moves only when they change (Your map's "Entered").
	const kept =
		item &&
		sameAccounts(accountsAt(item.epf, knownAge(form, typed)).accounts, epf);
	const paid =
		typed.paid === null
			? paidBefore
			: { year: yearOf(now), amount: typed.paid };
	return {
		kind: "epf",
		name: "",
		asAt: monthText(typed.asAt),
		epf,
		enteredOn: kept ? item.enteredOn : thisDay(),
		...(monthly !== null &&
			monthly > 0 &&
			route !== null && { monthly, route }),
		...(invest !== null &&
			invest > 0 && {
				invest: { value: invest, asAt: monthText(typed.investAsAt) },
			}),
		...(savedAge === null && typed.age !== null && { age: typed.age }),
		...(paid && { paidThisYear: paid }),
		...(ownRate !== null && { ownRate }),
	};
}

/** The accounts shown, an empty one as 0.00. */
function accountsTyped(form: EpfFormFor, typed: EpfTyped): EpfAccounts {
	const { persaraan, sejahtera, fleksibel, akaun55, emas } = typed.accounts;
	return showsFrom55(form, typed)
		? { akaun55: akaun55 ?? 0, emas: emas ?? 0 }
		: {
				persaraan: persaraan ?? 0,
				sejahtera: sejahtera ?? 0,
				fleksibel: fleksibel ?? 0,
			};
}

/** Two account sets alike, account by account. */
const sameAccounts = (a: EpfAccounts, b: EpfAccounts) =>
	JSON.stringify(a) === JSON.stringify(b);
