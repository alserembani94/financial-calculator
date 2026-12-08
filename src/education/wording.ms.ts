// Malay words for the education pages (#105, #108). Stubbed with the English until the Malay copy is
// written (#111) and Atif has reviewed it; Malay pages stay behind the launch switch until then
// (launch-switch.ts). Each export is typed as its English one with every string widened
// (`Words`), so a Malay string that's missing, or a function with other arguments, fails `tsc`.
// To translate one, replace its English value with the Malay, keeping the type.

import type { Words } from "#/site/language";
import * as en from "./wording";

export const percent: Words<typeof en.percent> = en.percent;
export const bandLabel: Words<typeof en.bandLabel> = en.bandLabel;
export const rowLabel: Words<typeof en.rowLabel> = en.rowLabel;
export const PAGE_TEXT: Words<typeof en.PAGE_TEXT> = en.PAGE_TEXT;
export const PROPOSALS: Words<typeof en.PROPOSALS> = en.PROPOSALS;
export const WHAT_IT_IS: Words<typeof en.WHAT_IT_IS> = en.WHAT_IT_IS;
export const epfText: Words<typeof en.epfText> = en.epfText;
export const socsoText: Words<typeof en.socsoText> = en.socsoText;
export const eisText: Words<typeof en.eisText> = en.eisText;
export const pcbText: Words<typeof en.pcbText> = en.pcbText;
export const headline: Words<typeof en.headline> = en.headline;
