// The same, through `?pick=`, as data.ts reads its files (QA11-2).

// @ts-expect-error: json-pick declares no type for this part; the import is only read, not used.
import { individual } from "../../../docs/research/data/tax-ya2027-proposed.json?pick=rebates";

export const proposal: unknown = individual;
