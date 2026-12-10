// A stand-in Worker entry for tests/worker-build.test.ts: the calculator's core (the link reader,
// the breakdown and its `?pick=` rules data, the projection), as the calculator tool will use it
// (#238), built with the Worker's own Vite config.

import { breakdown, DEFAULT_OPTIONS } from "#/breakdown";
import { readLink } from "#/prefill/link";
import { SAVINGS_NOW_MAX } from "#/projection";

/** A single person's take-home from a link's `gross` and `age`, or null. */
export function takeHome(hash: string): number | null {
	const link = readLink(hash);
	if (link.kind !== "values") return null;
	const { salary, age } = link.values;
	if (salary === null || age === null) return null;
	return breakdown(
		{ salary, age, status: "single", children: 0 },
		DEFAULT_OPTIONS,
	).takeHome;
}

export const savingsMax = SAVINGS_NOW_MAX;
