// The site's own words (the footer, Change display, the design system's labels, React Aria's words, not-found, source titles): the words in every page language, for `useWords(SITE_WORDS)` (#108).

import type { ByLang, Words } from "#/site/language";
import * as en from "./wording";
import * as ms from "./wording.ms";

/** Each language's module, typed alike: the Malay one must have every English export, widened. */
export const SITE_WORDS: ByLang<Words<typeof en>> = { en, ms };
