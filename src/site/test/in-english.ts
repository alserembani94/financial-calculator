import { it } from "vitest";

/**
 * For cases that run on a page's English and Malay addresses (docs/testing.md): `it`, but only on
 * the English one. For behaviour the language can't change, such as saving, focus and sums, when
 * another case already checks the words it shows in Malay. A case with words of its own uses `it`.
 */
export function inEnglish(path: string) {
	return (name: string, run: () => Promise<void> | void) => {
		if (!path.startsWith("/ms/")) it(name, run);
	};
}
