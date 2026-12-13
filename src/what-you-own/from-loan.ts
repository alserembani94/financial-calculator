// Commitments' offer after a new house or car loan is saved (#314, spec #306 story 22): "Add this
// property to What you own?" opens What you own's form for that kind, with the loan already
// linked. Commitments hands the loan over here, in this tab's sessionStorage, and What you own
// takes it once as it arrives, then drops it.
//
// Why not the address: a hash with "=" is a prefilled link's key (#320 reads `own=`), and a search
// parameter would show in the address, be bookmarked or shared, and open a form again on every
// visit. The hand-off holds only a kind and a loan's id, never an amount or a name, stays in this
// tab, and goes as soon as What you own has read it. With sessionStorage blocked, it's held in
// memory instead: the move to What you own is in the app, so the memory is still there.
//
// Kept light, with no React and no imports: Commitments reads it without loading What you own.

export const fromLoanStorageKey = "petawang-own-from-loan";

/** What Commitments hands over: the kind of item to add, and the loan it's linked to. */
export interface FromLoan {
	kind: "property" | "vehicle";
	/** The loan's id on Commitments: a whole number from 1. */
	loanId: number;
}

/** This tab's hand-off when sessionStorage is blocked. */
let memory: string | null = null;

/** Hands a loan over to What you own, for its form to open with it (Commitments' offer). */
export function handOverLoan(from: FromLoan) {
	const text = JSON.stringify(from);
	memory = text;
	try {
		sessionStorage.setItem(fromLoanStorageKey, text);
	} catch {
		// Held in memory only.
	}
}

/** The loan handed over, if any and if it reads: the kind and a whole id from 1. Leaves it held. */
export function heldLoan(): FromLoan | null {
	let text: string | null;
	try {
		text = sessionStorage.getItem(fromLoanStorageKey) ?? memory;
	} catch {
		text = memory;
	}
	if (text === null) return null;
	try {
		const { kind, loanId } = JSON.parse(text) as Record<string, unknown>;
		if (
			(kind === "property" || kind === "vehicle") &&
			typeof loanId === "number" &&
			Number.isSafeInteger(loanId) &&
			loanId >= 1
		)
			return { kind, loanId };
	} catch {
		// Not a hand-off: none.
	}
	return null;
}

/** Drops the hand-off, once What you own has read it. */
export function dropHeldLoan() {
	memory = null;
	try {
		sessionStorage.removeItem(fromLoanStorageKey);
	} catch {
		// Nothing was kept.
	}
}
