// The one place the tests choose what to test.
// Today it is the reference implementation in ./reference. When the app's calculator exists,
// export it here instead (it must match the Calculator type), and every test runs against it.

import { referenceCalculator } from "../src/breakdown/rules";

export type Calculator = typeof referenceCalculator;

export const calculator: Calculator = referenceCalculator;

export type { Year } from "../src/breakdown/data";
export { rm, toRm } from "../src/breakdown/money";
export type {
	Breakdown,
	BreakdownInput,
	MaritalStatus,
} from "../src/breakdown/rules";
