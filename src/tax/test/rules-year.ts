import { taxYearStorageKey } from "../year";

/**
 * Opens Tax relief, and Your map's tax tile, on 2026: the year these tests' figures were worked out
 * for by hand. Without it the page opens on the latest year, and each new year's rules would change
 * every figure. Kept as a person's choice is, in this tab, so the setup after each test clears it.
 */
export const on2026Rules = () =>
	sessionStorage.setItem(taxYearStorageKey, "2026");
