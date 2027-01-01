// What you own's figures (#420, CR420-2): what's owned and owed, net worth, and the measures, from
// one list, age, take-home, commitments and month. What you own's page and Your map's tiles both
// call this, so the two pages work their figures out the same way and can't drift apart.

import type { Line, SalaryPaid } from "#/commitments";
import { commitmentsAgainst, type TakeHome } from "#/commitments/take-home";
import { type WhatYouOwn, whatYouOwn } from "./calculate";
import type { Item } from "./index";
import { type Measures, measures } from "./measures";

export interface OwnFigures {
	/** What's owned and owed, by group, and net worth (`whatYouOwn`). */
	result: WhatYouOwn;
	/** Months of commitments covered, the ratios and the waterfall (`measures`). */
	measured: Measures;
}

/**
 * What you own's figures for a list: `whatYouOwn` over it, and its measures against commitments a
 * month as Commitments' hero counts them (Salary's zakat line in, lines ended by `month` out).
 */
export function ownFigures(
	items: readonly Item[],
	{
		age,
		lines,
		takeHome,
		salaryPaid,
		month,
	}: {
		age: number | null;
		lines: readonly Line[];
		takeHome: TakeHome | null;
		/** How Salary's zakat is paid (#653). */
		salaryPaid: SalaryPaid | null;
		month: string;
	},
): OwnFigures {
	const result = whatYouOwn(items, { age, lines, month });
	const commitments = commitmentsAgainst(
		lines,
		takeHome,
		month,
		salaryPaid,
	).total;
	const measured = measures(result, items, {
		commitments,
		takeHome: takeHome?.amount ?? null,
		age,
	});
	return { result, measured };
}
