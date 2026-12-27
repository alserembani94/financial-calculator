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
	/** Saved Details exist, and the link has no salary: only its own few values are swapped. */
	lineKeepRest:
		"They aren't saved yet. Saving them keeps the rest of your saved details. The year isn't saved.",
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
	/** A link's details, when allowances, overtime or commission are saved: a link has none (#565). */
	replaceOtherPay:
		"Saving also clears any allowances, overtime and commission you've saved.",
	/**
	 * Under the line above, on Salary or Your map when nothing there shows the link's commitments
	 * (no take-home to set them against): a link to Commitments (draft, PM229-1).
	 */
	seeCommitments: "See this link's commitments on Commitments.",
	/** The same, on Salary, where the question is. */
	askSpouseHere: "To save these, first choose whether your spouse works.",
	/**
	 * A link of What you own only (draft, copy §30, #320): the saved Details show, and only what
	 * the person owns would be saved.
	 */
	lineOwn: "This link brought what you own. It isn't saved yet.",
	/** A link of commitments and What you own, without details (draft, copy §30). */
	lineCommitmentsOwn:
		"This link brought commitments and what you own. They aren't saved yet.",
	/**
	 * A link with What you own items and EPF keys, when items are saved already: Replace swaps the
	 * whole list.
	 */
	replaceOwn: "Saving replaces your whole What you own list.",
	/**
	 * A link with What you own items but no EPF keys, when items are saved already (draft, copy §30,
	 * PM320-2): Replace swaps the list, and EPF stays as saved.
	 */
	replaceOwnButEpf:
		"Saving replaces everything on your What you own list but EPF.",
	/** A link with EPF keys, when EPF is saved already (draft, copy §30, PM320-1). */
	replaceEpf: "Saving replaces your saved EPF accounts with this link's.",
	/** On a page that doesn't show What you own (draft, copy §30): a link there. */
	seeOwn: "See this link's entries on What you own.",
} as const;

/**
 * The Simulator, while What you own's list from a link shows unsaved (draft, copy §30, #320): it
 * has no band (it reads no link), so a line says so, and links to What you own's.
 */
export const SIMULATOR_LINK = {
	line: "This page uses what you own from a link. It isn't saved yet.",
	link: "Save or discard it on What you own",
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
