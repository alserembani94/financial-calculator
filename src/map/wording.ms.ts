// Malay words for Your map (#105, #108). Stubbed with the English until the Malay copy is
// written (#112) and Atif has reviewed it; Malay pages stay behind the launch switch until then
// (launch-switch.ts). Each export is typed as its English one with every string widened
// (`Words`), so a Malay string that's missing, or a function with other arguments, fails `tsc`.
// To translate one, replace its English value with the Malay, keeping the type.

import type { Words } from "#/site/language";
import * as en from "./wording";

export const PAGE: Words<typeof en.PAGE> = en.PAGE;
export const FIELD: Words<typeof en.FIELD> = en.FIELD;
export const MEASURE_TITLE: Words<typeof en.MEASURE_TITLE> = en.MEASURE_TITLE;
export const figure: Words<typeof en.figure> = en.figure;
export const condition: Words<typeof en.condition> = en.condition;
export const SIGNAL: Words<typeof en.SIGNAL> = en.SIGNAL;
export const basicSavingsLine: Words<typeof en.basicSavingsLine> =
	en.basicSavingsLine;
export const CHART: Words<typeof en.CHART> = en.CHART;
export const ESTIMATE: Words<typeof en.ESTIMATE> = en.ESTIMATE;
export const WORKING: Words<typeof en.WORKING> = en.WORKING;
export const STATES: Words<typeof en.STATES> = en.STATES;
