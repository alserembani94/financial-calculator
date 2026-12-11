// The unsaved details band's words (#180, settled with Atif 2026-12-10), checked against
// docs/brand.md. Every string is whole, for translation.

/** The band shown while unsaved details from a prefilled link are on the page. */
export const BAND = {
	title: "These details came from a link",
	/** Nothing is saved on this device yet. */
	lineNew:
		"They aren't saved yet. If you save them, they stay on this device. The year isn't saved.",
	/** Saved Details exist and differ. */
	lineReplace:
		"They aren't saved yet. Replacing your saved details also clears anything this link didn't include. The year isn't saved.",
	save: "Save as my details",
	replace: "Replace my details",
	discard: "Discard",
	unusable: "Some values in the link couldn't be used.",
	year: (asked: number, used: number) =>
		`This link asked for ${asked} rules, which Petawang doesn't have, so it uses ${used} rules.`,
	newer:
		"This link was made for a newer version of Petawang, so nothing from it was used.",
	blocked:
		"This browser isn't letting Petawang keep details, so these go when you close it.",
	/** A married link without the spouse: Salary asks before these can be saved (Atif, 2026-12-10). */
	askSpouse: "To save these, first choose on Salary whether your spouse works.",
	toSalary: "Choose on Salary",
	/**
	 * A link of commitments only (copy §13, #229): the saved Details show, and only the commitments
	 * would be saved.
	 */
	lineCommitments:
		"This page shows commitments from a link. They aren't saved yet.",
	/** A link with commitments, when commitments are saved already: Replace swaps the whole list. */
	replaceCommitments: "Saving replaces your whole commitments list.",
	/**
	 * Under the line above, on Salary or Your map when nothing there shows the link's commitments
	 * (no take-home to set them against): a link to Commitments (draft, PM229-1).
	 */
	seeCommitments: "See this link's commitments on Commitments.",
	/** The same, on Salary, where the question is. */
	askSpouseHere: "To save these, first choose whether your spouse works.",
} as const;

/** What takes the band's place after the person chooses (#179). */
export const DONE = {
	saved: "Saved as your details on this device",
	discarded: "Link details discarded.",
	showingSaved: "Showing your saved details.",
} as const;

/** Salary's details card, in place of "Using the details saved on this device." */
export const CARD = {
	fromLink: "Using details from a link. Not saved yet.",
} as const;
