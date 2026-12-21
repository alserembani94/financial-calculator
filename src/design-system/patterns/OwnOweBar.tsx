import type { Sen } from "../lib/money";
import { KindBars } from "./KindBars";

/** One side: its name and amount. */
export interface OwnOweSide {
	/** Its name: "What you own". */
	label: string;
	/** Its amount in whole sen, zero or more. */
	amount: Sen;
}

export interface OwnOweBarProps {
	/** What's owned, the first row. */
	own: OwnOweSide;
	/** What's owed, the second row. */
	owe: OwnOweSide;
	/** The list's name: both amounts in a sentence, "What you own RM X, minus what you owe RM Y". */
	label: string;
	/** Adds to the outer element's styles. */
	className?: string;
}

/**
 * What's owned against what's owed, on one scale: KindBars with two rows, each side's name and
 * amount as text and a bar under it, the longer one full width. The difference between them is net
 * worth, and the picture never says whether it's good or bad (net worth has no benchmark). The
 * amounts are on screen, so sighted people and screen readers get the same figures (CR420-1).
 *
 * **Use it** in a tile beside the net worth figure. **Don't use it** for amounts below zero.
 *
 * **Default variant:** there's one: KindBars' (8px bars in the 3:1 ink, 4px ends); a side of
 * RM 0.00 has no bar, and its name and amount stay.
 */
export function OwnOweBar({ own, owe, label, className }: OwnOweBarProps) {
	return (
		<KindBars
			label={label}
			className={className}
			kinds={[
				{ id: "own", ...own },
				{ id: "owe", ...owe },
			]}
		/>
	);
}
