// A page script that picks the 2027 part of a mixed data file (socso-config.json's `years.2027`,
// a template). The build's bundle check (answer-files.ts, `lawOnlyBundle`) must refuse it (#45).

// @ts-expect-error: json-pick declares no type for this part; the import is only read, not used.
import { periods } from "../../../docs/research/data/socso-config.json?pick=years.2027";

export const notLawYet: unknown = periods;
