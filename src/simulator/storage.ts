// What the Simulator keeps on this device (spec #306, story 82; ADR-0002, ADR-0011): its settings
// (retirement age, salary increase, inflation, the amount to compare with, the items left out), in
// local storage only and never sent anywhere. What-if figures are never kept.
//
// The key is named here first (#315), so "Clear saved details" clears it before the Simulator page
// (#317) writes it, and #317 adds its reading and saving here, under this key.
//
// Kept light: Salary's "Clear saved details" imports `clearSimulator`.

export const simulatorStorageKey = "petawang-simulator";

/** Clears the Simulator's saved settings ("Clear saved details"). */
export function clearSimulator(): void {
	try {
		localStorage.removeItem(simulatorStorageKey);
	} catch {
		// Nothing was kept.
	}
}
