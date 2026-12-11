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

const twoDecimals = new Intl.NumberFormat("en-MY", {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});

/**
 * Formats a rate or share in basis points (hundredths of a percent) for display, as amounts are:
 * two decimals and thousands commas, the same in English and Malay. 520 is "5.20%", -1000 is
 * "-10.00%", 23429080 is "234,290.80%".
 *
 * @throws if `bp` isn't a whole number, for the same reason as `formatRinggit`.
 */
export function formatBasisPoints(bp: number): string {
	if (!Number.isInteger(bp))
		throw new Error(`Expected whole basis points, got ${bp}`);
	// `+ 0` turns -0 into 0, so it never reads "-0.00%" (RE219-N1).
	return `${twoDecimals.format(bp / 100 + 0)}%`;
}
