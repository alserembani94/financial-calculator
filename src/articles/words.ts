// An article page: the words in every page language, for `useWords(ARTICLE_WORDS)`.

import type { ByLang, Words } from "../site/language";
import * as en from "./wording";
import * as ms from "./wording.ms";

export const ARTICLE_WORDS: ByLang<Words<typeof en>> = { en, ms };
