// The Salary words other pages read too, in every page language, for `useWords` (#110).

import type { ByLang, Words } from "#/site/language";
import * as en from "./wording";
import * as ms from "./wording.ms";

/** Each language's module, typed alike. */
export const SHARED_SALARY_WORDS: ByLang<Words<typeof en>> = { en, ms };
