// What the Simulator's settings and its list of what's in it share (#317, #318): the note's style,
// rates typed as percents, projected amounts as shown, and a typed value's error taken off.

import { shownAmount } from "#/projection";

/** A secondary line: small, in the secondary text colour. Never a signal. */
export const NOTE = "text-small text-content-secondary";

/** A rate field's format: a percent with two decimals. */
export const PERCENT = {
	style: "percent",
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
} as const;

/** A rate typed as a percent, in basis points; null when empty. */
export const toBasisPoints = (n: number | null) =>
	n === null || Number.isNaN(n) ? null : Math.round(n * 10_000);

/** A projected amount as shown: to the nearest RM1,000, as Your map's (W1; PM317-5). */
export const shown = (sen: number) => shownAmount(sen);

/**
 * The fields whose typed value doesn't pass, with `key` taken off once it does (CR318-12): for a
 * `setWrong` that keeps one error a field.
 */
export const without =
	<K extends string>(key: K) =>
	(was: Partial<Record<K, true>>): Partial<Record<K, true>> =>
		Object.fromEntries(
			Object.entries(was).filter(([each]) => each !== key),
		) as Partial<Record<K, true>>;
