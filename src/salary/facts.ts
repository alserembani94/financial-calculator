// The Salary screen's values that hold in every language: the order of a choice list, which
// statuses count as married, which errors wait for the field to be left, and a gap in ringgit that
// each language's sentence names. They sit apart from the words (wording.ts), so a screen reads
// its words through `useWords` and these straight from here (#108).

import type { DetailsError, MaritalStatus } from "#/breakdown";
import type { Sen } from "#/design-system";

/** The order the marital status options appear in. */
export const STATUSES: readonly MaritalStatus[] = [
	"single",
	"married-spouse-working",
	"married-spouse-not-working",
	"divorced-or-widowed",
];

export const isMarried = (status: MaritalStatus) =>
	status === "married-spouse-working" ||
	status === "married-spouse-not-working";

/** Whether a field's error is a "required" one, which shows only after leaving the field. */
export const isRequiredError = (errors: DetailsError[]) =>
	errors.includes("salary-required") || errors.includes("age-required");

/** The most a payslip's EPF can differ from the Third Schedule's rounding: a language-free fact, passed to each language's sentence. */
export const EPF_ROUNDING_GAP: Sen = 100;
