/** An amount of money in sen (1 ringgit = 100 sen), always a whole number. */
export type Sen = number;

const withSen = new Intl.NumberFormat("en-MY", {
	style: "currency",
	currency: "MYR",
});
const wholeRinggit = new Intl.NumberFormat("en-MY", {
	style: "currency",
	currency: "MYR",
	maximumFractionDigits: 0,
});

/**
 * Formats sen for display: "RM 4,268.20", with a no-break space after "RM",
 * thousands commas and two decimals. Pass `{ whole: true }` for projections and
 * benchmarks, where sen are false precision: "RM 390,000".
 *
 * @throws if `sen` isn't a whole number, because a fraction of a sen means a
 * calculation upstream went wrong.
 */
export function formatRinggit(
	sen: Sen,
	options: { whole?: boolean } = {},
): string {
	if (!Number.isInteger(sen)) throw new Error(`Expected whole sen, got ${sen}`);
	return (options.whole ? wholeRinggit : withSen).format(sen / 100);
}
