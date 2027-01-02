// A rules module that picks a later part of a mixed data file: socso-act4-2026.json is law as a
// whole, but its second phase starts in 2028. The build's guard (answer-files.ts, `loadRules`)
// must refuse it (#45).

// @ts-expect-error: json-pick declares no type for this part; the import is only read, not used.
import { bands } from "../../docs/research/data/socso-act4-2026.json?pick=phases.1";

export { RULES_SCHEMA, rulesFile } from "../../src/seo/rules-file.ts";
export const notLawYet: unknown = bands;
