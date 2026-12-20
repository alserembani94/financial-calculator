import type { Sen } from "../lib/money";
import { MARK_FILL, type MarkFill } from "./mark-fill";

/** One side: its name and amount. */
export interface OwnOweSide {
	/** Its name beside the bar: "What you own". */
	label: string;
	/** Its amount in whole sen, zero or more. */
	amount: Sen;
	/** Its bar's colour. @default "ink" */
	fill?: MarkFill;
}

export interface OwnOweBarProps {
	/** What's owned, the first bar. */
	own: OwnOweSide;
	/** What's owed, the second bar. */
	owe: OwnOweSide;
	/** The text alternative: both amounts in a sentence. */
	label: string;
	/** Adds to the outer element's styles. */
	className?: string;
}

/**
 * What's owned against what's owed, on one scale: two bars, each named above it, the longer one
 * full width. The difference between them is net worth, and the picture never says whether it's
 * good or bad (net worth has no benchmark). One image named by `label`; the names, not colour, tell
 * the bars apart.
 *
 * **Use it** in a tile beside the net worth figure. **Don't use it** for amounts below zero, or as
 * the only place the figures appear.
 *
 * **Default variant:** there's one: 10px bars in the 3:1 ink, 4px ends; a side of RM 0.00 has no
 * bar, and its name stays.
 */
export function OwnOweBar({ own, owe, label, className }: OwnOweBarProps) {
	const scale = Math.max(own.amount, owe.amount);
	return (
		<div
			role="img"
			aria-label={label}
			className={`flex flex-col gap-1.5 text-caption text-content-secondary ${className ?? ""}`}
		>
			{(
				[
					["own", own],
					["owe", owe],
				] as const
			).map(([side, { label: name, amount, fill = "ink" }]) => (
				<div key={side} className="flex flex-col gap-1">
					<span className="min-w-0 wrap-break-word">{name}</span>
					<div className="flex h-2.5">
						{amount > 0 && scale > 0 ? (
							<div
								data-side={side}
								className={`min-w-1 rounded-bar ${MARK_FILL[fill]}`}
								style={{ width: `${(amount / scale) * 100}%` }}
							/>
						) : null}
					</div>
				</div>
			))}
		</div>
	);
}
