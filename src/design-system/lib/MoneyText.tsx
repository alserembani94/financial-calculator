import { formatRinggit, type Sen } from "./money";

/**
 * An amount of ringgit as text, "RM 4,268.20", with a quiet "RM": `content-tertiary` at regular
 * weight, so the figure carries the attention while every amount still makes sense when quoted
 * or screenshotted. The amount never splits from its "RM". It takes the surrounding size,
 * colour, weight and figures. (The file isn't `Money.tsx` because `money.ts` sits beside it, and
 * the two names clash on a case-insensitive disk.)
 *
 * **Use it** wherever a finance pattern shows an amount in sen: `AmountRow`, `AmountTable` and
 * the `BreakdownBar` legend use it. **Don't use it** inside a sentence (use `formatRinggit`, where
 * a quiet "RM" would look like a styling slip) or for whole-ringgit projections (use
 * `formatRinggit(sen, { whole: true })`).
 *
 * **Good:** `<td><Money sen={65000} /></td>`
 *
 * **Bad:** `<td>RM {sen / 100}</td>` (floating point, no grouping, and a loud "RM").
 *
 * **States:** none. The contrast of the quiet "RM" is 4.5:1 or more beside a row amount, and
 * 4.3:1 on the dark take-home figure, which is large text (3:1 needed).
 */
export function Money({ sen }: { /** The amount in whole sen. */ sen: Sen }) {
	const text = formatRinggit(sen);
	const at = text.indexOf("RM"); // after a minus sign, when there is one
	return (
		<span className="whitespace-nowrap">
			{text.slice(0, at)}
			<span className={QUIET_RM}>RM</span>
			{text.slice(at + 2)}
		</span>
	);
}

/** The classes for a quiet "RM", for patterns that lay out the characters themselves. */
export const QUIET_RM = "font-normal text-content-tertiary";
