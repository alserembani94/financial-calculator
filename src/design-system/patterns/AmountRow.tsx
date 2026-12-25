import type { ReactNode } from "react";
import { Money } from "../lib/MoneyText";
import type { Sen } from "../lib/money";
import { tv } from "../lib/tv";

const row = tv({
	slots: {
		// Wraps: when the title (at least 12rem) and the amount don't fit side by side, the amount
		// drops to its own line, still right-aligned.
		root: "flex flex-wrap items-baseline gap-x-4 py-3",
		// A long name typed without spaces breaks rather than run past the card (#567).
		title:
			"min-w-0 flex-1 basis-48 wrap-break-word text-body text-content-primary",
		amount:
			"ms-auto shrink-0 whitespace-nowrap text-end font-numeric text-amount-row text-content-primary",
		basis: "mt-0.5 basis-full max-w-reading text-small text-content-secondary",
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
		breakable: { true: { amount: "min-w-0 shrink whitespace-normal" } },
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
	 * Lets the amount break after a comma, for one that can pass RM1,000,000.00 and so not fit a
	 * 320px phone at 200% text (#583), as `Money`'s.
	 */
	breakable?: boolean;
	/**
	 * The element to render. Use `li` when the rows sit in a `ul` or `ol`, so screen readers say
	 * how many there are.
	 * @default "div"
	 */
	as?: "div" | "li";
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
 * with a quiet "RM", and never wraps unless `breakable`; when it and the title (at least 12rem)
 * don't fit side by side, it drops under the title, still right-aligned.
 *
 * **Use it** for each line of a breakdown or list of amounts, inside a
 * container that divides rows (`divide-y divide-line-neutral`); in a list,
 * pass `as="li"`. A `total` row's bottom corners are rounded, to close the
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
	breakable,
	as: Root = "div",
	className,
	figure,
}: AmountRowProps) {
	const s = row({ emphasis, breakable });
	return (
		<Root
			data-slot="amount-row"
			data-figure={figure}
			data-sen={figure === undefined ? undefined : amount}
			className={s.root({ class: className })}
		>
			<div className={s.title()}>{title}</div>
			<div className={s.amount()}>
				<Money sen={amount} breakable={breakable} />
			</div>
			{basis ? <div className={s.basis()}>{basis}</div> : null}
			{hint ? <div className={s.hint()}>{hint}</div> : null}
		</Root>
	);
}
