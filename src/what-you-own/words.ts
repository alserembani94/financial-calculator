// What you own: the words in every page language, for `useWords(WHAT_YOU_OWN_WORDS)` (#307).

import type { ByLang, Words } from "#/site/language";
import * as en from "./wording";
import * as ms from "./wording.ms";

/** Each language's module, typed alike: the Malay one must have every English export, widened. */
export const WHAT_YOU_OWN_WORDS: ByLang<Words<typeof en>> = { en, ms };
