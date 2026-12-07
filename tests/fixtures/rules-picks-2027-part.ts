// A rules module that picks the 2027 part of a mixed data file: socso-config.json is law as a
// whole, but its `years.2027` is a template. The build's guard (answer-files.ts, `loadRules`)
// must refuse it (#45).

// @ts-expect-error: json-pick declares no type for this part; the import is only read, not used.
import { periods } from "../../docs/research/data/socso-config.json?pick=years.2027";

export { RULES_SCHEMA, rulesFile } from "../../src/seo/rules-file.ts";
export const notLawYet: unknown = periods;
