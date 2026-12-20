// Whether anything is saved for Your map's overview to show (#419, story 39): with nothing at all,
// the page shows the welcome block instead of the grid.

import { commitmentsSaved } from "#/commitments/storage";
import { taxStorageKey } from "#/tax/storage";

/** What's kept on this device besides Salary's details and What you own's list, which the page reads itself. */
export interface Kept {
	/** A Commitments list, even an empty one: it counts as RM 0 (story 42). */
	commitments: boolean;
	/** Tax relief's answers. */
	tax: boolean;
}

export function otherPagesKept(): Kept {
	let tax = false;
	try {
		tax = localStorage.getItem(taxStorageKey) !== null;
	} catch {
		// Nothing can be kept.
	}
	return { commitments: commitmentsSaved(), tax };
}
