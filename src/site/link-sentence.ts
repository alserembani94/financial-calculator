// A sentence with a link inside it, kept in a file of its own with no imports: wording files import
// it, and the tests' type check reads those without the app's Vite types.

/** A sentence with a link inside it: the words before, the link's own words, and the words after. */
export type LinkSentence = readonly [
	before: string,
	link: string,
	after: string,
];
