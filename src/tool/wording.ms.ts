// Malay for the calculator tool's own words (#239), written from the meaning (docs/brand.md, Malay
// voice), typed as the English with every string widened. A draft for Atif's review.

import type { Words } from "#/site/language";
import type * as en from "./wording";

export const YEAR_NOTE: Words<typeof en.YEAR_NOTE> = {
	earlier: (asked, used) =>
		`Peraturan tahun ${asked} tiada dalam Petawang, jadi pecahan ini menggunakan peraturan tahun ${used}.`,
};
