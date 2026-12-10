// The unsaved details band: the words in every page language, for `useWords(PREFILL_WORDS)`.

import type { ByLang, Words } from "#/site/language";
import * as en from "./wording";
import * as ms from "./wording.ms";

export const PREFILL_WORDS: ByLang<Words<typeof en>> = { en, ms };
