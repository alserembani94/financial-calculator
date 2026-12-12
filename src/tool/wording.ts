// The calculator tool's own words (#239): only what the Salary screen's wording doesn't already
// say. Everything else a result says (notes, each figure's basis, the zakat working, the sources)
// comes from the Salary screen's and the site's wording, so the tool and the page read the same.

/** A note for a `year` before the earliest Petawang has: the latest rules are used instead. */
export const YEAR_NOTE = {
	/** A later year gets the Salary screen's own note instead (`notes`, id "calendar"). */
	earlier: (asked: number, used: number) =>
		`${asked}'s rules aren't in Petawang, so this uses ${used}'s rules.`,
} as const;
