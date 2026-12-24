import { expect } from "vitest";
import { norm } from "#/design-system/test/text";
import { pairs } from "./wording-walk";

/**
 * PIDM's English title, which the DSR card's Malay source note quotes as it is and says so: PIDM
 * has no Malay page (#228).
 */
const QUOTED_IN_ENGLISH = new Set(["commitments.DSR.sources.pidm"]);

/** Every English string of two words or more that differs from its Malay one, with its path. */
export const ENGLISH = pairs.flatMap(([, en, ms]) =>
	[...en]
		.filter(
			([path, words]) =>
				!QUOTED_IN_ENGLISH.has(path) &&
				ms.get(path) !== words &&
				/\p{L}+\s+\p{L}+/u.test(words),
		)
		.map(([path, words]) => [path, norm(words)] as const),
);

/** Tests only: the site's English strings left in a Malay page's text, as `text` or `read` gives it. */
export function englishIn(page: string): string[] {
	// A list that came out empty would find nothing on any page.
	expect(ENGLISH.length).toBeGreaterThan(500);
	return ENGLISH.map(([, words]) => words).filter((words) =>
		page.includes(words),
	);
}
