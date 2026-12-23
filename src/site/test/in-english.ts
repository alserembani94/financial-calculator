import { describe, it } from "vitest";

const skipped = Object.assign(() => {}, { each: () => () => {} });

/**
 * For cases that run on a page's English and Malay addresses (docs/testing.md): `it`, but only on
 * the English one. For behaviour the language can't change, such as saving, focus and sums, when
 * another case already checks the words it shows in Malay. A case with words of its own uses `it`.
 */
export const inEnglish = (path: string) =>
	(path.startsWith("/ms/") ? skipped : it) as Pick<typeof it, "each"> &
		((name: string, run: () => Promise<void> | void) => void);

/** `inEnglish` for a whole `describe` with no words of its own to check in Malay. */
export const describeInEnglish = (path: string) =>
	(path.startsWith("/ms/") ? () => {} : describe) as (
		name: string,
		cases: () => void,
	) => void;
