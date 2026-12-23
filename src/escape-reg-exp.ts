/**
 * `text` as a pattern that matches it literally. One place escapes every special character: tests
 * that each escaped only the ones they knew of let a wrong text pass (#499).
 */
export const escapeRegExp = (text: string) =>
	text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
