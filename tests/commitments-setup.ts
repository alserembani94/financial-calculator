// Tests only: a Commitments line, for the tests of the pure module.

import type { Line } from "../src/commitments";

let next = 1;

export const line = (kind: Line["kind"], amount: number, name = ""): Line => ({
	id: next++,
	kind,
	amount,
	name,
	enteredIn: "2026-12",
});
