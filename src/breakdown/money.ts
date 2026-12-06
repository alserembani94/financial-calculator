// Money is held as whole sen (integers) so no step loses a cent to floating point.

export type Sen = number;

/** Ringgit to sen: rm(4268.2) === 426820. Accepts "4,268.20" too. */
export function rm(value: number | string): Sen {
	const n =
		typeof value === "string" ? Number(value.replaceAll(",", "")) : value;
	return Math.round(n * 100);
}

/** amount x rate, in sen, rounded up to the next whole ringgit (EPF's rule). */
export function ceilToRinggit(amount: Sen, rateBp: number): Sen {
	return Math.ceil((amount * rateBp) / 1_000_000) * 100;
}

/** a / b, half-up to the sen, for a >= 0. */
export function divHalfUp(a: Sen, b: number): Sen {
	return Math.floor((2 * a + b) / (2 * b));
}
