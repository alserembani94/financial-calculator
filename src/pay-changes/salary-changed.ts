// The question after Salary's salary changes (#585): the old one, ready to keep as an earlier salary.

import type { Sen } from "#/breakdown";
import { monthProblem, openingTyped, type Typed } from "./change-form";
import type { Entry } from "./storage";

export type Planned = Extract<Entry, { type: "later" }>;

export interface OldSalary {
	typed: Typed;
	/** The new salary that was planned and has now come true: the old one's month takes its place. */
	plan?: Planned;
}

/**
 * Only the first planned salary can be the one that came true. When a later one matches, the plans
 * before it still say what was paid in between, so they stay.
 */
export function oldSalary(
	entries: readonly Entry[],
	was: Sen,
	now: Sen,
): OldSalary {
	const typed = { ...openingTyped(), pay: was };
	const [first] = entries
		.filter((entry) => entry.type === "later")
		.sort((a, b) => a.from - b.from);
	if (first?.pay !== now) return { typed };
	const month = first.from - 1;
	const others = without(entries, first);
	return {
		plan: first,
		typed: {
			...typed,
			moved: first.moved,
			month: monthProblem("earlier", month, others) ? null : month,
		},
	};
}

export const without = (
	entries: readonly Entry[],
	entry: { id: number } | undefined,
) => entries.filter(({ id }) => id !== entry?.id);
