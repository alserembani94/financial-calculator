// Tests only: the people, payments and donations that the calculate tests share.

import type { Details } from "#/breakdown";
import type { SalaryOptions } from "../calculate";
import type { PaidEntry } from "../storage";

export const OPTIONS: SalaryOptions = { skbbk: true };

export const single = (salary: number, age = 30): Details => ({
	salary,
	otherPay: [],
	age,
	status: "single",
	children: 0,
});

export const paid = (
	relief: PaidEntry["relief"],
	amount: number,
	id = 1,
	name = "",
): PaidEntry => ({ id, relief, amount, name });

/** A limit row's parts that only #328's reliefs set: no kinds, not a yes, nothing shared. */
export const PLAIN = {
	fixed: false,
	fromSalaryOf: null,
	notApplied: false,
	subLimits: [],
} as const;

export const donation = (
	amount: number,
	choice: "approvedBody" | "government",
	id = 1,
): PaidEntry => ({
	id,
	relief: "donations",
	amount,
	name: "",
	donation: choice,
});
