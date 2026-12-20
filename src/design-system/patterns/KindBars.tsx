import type { LucideIcon } from "lucide-react";
import { formatRinggit, type Sen } from "../lib/money";
import { MARK_FILL, type MarkFill } from "./mark-fill";

/** One kind: its name, icon and amount. */
export interface KindBar {
	/** A stable key, such as the kind's id ("house"). */
	id: string;
	/** Its name: "House loan". */
	label: string;
	/** The kind's own icon, beside its name; a cue, never in place of it. */
	icon?: LucideIcon;
	/** Its amount in whole sen, zero or more. */
	amount: Sen;
}

export interface KindBarsProps {
	/** The kinds, in the order to show them. */
	kinds: readonly KindBar[];
	/** The list's name: "What you owe by kind". */
	label: string;
	/** The bars' colour. @default "ink" */
	fill?: MarkFill;
	/** Adds to the outer element's styles. */
	className?: string;
}

/**
 * Amounts by kind as a short list: each kind's name and amount in words, with a bar under it as
 * long as its share of the largest. The figures are text, so the bars add nothing a screen reader
 * misses (they're hidden from it), and colour never tells kinds apart: their names do.
 *
 * **Use it** in a tile, for a few kinds at a glance (loans by kind). **Don't use it** for parts of
 * one whole (use `BreakdownBar`), for more than a handful of kinds, or for amounts below zero.
 *
 * **Default variant:** there's one: 8px bars in the 3:1 ink, 4px ends; a bar of RM 0.00 isn't
 * drawn, and its row stays.
 */
export function KindBars({
	kinds,
	label,
	fill = "ink",
	className,
}: KindBarsProps) {
	const largest = kinds.reduce((most, kind) => Math.max(most, kind.amount), 0);
	return (
		<ul
			aria-label={label}
			className={`flex flex-col gap-2 text-caption ${className ?? ""}`}
		>
			{kinds.map(({ id, label: name, icon: Icon, amount }) => (
				<li key={id} data-kind={id} className="flex flex-col gap-1">
					<p className="flex flex-wrap items-center justify-between gap-x-2 text-content-secondary">
						<span className="inline-flex min-w-0 items-center gap-1 wrap-break-word">
							{Icon ? (
								<Icon
									aria-hidden="true"
									size={14}
									strokeWidth={1.5}
									className="shrink-0"
								/>
							) : null}
							{name}
						</span>{" "}
						<span className="ms-auto whitespace-nowrap tabular-nums text-content-primary">
							{formatRinggit(amount)}
						</span>
					</p>
					<div aria-hidden="true" className="flex h-2">
						{amount > 0 && largest > 0 ? (
							<div
								data-bar={id}
								className={`min-w-1 rounded-bar ${MARK_FILL[fill]}`}
								style={{ width: `${(amount / largest) * 100}%` }}
							/>
						) : null}
					</div>
				</li>
			))}
		</ul>
	);
}
