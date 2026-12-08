// Malay words for the Salary screen (#105, #108). Stubbed with the English until the Malay copy is
// written (#110) and Atif has reviewed it; Malay pages stay behind the launch switch until then
// (launch-switch.ts). Each export is typed as its English one with every string widened
// (`Words`), so a Malay string that's missing, or a function with other arguments, fails `tsc`.
// To translate one, replace its English value with the Malay, keeping the type.

import type { Words } from "#/site/language";
import * as en from "./wording";

export const STATUS_LABEL: Words<typeof en.STATUS_LABEL> = en.STATUS_LABEL;
export const FIELDS: Words<typeof en.FIELDS> = en.FIELDS;
export const salaryError: Words<typeof en.salaryError> = en.salaryError;
export const ageError: Words<typeof en.ageError> = en.ageError;
export const outOfDate: Words<typeof en.outOfDate> = en.outOfDate;
export const summary: Words<typeof en.summary> = en.summary;
export const percent: Words<typeof en.percent> = en.percent;
export const takeHomeSecondLine: Words<typeof en.takeHomeSecondLine> =
	en.takeHomeSecondLine;
export const yearButton: Words<typeof en.yearButton> = en.yearButton;
export const yearHelp: Words<typeof en.yearHelp> = en.yearHelp;
export const epfBasis: Words<typeof en.epfBasis> = en.epfBasis;
export const socsoBasis: Words<typeof en.socsoBasis> = en.socsoBasis;
export const eisBasis: Words<typeof en.eisBasis> = en.eisBasis;
export const pcbBasis: Words<typeof en.pcbBasis> = en.pcbBasis;
export const notes: Words<typeof en.notes> = en.notes;
export const zakatNoneBasis: Words<typeof en.zakatNoneBasis> =
	en.zakatNoneBasis;
export const TERMS: Words<typeof en.TERMS> = en.TERMS;
export const OPTIONS_TEXT: Words<typeof en.OPTIONS_TEXT> = en.OPTIONS_TEXT;
export const GROSS_BASIS: Words<typeof en.GROSS_BASIS> = en.GROSS_BASIS;
export const ASSUMPTIONS: Words<typeof en.ASSUMPTIONS> = en.ASSUMPTIONS;
export const EMPLOYER_CAPTION: Words<typeof en.EMPLOYER_CAPTION> =
	en.EMPLOYER_CAPTION;
export const SCREEN: Words<typeof en.SCREEN> = en.SCREEN;
export const DETAILS: Words<typeof en.DETAILS> = en.DETAILS;
export const BREAKDOWN: Words<typeof en.BREAKDOWN> = en.BREAKDOWN;
export const SOURCES: Words<typeof en.SOURCES> = en.SOURCES;
export const DEVICE: Words<typeof en.DEVICE> = en.DEVICE;
export const PRIVACY: Words<typeof en.PRIVACY> = en.PRIVACY;
export const EMPTY: Words<typeof en.EMPTY> = en.EMPTY;
export const SALARY_CARD: Words<typeof en.SALARY_CARD> = en.SALARY_CARD;
