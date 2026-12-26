// Pay changes: the words in every page language, for `useWords(PAY_CHANGES_WORDS)` (#578).

import type { ByLang, Words } from "#/site/language";
import * as en from "./wording";
import * as ms from "./wording.ms";

/** Each language's module, typed alike: the Malay one must have every English export, widened. */
export const PAY_CHANGES_WORDS: ByLang<Words<typeof en>> = { en, ms };
