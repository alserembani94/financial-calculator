// A page script that imports a 2027 proposal, as mutation C did in src/education/wording.ts.
// The build's bundle check (answer-files.ts, `lawOnlyBundle`) must refuse it (QA11-2).

import { residentBrackets } from "../../../docs/research/data/tax-ya2027-proposed.json";

export const proposal: unknown = residentBrackets;
