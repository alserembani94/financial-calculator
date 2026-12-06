// The published tables' rounding rules, used by the tests to check every row of a table.
// The app reads the tables; it never needs these.

import type { Sen } from "../src/breakdown/money";

/** amount x rate, in sen, rounded up to the next 5 sen (EIS's rule). */
export function ceilTo5Sen(amount: Sen, rateBp: number): Sen {
	return Math.ceil((amount * rateBp) / 50_000) * 5;
}

/** amount x rate, in sen, to the nearest 5 sen with ties to even (SOCSO's table). */
export function nearest5SenTiesEven(amount: Sen, rateBp: number): Sen {
	const units = (amount * rateBp) / 50_000; // in 5-sen units
	const floor = Math.floor(units);
	const diff = units - floor;
	if (Math.abs(diff - 0.5) < 1e-9)
		return (floor % 2 === 0 ? floor : floor + 1) * 5;
	return Math.round(units) * 5;
}
