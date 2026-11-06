import type { ReactNode } from "react";
import { formatRinggit, type Sen } from "../lib/money";
import { tv } from "../lib/tv";

const row = tv({
	slots: {
		root: "grid grid-cols-[minmax(0,1fr)_max-content] items-baseline gap-x-4 py-3",
		title: "col-start-1 row-start-1 min-w-0 text-body text-content-primary",
		amount:
			"col-start-2 row-start-1 whitespace-nowrap text-end font-numeric text-amount-row text-content-primary",
		basis: "col-start-1 mt-0.5 text-small text-content-secondary",
		hint: "col-start-1 mt-0.5",
	},
	variants: {
		emphasis: {
			normal: {},
			total: {
				root: "rounded-control bg-surface-neutral px-4",
				title: "font-semibold",
			},
			result: { title: "font-semibold" },
		},
	},
	defaultVariants: { emphasis: "normal" },
});

export interface AmountRowProps {
	/** What the amount is, in plain words: "Employees Provident Fund (EPF)". */
	title: ReactNode;
	/** The amount in whole sen. */
	amount: Sen;
	/** How it was worked out, in one line: "11% of RM 5,000.00". */
	basis?: string;
	/** Supporting detail under the basis, usually a `TermHint`. */
	hint?: ReactNode;
	/**
	 * - `normal`: one line of a breakdown.
	 * - `total`: a sum of the rows above, on a quiet fill.
	 * - `result`: the bottom line that follows the total, such as take-home; bold, no fill.
	 * @default "normal"
	 */
	emphasis?: "normal" | "total" | "result";
	/** Adds to the row's styles. */
	className?: string;
}

/**
 * One amount with its name and how it was worked out: the building block of a
 * breakdown. The amount sits right-aligned in Geist Mono so columns line up,
 * and never wraps; below 320px it drops under the title.
 *
 * **Use it** for each line of a breakdown or list of amounts, inside a
 * container that divides rows (`divide-y divide-line-neutral`). **Don't use
 * it** for the one dominant figure (`ResultFigure`) or for amounts compared
 * across columns (`AmountTable`).
 *
 * **Default variant:** `normal`.
 *
 * **Good:**
 * ```tsx
 * <AmountRow title="Employees Provident Fund (EPF)" basis="11% of RM 5,000.00" amount={55000} />
 * <AmountRow title="Total deductions" amount={73180} emphasis="total" />
 * ```
 *
 * **Bad:**
 * ```tsx
 * <AmountRow title="EPF" amount={550} />          // 550 sen is RM 5.50: amounts are always sen
 * <AmountRow title="-RM 550" amount={55000} />    // deductions are positive, under a "Deductions" label
 * ```
 *
 * **States:** none. Screen readers read the title, then the amount, then the
 * basis, because that's the order in the page.
 */
export function AmountRow({
	title,
	amount,
	basis,
	hint,
	emphasis,
	className,
}: AmountRowProps) {
	const s = row({ emphasis });
	return (
		<div className={s.root({ class: className })}>
			<div className={s.title()}>{title}</div>
			<div className={s.amount()}>{formatRinggit(amount)}</div>
			{basis ? <div className={s.basis()}>{basis}</div> : null}
			{hint ? <div className={s.hint()}>{hint}</div> : null}
		</div>
	);
}
