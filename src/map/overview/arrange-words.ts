// Arranging Your map's tiles: the words in every page language, for `useWords(ARRANGE_WORDS)` (#424).

import type { ByLang, Words } from "#/site/language";
import * as en from "./arrange-wording";
import * as ms from "./arrange-wording.ms";

/** Each language's module, typed alike: the Malay one must have every English export, widened. */
export const ARRANGE_WORDS: ByLang<Words<typeof en>> = { en, ms };
