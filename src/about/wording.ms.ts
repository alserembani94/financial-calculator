// Malay words for /about (#105, #108). Stubbed with the English until the Malay copy is
// written (#111) and Atif has reviewed it; Malay pages stay behind the launch switch until then
// (launch-switch.ts). Each export is typed as its English one with every string widened
// (`Words`), so a Malay string that's missing, or a function with other arguments, fails `tsc`.
// To translate one, replace its English value with the Malay, keeping the type.

import type { Words } from "#/site/language";
import * as en from "./wording";

export const ABOUT_TEXT: Words<typeof en.ABOUT_TEXT> = en.ABOUT_TEXT;
export const IS_NOT: Words<typeof en.IS_NOT> = en.IS_NOT;
export const LONG_ABOUT: Words<typeof en.LONG_ABOUT> = en.LONG_ABOUT;
export const PRIVACY_LINE: Words<typeof en.PRIVACY_LINE> = en.PRIVACY_LINE;
export const OG_TITLES: Words<typeof en.OG_TITLES> = en.OG_TITLES;
