// A rules module that reads a 2027 proposal through `?pick=`, as data.ts reads its files. The
// build's guard (answer-files.ts, `loadRules`) must refuse it (#37, SEC10-1).

// @ts-expect-error: json-pick declares no type for this part; the import is only read, not used.
import { rebates } from "../../docs/research/data/tax-ya2027-proposed.json?pick=rebates";

export { RULES_SCHEMA, rulesFile } from "../../src/seo/rules-file.ts";
export const proposal: unknown = rebates;
