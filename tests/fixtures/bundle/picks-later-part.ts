// A page script that picks a later part of a mixed data file (socso-act4-2026.json's second phase,
// from 2028). The build's bundle check (answer-files.ts, `lawOnlyBundle`) must refuse it (#45).

// @ts-expect-error: json-pick declares no type for this part; the import is only read, not used.
import { bands } from "../../../docs/research/data/socso-act4-2026.json?pick=phases.1";

export const notLawYet: unknown = bands;
