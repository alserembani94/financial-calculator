import type { ReactNode } from "react";
import { Money } from "../lib/MoneyText";
import type { Sen } from "../lib/money";
import { tv } from "../lib/tv";

const row = tv({
	slots: {
		// Wraps: when the title (at least 12rem) and the amount don't fit side by side, the amount
		// drops to its own line, still right-aligned.
		root: "flex flex-wrap items-baseline gap-x-4 py-3",
		title: "min-w-0 flex-1 basis-48 text-body text-content-primary",
		amount:
			"ms-auto shrink-0 whitespace-nowrap text-end font-numeric text-amount-row text-content-primary",
		basis: "mt-0.5 basis-full text-small text-content-secondary",
		hint: "mt-0.5 basis-full",
	},
	variants: {
		emphasis: {
			normal: {},
			total: {
				root: "rounded-b-control bg-surface-neutral px-4",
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
	/**
	 * The list the row sits in, which sets its elements:
	 * - `div`: no list; the row is a `div`.
	 * - `li`: a `ul` or `ol`; the row is an `li`, so screen readers say how many there are.
	 * - `dl`: a `dl`; the row is a `div` group, its title the term (`dt`) and its amount, basis and
	 *   hint the description (`dd`s), so screen readers pair each name with its amount (#236).
	 *   Never outside a `dl`.
	 * It looks the same in each.
	 * @default "div"
	 */
	as?: "div" | "li" | "dl";
	/** Adds to the row's styles. */
	className?: string;
	/**
	 * A key for scripts and agents that read the page, such as "epf": the row gets
	 * `data-figure` with it and `data-sen` with the amount. Not shown, and not read out.
	 */
	figure?: string;
}

/**
 * One amount with its name and how it was worked out: the building block of a
 * breakdown. The amount sits right-aligned in Geist Mono so columns line up,
 * with a quiet "RM", and never wraps; when it and the title (at least 12rem)
 * don't fit side by side, it drops under the title, still right-aligned.
 *
 * **Use it** for each line of a breakdown or list of amounts, inside a
 * container that divides rows (`divide-y divide-line-neutral`); in a `ul`,
 * pass `as="li"`, and in a `dl`, where each name is paired with its amount, `as="dl"`. A `total` row's bottom corners are rounded, to close the
 * group above it. **Don't use
 * it** for the one dominant figure (`ResultFigure`) or for amounts compared
 * across columns (`AmountTable`).
 *
 * **Default variant:** `normal`.
 *
 * **Good:**
 * ```tsx
 * <AmountRow title="Employees Provident Fund (EPF)" basis="11% of RM 5,000.00" amount={55000} />
 * <AmountRow title="Total deductions" amount={73180} emphasis="total" />
 * <ul className="divide-y divide-line-neutral"><AmountRow as="li" title="EIS" amount={1000} /></ul>
 * <dl className="divide-y divide-line-neutral"><AmountRow as="dl" title="EIS" amount={1000} /></dl>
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
	as = "div",
	className,
	figure,
}: AmountRowProps) {
	const s = row({ emphasis });
	const Root = as === "li" ? "li" : "div";
	const Term = as === "dl" ? "dt" : "div";
	const Detail = as === "dl" ? "dd" : "div";
	return (
		<Root
			data-slot="amount-row"
			data-figure={figure}
			data-sen={figure === undefined ? undefined : amount}
			className={s.root({ class: className })}
		>
			<Term className={s.title()}>{title}</Term>
			<Detail className={s.amount()}>
				<Money sen={amount} />
			</Detail>
			{basis ? <Detail className={s.basis()}>{basis}</Detail> : null}
			{hint ? <Detail className={s.hint()}>{hint}</Detail> : null}
		</Root>
	);
}
