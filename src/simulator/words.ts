// The Simulator: the words in every page language, for `useWords(SIMULATOR_WORDS)` (#317).

import type { ByLang, Words } from "#/site/language";
import * as en from "./wording";
import * as ms from "./wording.ms";

/** Each language's module, typed alike: the Malay one must have every English export, widened. */
export const SIMULATOR_WORDS: ByLang<Words<typeof en>> = { en, ms };
